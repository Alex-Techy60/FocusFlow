# FocusFlow

**FocusFlow** is a full-stack personal productivity and daily planning web application built with **React**, **Vite**, **Node.js**, **Express**, and **MongoDB Atlas (Mongoose)** with JWT access/refresh tokens and Google OAuth 2.0.

- **Guest Mode (`localStorage`):** Start planning immediately without an account — all tasks, daily plans, sessions, and profile data persist locally in the browser.
- **Authenticated Mode (MongoDB Atlas):** Sign in with **Google** or **Email/Password** to sync and persist all data directly with the Express + MongoDB backend.

---

## Architecture

```mermaid
flowchart LR
  Browser["React Client (Vite)"] -->|"Guest Mode"| LS["Browser localStorage"]
  Browser -->|"HTTPS + Bearer JWT + HttpOnly Cookie"| API["Express API Server"]
  API -->|"Mongoose ODM"| Atlas["MongoDB Atlas"]
  Browser -->|"Google Identity Services"| Google["Google OAuth 2.0"]
  API -->|"Verify ID Token"| Google
```

---

## Project Structure

```text
FocusFlow/
├── .github/workflows/ci.yml     # CI pipeline (lint, server tests, client tests, build)
├── docs/API.md                  # REST API reference
├── render.yaml                  # Render backend deployment blueprint
├── package.json                 # Root workspace scripts
├── client/                      # Frontend (React 19 + Vite 8 + Vitest)
│   ├── .env.example
│   ├── vercel.json              # Vercel SPA rewrite rules
│   ├── vite.config.js           # Proxies /api -> http://127.0.0.1:5000
│   └── src/
│       ├── components/          # layout/, progress/, tasks/, auth/, ui/
│       ├── context/             # AppContext.jsx
│       ├── pages/               # Dashboard, MyTasks, Categories, Sessions, Progress, History, Profile, AuthPage
│       ├── services/            # api.js (JWT refresh), dataRepository.js (API / localStorage)
│       ├── styles/              # tokens.css
│       ├── tests/               # Vitest unit & component tests
│       └── utils/               # date.js, storage.js, validation.js
└── server/                      # Backend (Node.js + Express + Mongoose 9)
    ├── .env.example
    ├── tests/                   # node:test unit & API integration tests
    └── src/
        ├── config/              # env.js & db.js
        ├── middleware/          # auth.js, errorHandler.js, requestLogger.js
        ├── models/              # User, Task, DailyPlan, Session
        ├── routes/              # auth, profile, tasks, plans, sessions
        ├── utils/               # AppError, jwt, validation
        ├── app.js
        └── server.js
```

---

## Getting Started

### 1. Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

- In `server/.env`, configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `GOOGLE_CLIENT_ID`.
- In `client/.env`, configure `VITE_GOOGLE_CLIENT_ID` (same Web Client ID).

### 2. Install & Run Locally

```bash
npm --prefix client install
npm --prefix server install

# Terminal 1: Express API (port 5000)
npm run dev:server

# Terminal 2: Vite dev server (port 5173)
npm run dev:client
```

### 3. Testing, Linting & Building

```bash
npm test          # Runs both server (node:test) and client (Vitest) test suites
npm run lint      # Runs Oxlint on client/
npm run build     # Builds client/dist/
```

---

## Production Deployment

1. **Database (MongoDB Atlas):** Create a cluster, enable automated backups, create a database user, and configure Network Access.
2. **Backend (Render via `render.yaml`):**
   - Deploy the `server/` service (`npm install` / `npm start`, health check `/api/health`).
   - Set `NODE_ENV=production`, `COOKIE_SAME_SITE=none`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, and `CLIENT_ORIGIN=https://<your-vercel-domain>`.
3. **Frontend (Vercel):**
   - Set Root Directory to `client`.
   - Set `VITE_API_URL=https://<your-render-domain>/api` and `VITE_GOOGLE_CLIENT_ID`.
   - Add your production Vercel URL to Google Cloud Console **Authorized JavaScript origins**.

See [docs/API.md](docs/API.md) for the full REST API reference.
