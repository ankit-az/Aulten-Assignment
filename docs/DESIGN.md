# Design notes

The detail behind the [README](../README.md): how tasks are merged and ranked, how failures are handled, the API, configuration and the trade-offs made.

## Architecture

```
browser ──► nginx  (client container, published on :3000)
              ├── /               React build (static files)
              └── /api, /mock ──► Express  (server container, :4000, not published)
                                   ├── GET /api/tasks ── task service
                                   │        ├── HTTP ──► /mock/crm/api/activities
                                   │        └── HTTP ──► /mock/helpdesk/api/tickets
                                   └── /mock/...  mock CRM and Helpdesk (JSON APIs + record pages)
```

The mock systems run inside the Express app, but the task service calls them **over HTTP**, exactly as it would call real systems. Switching to a real CRM means changing environment variables, not code.

What happens on `GET /api/tasks`:

1. Both systems are called in parallel (`Promise.allSettled`), each with a 3-second timeout.
2. Each adapter converts its system's records into the shared task shape (below). People are matched to the employee directory by email.
3. Every task gets a priority score, and the list is sorted.
4. The response says, per system, whether it loaded and, if not, why.

### The two mock APIs differ on purpose

Real integrations rarely agree on field names or vocabularies, so the mocks don't either:

| | CRM `GET /mock/crm/api/activities` | Helpdesk `GET /mock/helpdesk/api/tickets` | Dashboard task |
| --- | --- | --- | --- |
| Envelope | `{ data: [...] }` | `{ tickets: [...] }` | |
| ID | `activityId: "ACT-1042"` | `id: 5521` | `reference` |
| Who | `ownerEmail` | `assignee: { email, name }` or `null` | `employee`, or `null` (unassigned) |
| Urgency | `priority`: Urgent / High / Normal / Low | `priority`: 1 to 4 (P1 is highest) | `urgency`: critical / high / medium / low |
| Status | Not Started / In Progress / Waiting on Customer / Deferred / Completed | new / open / pending / on_hold / solved / closed | `status`: todo / in_progress / waiting / done |
| Deadline | `dueDate` | `sla_due_at` (`null` while on hold) | `dueAt` |
| Link | `{CRM_APP_URL}/activities/ACT-1042` | `{HELPDESK_APP_URL}/tickets/5521` | `url` |

Mock deadlines are set relative to the current hour, so the demo has overdue, due-today and later work whenever it runs. The data also covers edge cases: an unassigned ticket, a ticket with no deadline, and a contractor who isn't in the employee directory (they still appear, under their Helpdesk name).

By default, task links are relative (`/mock/crm/...`), so they open the mock record pages on whatever host serves the dashboard. For real systems, set `CRM_APP_URL` and `HELPDESK_APP_URL` to their full addresses.

## Prioritisation

**score = urgency points + deadline points** ([priority.js](../server/src/services/priority.js))

| Urgency | Points | Deadline | Points |
| --- | --- | --- | --- |
| critical | 60 | overdue | 50 |
| high | 40 | within 24 hours | 40 |
| medium | 20 | within 3 days | 25 |
| low | 0 | within 7 days | 10 |
| | | later, or no deadline | 0 |

The score maps to a level: **Urgent** at 80 or more, **High** at 55 or more, **Medium** at 30 or more, otherwise **Low**. Finished tasks aren't ranked and sink to the bottom. Equal scores are ordered by the earlier deadline.

| Example | Score | Level |
| --- | --- | --- |
| critical, overdue | 110 | Urgent |
| high, due in 5 hours | 80 | Urgent |
| critical, no deadline | 60 | High: critical work never drops below High |
| medium, overdue | 70 | High |
| low, overdue | 50 | Medium: overdue work never drops to Low |
| low, due in 2 days | 25 | Low |

I chose two small tables over a formula so the rules are easy to explain to users and easy to tune. Ranking happens on the server, so any future client (a mobile app, a Slack bot) gets the same order. The response's `generatedAt` timestamp is the "now" for both the score and the UI's wording, so "Overdue by 2h" always agrees with the rank.

## Error handling

| What goes wrong | What happens |
| --- | --- |
| One system returns an error status (e.g. 503) | Its tasks are left out and the rest are returned with HTTP 200. The page shows a warning banner ("Helpdesk responded with HTTP 503…") and marks that system offline in the header. |
| One system hangs | The call is aborted after `SOURCE_TIMEOUT_MS` (3 s) and handled the same way: "CRM did not respond within 3s". |
| One system is unreachable, returns non-JSON, or returns the wrong structure | Handled the same way, each with its own message. |
| A single malformed record | That record is skipped and logged. The rest of that system's tasks still show. |
| An unknown status or priority value | Falls back to "to do" / "medium" instead of failing. |
| Every system fails | The API returns **502** with each system's reason. The page shows an error card listing them, plus _Try again_. |
| The dashboard API itself is unreachable | "Could not reach the dashboard API…". If tasks were already on screen they stay, with a _Couldn't refresh_ banner. |
| A bug in an adapter | The user sees a generic message. The stack trace goes only to the server log. |

The page also refreshes every 60 seconds. A slow, outdated response can never overwrite a newer one, because each new request cancels the previous one.

![Partial outage](screenshots/partial-outage.png)

## API

`GET /api/tasks` (shortened):

