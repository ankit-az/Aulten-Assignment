# Employee Task Dashboard

A web app that pulls tasks from two mock REST APIs, a **CRM** and a **Helpdesk**, into one list ranked by deadline and urgency. You can filter by employee and status, and open any task in the system it came from.

**Stack:** React 19, Vite, Tailwind CSS · Node.js, Express 5 · Docker · Vitest. Plain JavaScript.

![Dashboard](docs/screenshots/dashboard.png)

## Setup

### Option 1: Docker (recommended)

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine with Compose).

```bash
git clone https://github.com/GITHUB_USER/employee-task-dashboard.git
cd employee-task-dashboard
docker compose up --build
```

Open **http://localhost:3000**. Stop it with `docker compose down`.

If port 3000 is busy: `APP_PORT=8081 docker compose up --build` (PowerShell: `$env:APP_PORT=8081; docker compose up --build`).

### Option 2: Node.js

You need Node.js 22.12 or newer. Run the API and the app in two terminals:

```bash
cd server && npm install && npm run dev    # API on http://localhost:4000
cd client && npm install && npm run dev    # app on http://localhost:5173
```

### Tests

```bash
cd server && npm test     # 49 tests
cd client && npm test     # 21 tests; npm run lint runs ESLint
```

## What it does

| Requirement | Implementation |
| --- | --- |
| Tasks from two mock REST APIs | The CRM and Helpdesk mocks return deliberately different formats. One adapter per system converts them into a single task shape. |
| Prioritisation | Score = urgency points + deadline points, mapped to Urgent / High / Medium / Low (table below). Overdue critical work comes first; finished work goes to the bottom. |
| Filters | By employee (including unassigned) and by status. The summary tiles and counts follow the filters. |
| Links to source apps | Each task title opens its CRM or Helpdesk record in a new tab. |
| Error handling | Each API has a 3-second timeout. If one fails, its tasks are left out and a banner says why, while the rest still show. If everything fails, the page explains each failure and offers _Try again_. |
| Responsive interface | Table-style rows on wide screens, stacked cards on phones ([screenshot](docs/screenshots/mobile.png)). |

**Try it:** open **Demo controls** at the bottom of the page to take either mock API down or make it hang, and watch how the dashboard handles it.

## How it works

```
browser ─► React app ─► GET /api/tasks (Express)
                          ├─ HTTP ─► CRM API       /mock/crm/api/activities
                          └─ HTTP ─► Helpdesk API  /mock/helpdesk/api/tickets
```

The Express API calls both systems in parallel, converts their records into one format, scores and sorts the tasks, and returns them with a status for each system. The mocks run inside the same server but are called over HTTP, so pointing at real systems only means changing environment variables.

| Urgency | Points | Deadline | Points |
| --- | --- | --- | --- |
| critical | 60 | overdue | 50 |
| high | 40 | within 24 hours | 40 |
| medium | 20 | within 3 days | 25 |
| low | 0 | within 7 days | 10 |
| | | later, or none | 0 |

A score of 80 or more is Urgent, 55 or more High, 30 or more Medium, and anything lower Low.

## Project structure

```
server/                Express API
  src/sources/         one adapter per system (CRM, Helpdesk)
  src/services/        priority rules, and the task service that merges everything
  src/mocks/           the mock CRM and Helpdesk: APIs, record pages, outage switch
client/                React app
  src/components/      header, summary, filters, task list, states, demo controls
  src/hooks/           loading and refreshing the data
  src/lib/             filters, deadline wording, labels
docker-compose.yml     two containers: nginx serving the app, and the API
Dockerfile             one container for hosting (Express serves the app too)
render.yaml            Render deployment for the live demo
```

## Deploying the demo

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/GITHUB_USER/employee-task-dashboard)

The button (or **New > Blueprint** in Render) builds the root `Dockerfile` on Render's free tier. Free services sleep after 15 minutes without visitors, so the first page load after a break takes about a minute.

---

More detail (worked priority examples, every error case, the API, configuration and design trade-offs) is in **[docs/DESIGN.md](docs/DESIGN.md)**.
