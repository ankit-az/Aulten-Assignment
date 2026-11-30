# Employee Task Dashboard

One place for an employee's work. The dashboard pulls tasks from two separate systems, a **CRM** (sales activities) and a **Helpdesk** (support tickets), and merges them into a single list ranked by deadline and urgency. You can filter the list by employee and by status, and open any task in the system it came from.

**Stack:** React 19, Vite and Tailwind CSS for the app · Node.js and Express 5 for the API · Docker · Vitest for tests. Written in plain JavaScript.

![Dashboard](docs/screenshots/dashboard.png)

## Run it locally

First get the code:

```bash
git clone https://github.com/ankit-az/Aulten-Assignment.git
cd Aulten-Assignment
```

Then pick one of the two options below. Neither needs a database, API keys or a `.env` file: the mock CRM and Helpdesk are built into the server.

### Option 1: Docker (one command)

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) running (or Docker Engine with the Compose plugin).

```bash
docker compose up --build
```

Open **http://localhost:3000** once both containers have started. Stop the app with `Ctrl+C`, or `docker compose down` if it runs in the background.

If port 3000 is already in use, pick another one:

```bash
APP_PORT=8081 docker compose up --build              # macOS / Linux
$env:APP_PORT=8081; docker compose up --build        # Windows PowerShell
```

### Option 2: Node.js (no Docker)

You need [Node.js](https://nodejs.org/) 22.12 or newer. The API and the app run in two terminals, both started from the project folder.

**Terminal 1: the API** (runs on http://localhost:4000)

```bash
cd server
npm install
npm run dev
```

**Terminal 2: the app** (runs on http://localhost:5173)

```bash
cd client
npm install
npm run dev
```

Open **http://localhost:5173**. The app forwards its `/api` and `/mock` requests to port 4000, so start the API first.

### Try the error handling

At the bottom of the page, open **Demo controls: simulate an API outage**. From there you can take the CRM or the Helpdesk down, or make it hang. The dashboard keeps showing the other system's tasks and explains what is missing.

## How it works

```
browser ──► React app ──► GET /api/tasks  (Express API)
                             ├── HTTP ──► CRM API        /mock/crm/api/activities
                             └── HTTP ──► Helpdesk API   /mock/helpdesk/api/tickets
```

What happens each time the page loads its tasks:

1. **The app asks the API for tasks.** The React app calls one endpoint, `GET /api/tasks`. It does this when the page opens, every 60 seconds after that, and whenever you press refresh.
2. **The API fetches both systems at the same time.** Each call gets 3 seconds. If a system errors, hangs or sends back something unreadable, the API carries on with the other one.
3. **Each system's records are converted to one task format.** The two mock APIs deliberately use different field names, priority scales and status words, as real systems do. One small adapter per system maps them to a single task format, and matches people to the employee directory by email.
4. **Every task gets a priority score, and the list is sorted.** The score is urgency points plus deadline points (table below). Finished tasks go to the bottom.
5. **The API responds with the tasks and a status for each system.** If one system failed, the response still succeeds and says which system is missing and why. Only when both fail does the API return an error.
6. **The app shows the list and applies your filters.** Filtering by employee or status happens in the browser, so it is instant. The summary tiles (open, overdue, due within 24 hours, urgent) update with the filters. Each task title links to its record in the CRM or Helpdesk.

The mock CRM and Helpdesk run inside the same Express server, but the API calls them over HTTP, the same way it would call real systems. Switching to real systems only means setting a few environment variables (listed in [server/.env.example](server/.env.example)).

### How tasks are ranked

**score = urgency points + deadline points**

| Urgency | Points | Deadline | Points |
| --- | --- | --- | --- |
| critical | 60 | overdue | 50 |
| high | 40 | within 24 hours | 40 |
| medium | 20 | within 3 days | 25 |
| low | 0 | within 7 days | 10 |
| | | later, or no deadline | 0 |

A score of 80 or more is **Urgent**, 55 or more **High**, 30 or more **Medium**, and anything lower **Low**. For example, a critical ticket that is overdue scores 110 (Urgent), and a low-urgency task due in two days scores 25 (Low). When two tasks have the same score, the one with the earlier deadline comes first.

## What's inside

```
Aulten-Assignment/
├── server/                    Express API, plus the mock CRM and Helpdesk
│   ├── server.js              starts the API (port 4000)
│   └── src/
│       ├── app.js             routes: /api/tasks, /api/health, /mock/...
│       ├── config.js          settings read from environment variables
│       ├── data/              the employee directory
│       ├── sources/           one adapter per system (crm.js, helpdesk.js), the shared
│       │                      task format (normalize.js) and the HTTP fetch with timeout
│       ├── services/          priority rules (priority.js) and the service that merges,
│       │                      scores and sorts tasks from every system (taskService.js)
│       └── mocks/             the mock CRM and Helpdesk: sample data, their REST APIs,
│                              record pages that task links open, and the outage switch
├── client/                    React app
│   ├── nginx.conf             nginx settings used by the client's Docker image
│   └── src/
│       ├── App.jsx            page layout: header, alerts, summary, filters, task list
│       ├── api.js             calls to the API, with user-friendly error messages
│       ├── hooks/useTasks.js  loads the tasks, refreshes every minute, keeps old data on failure
│       ├── components/        header, summary tiles, filter bar, task list, loading/empty/error
│       │                      states, and the demo outage controls
│       └── lib/               filtering, deadline wording ("Overdue by 2h"), summary counts, labels
├── docs/
│   ├── DESIGN.md              design notes: API format, every error case, configuration, trade-offs
│   └── screenshots/
├── docker-compose.yml         runs two containers: nginx serving the app, and the API
└── Dockerfile                 a single-container build, where Express serves the app too (for hosting)
```



cd ../client
npm test          # 21 tests: filters, deadline wording, full page flows
npm run lint      # ESLint
```

Install dependencies first (`npm install` in each folder) if you haven't run the app with Node.

## More detail

[docs/DESIGN.md](docs/DESIGN.md) covers the rest: how the two mock APIs differ, the full API response, how each error case is handled, all configuration options, the Docker setup, and the design decisions and trade-offs.
