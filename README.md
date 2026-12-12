# NexFlow

A visual workflow automation platform. Build automations with a drag-and-drop editor, connect apps via credentials, and run workflows with real-time execution streaming.

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react)
![Node](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb)
![License](https://img.shields.io/badge/License-ISC-lightgrey)

---

## Application screenshots

### Landing page

![NexFlow landing page with a sample workflow branching from a manual trigger](docs/screenshots/landing.png)

### Create an account

![Sign-up form with username, email and password fields](docs/screenshots/signup.png)

### Dashboard

![New dashboard with tabs for workflows, credentials and executions and a Create Workflow button](docs/screenshots/dashboard.png)

## Features

- **Visual workflow builder** — Design automations with a node-based editor (React Flow)
- **Triggers & actions** — Manual Run and Webhook triggers, plus the Telegram action
- **Credentials** — Securely store and reuse API keys (Telegram)
- **Real-time executions** — Live execution status via Server-Sent Events (SSE)
- **Auth** — Email and password with JWT sessions
- **Dashboard** — Manage workflows, credentials, and execution history

---

## Tech Stack

| Layer        | Technologies |
|-------------|--------------|
| **Monorepo** | pnpm, Turborepo |
| **Frontend** | React 19, Vite 7, TypeScript, Tailwind CSS 4, Radix UI, shadcn/ui, React Flow (@xyflow/react), Motion |
| **Backend**  | Node.js, Express 5, TypeScript |
| **Database** | MongoDB Node.js driver |
| **Auth**     | JWT (jsonwebtoken), HTTP-only cookies |
| **Integrations** | Telegram Bot API |
| **Deploy**   | Vercel (client) |

---

## Project Structure

```
NexFlow/
├── apps/
│   ├── client/          # React SPA (Vite)
│   └── backend/         # Express API
├── packages/
│   ├── db/              # MongoDB connection and data access
│   └── typescript-config/  # Shared tsconfigs
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

---

## Prerequisites

- **Node.js** ≥ 18
- **pnpm** 9.x (`npm install -g pnpm`)
- **MongoDB** (Atlas or a local replica set)

---

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/aryakapse-06/Nexflow.git
cd Nexflow
pnpm install
```

### 2. Environment variables

**Backend** (`apps/backend/`). Create `.env`:

```env
MONGODB_URI="mongodb://127.0.0.1:27017/?replicaSet=rs0"
MONGODB_DB="NexFlow"
# Optional comma-separated list of deployed frontend origins
CLIENT_ORIGINS=""
JWT_SECRET="replace-with-a-long-random-secret"
```

**Client** (`apps/client/`). Create `.env`:

```env
VITE_BACKEND_URL="http://localhost:3000"
```

The backend creates collection indexes on startup. Atlas or a replica set is required for transactional workflow deletion.

### 3. Run development

From repo root:

```bash
pnpm dev
```

- **Client:** http://localhost:5173  
- **Backend:** http://localhost:3000  

To run a single app:

```bash
pnpm dev --filter=client
pnpm dev --filter=backend
```

---

## Scripts

| Command | Description |
|--------|-------------|
| `pnpm dev` | Start all apps in dev mode (Turborepo) |
| `pnpm build` | Build all apps and packages |
| `pnpm lint` | Lint all packages |
| `pnpm format` | Format code with Prettier |
| `pnpm check-types` | Type-check all packages |

---

## API Overview

| Base path | Description |
|-----------|-------------|
| `/api/auth` | Sign up, sign in, sign out, session |
| `/api/credentials` | CRUD for credentials (Telegram) |
| `/api/workflows` | Workflow CRUD |
| `/api/webhook` | Webhook trigger endpoint |
| `/api/execute` | Run workflow / execution status |
| `/api/availableTrigger` | List available triggers |
| `/api/v1/execute/stream` | SSE stream for execution updates |

---

## Deployment

- **Frontend:** Configured for Vercel (`apps/client/vercel.json`). Set `VITE_BACKEND_URL` to your API URL.
- **Backend:** Run on any Node host (e.g. Railway, Render, Fly.io). Set env vars and ensure CORS `allowedOrigins` includes your frontend URL.
- **Database:** Configure MongoDB and the JWT signing secret through the backend host's environment settings. Set NODE_ENV=production for secure session cookies.



---

## AI-assisted development and testing

### Code0 and independent verification

The table pairs five review topics for the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) with results from an isolated test run. Specific Code0 suggestions and any changes made in response have yet to be documented.

| Development activity | Review question for Code0 | Independent checks and results |
| --- | --- | --- |
| Authentication and validation | How does the API handle duplicate accounts and incorrect passwords? | Registration returned HTTP 201. Reusing the email returned 409, and an incorrect password returned 401. |
| MongoDB integration | How can we confirm that edits persist and deletion removes related records? | A separate GET request returned the edited workflow title. After deletion, MongoDB contained no remaining workflows or executions in the test database. |
| API testing | Which invalid inputs should the workflow endpoints reject? | Creating a workflow with an empty request body and starting a run without a workflow ID both returned HTTP 400. |
| Workflow execution | How can we tell when a background run finishes? | The API returned HTTP 200 when it accepted a trigger-only run. A later MongoDB query confirmed the final status was `SUCCESS`. |
| React frontend | How should dashboard access change after logout? | In Chrome, signup opened the dashboard. After logout, visiting the dashboard redirected to sign-in. Signing back in restored access to the workflow editor. |

The tests used a temporary MongoDB replica set and dummy credentials. They did not cover live Telegram delivery or external webhook requests.

---

## License

ISC
