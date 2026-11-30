# Employee Task Dashboard

A dashboard that pulls tasks from two mock REST APIs, a **CRM** and a **Helpdesk**, and merges them into one list ranked by deadline and urgency. You can filter by employee and status, and open any task in the system it came from.

**Stack:** React 19, Vite, Tailwind CSS · Node.js, Express 5 · Docker · Vitest. Plain JavaScript.

![Dashboard](docs/screenshots/dashboard.png)

## Setup

```bash
git clone https://github.com/ankit-az/Aulten-Assignment.git
cd Aulten-Assignment
```

No database, API keys or `.env` file are needed: the mock CRM and Helpdesk are built into the server.

### Option 1: Docker

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) running.

```bash
docker compose up --build
```

Open **http://localhost:3000**. Stop it with `Ctrl+C` or `docker compose down`. If port 3000 is busy, set another one: `APP_PORT=8081 docker compose up --build` (PowerShell: `$env:APP_PORT=8081; docker compose up --build`).

### Option 2: Node.js

You need [Node.js](https://nodejs.org/) 22.12 or newer. Start the API first, then the app, in two terminals:

```bash
# Terminal 1: API on http://localhost:4000
cd server
npm install
npm run dev
```

```bash
# Terminal 2: app on http://localhost:5173
cd client
npm install
npm run dev
```

Open **http://localhost:5173**.

### Tests

```bash
cd server
npm test          # 49 tests
cd ../client
npm test          # 21 tests (npm run lint for ESLint)
```

## How it works

The React app calls one endpoint, `GET /api/tasks`. The Express API fetches the CRM and Helpdesk in parallel (3-second timeout each), converts their different formats into one task format, scores each task (urgency points + deadline points) and returns the list sorted. If one system fails, the other's tasks still show, with a banner explaining what is missing.

To see this, open **Demo controls** at the bottom of the page and take either mock API down.

| Folder | Contents |
| --- | --- |
| `server/` | Express API: one adapter per system (`src/sources`), priority rules (`src/services`), and the mock CRM and Helpdesk (`src/mocks`) |
| `client/` | React app: components, data loading hook, and filter and formatting helpers (`src/lib`) |
| `docs/` | [DESIGN.md](docs/DESIGN.md): ranking rules, error handling, API, configuration and trade-offs |

`docker-compose.yml` runs the app as two containers (nginx serving the React build, and the API). The root `Dockerfile` builds a single container where Express serves the app too, for hosting.
