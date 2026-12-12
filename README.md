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

## AI-assisted development

I used Codex to review how NexFlow handles workflow requests, keyboard input, and execution updates. Comparing the API response with the background execution code clarified an important distinction. A successful request means the server accepted the workflow. The execution history shows whether the run succeeded.

### Three tasks reviewed with Codex

1. **Check API error handling.** In [the execution controller](apps/backend/src/controller/executionController.ts), a missing workflow ID returns HTTP 400 and an unknown workflow returns HTTP 404. The controller also rejects unsupported actions before creating an execution record.
2. **Review keyboard access to action cards.** [ActionCard](apps/client/src/components/ActionCard.tsx) attaches a click handler to a [Card](apps/client/src/components/ui/card.tsx) that renders as a div. A native button would let keyboard users focus the action and select it with Enter or Space.
3. **Trace failure reporting.** The [workflow engine](apps/backend/src/engine/engine.ts) marks the trigger as successful when the first action starts. If Telegram later fails, the controller can mark that same trigger as failed. A useful regression test would check that the failed action and the overall run show failure while the completed trigger stays successful.

These findings came from reading the source code. The keyboard improvement and regression test are proposed follow-ups.

---

## License

ISC