```json
{
  "generatedAt": "2026-11-28T07:12:38.000Z",
  "tasks": [
    {
      "id": "helpdesk-5521",
      "source": "helpdesk",
      "reference": "#5521",
      "title": "VPN disconnects every few minutes",
      "context": "Globex",
      "employee": { "id": "emp-103", "name": "Arjun Mehta" },
      "status": "in_progress",
      "urgency": "critical",
      "dueAt": "2026-11-28T04:30:00.000Z",
      "url": "/mock/helpdesk/tickets/5521",
      "priority": { "score": 110, "level": "urgent" }
    }
  ],
  "employees": [{ "id": "emp-103", "name": "Arjun Mehta" }],
  "sources": [
    { "id": "crm", "name": "CRM", "ok": true, "taskCount": 9 },
    { "id": "helpdesk", "name": "Helpdesk", "ok": true, "taskCount": 9 }
  ]
}
```

When a system fails, its entry becomes `{ "id": "helpdesk", "name": "Helpdesk", "ok": false, "error": "Helpdesk responded with HTTP 503" }`.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | `{ "status": "ok" }`. Used by the Docker and Render health checks. |
| `GET /mock/crm/api/activities`, `GET /mock/helpdesk/api/tickets` | The two mock REST APIs. |
| `GET /mock/crm/activities/:id`, `GET /mock/helpdesk/tickets/:id` | The record pages that task links open. |
| `GET /mock/status`, `PUT /mock/status/:system` with `{ "mode": "up" \| "down" \| "slow" }` | The outage switch behind the demo controls. |

For example, to take the Helpdesk down from a terminal:

```bash
curl -X PUT http://localhost:3000/mock/status/helpdesk -H "content-type: application/json" -d '{"mode":"down"}'
```

## Configuration

All settings are environment variables. In Docker they're set in [docker-compose.yml](../docker-compose.yml); when running locally, copy [server/.env.example](../server/.env.example) to `server/.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `SOURCE_TIMEOUT_MS` | `3000` | How long to wait for each system |
| `CRM_API_URL`, `HELPDESK_API_URL` | the built-in mocks | Where the server fetches tasks |
| `CRM_APP_URL`, `HELPDESK_APP_URL` | `/mock/crm`, `/mock/helpdesk` | Where task links send the browser |
| `ENABLE_MOCKS` | `true` | Set to `false` when using real systems (this also hides the demo controls) |
| `MOCK_LATENCY_MS` | `300` | Average simulated network delay of the mocks |
| `CLIENT_DIR` | not set | Folder of the built React app; when set, the API server serves the dashboard too |
| `APP_PORT` (Compose) | `3000` | Port the dashboard is published on |
| `VITE_API_URL` (client build) | empty | Call an API on another origin instead of the same one (CORS is enabled for this) |

## Docker and hosting

- **`docker compose up`** runs two containers. The **server** image (`node:24-alpine`) has production dependencies only, runs as the unprivileged `node` user, and has a health check on `/api/health`. On `docker stop` it finishes in-flight requests before exiting. The **client** image is multi-stage: Node builds the React app, then only the static files are copied into `nginx:alpine`. nginx serves them and forwards `/api` and `/mock` to the server container. Hashed assets are cached for a year, and `index.html` is always revalidated so a new deploy shows up immediately. Only nginx is published to the host, and it starts once the server reports healthy.
- **The root [Dockerfile](../Dockerfile)** builds a single image in which Express also serves the React build (`CLIENT_DIR`). Free hosting tiers run one container per service, so this is the image the live demo uses.
- **[render.yaml](../render.yaml)** deploys that image to Render's free tier, with a health check and a redeploy on every push. Free instances sleep after 15 idle minutes, so the first visit after a while takes about a minute.

## Tests

70 automated tests.

- **Server** (49, Vitest + Supertest): the ranking rules and their boundaries; each adapter's mapping and fallbacks; every fetch failure mode (error status, invalid JSON, unreachable host, timeout); the task service under partial failure; configuration defaults. End-to-end HTTP tests run against the real mocks: one system down gives a partial 200, a hang times out, everything down gives a 502. Single-container mode is covered too: the app shell, client-side routes, asset caching, and JSON 404s for unknown `/api` and `/mock` routes.
- **Client** (21, Vitest + Testing Library): filtering, deadline wording and summary counts. Full-page flows cover priority order and links, filtering into an empty state and back, the partial-outage banner, total failure then retry, a failed refresh that keeps the existing data, and the demo controls.

## Decisions and trade-offs

- **Partial results over all-or-nothing.** An outage in the Helpdesk shouldn't hide everyone's CRM work, so the API returns what it has and says what's missing.
- **Filtering in the browser.** The page loads all tasks once, so filtering is instant and needs no extra requests. That suits hundreds of tasks; for thousands I'd move filtering and pagination into the API (`?employee=&status=&page=`).
- **Ranking on the server.** There is one source of truth for the order, and the rules are tested in one place.
- **Mocks called over HTTP.** It's one process to run, yet the integration code (timeouts, status codes, parsing) is real.
- **Plain JavaScript.** The shared task shape is documented once, in [normalize.js](../server/src/sources/normalize.js).

## What I'd add next

- Sign-in (SSO), with each employee's own tasks shown by default
- Short-lived caching of source responses, and retries with backoff for brief network errors
- Pagination when reading from the source systems (the mocks return everything in one response)
- Filters kept in the URL, so a filtered view can be bookmarked or shared
- A CI pipeline: lint, tests and image build on every push
