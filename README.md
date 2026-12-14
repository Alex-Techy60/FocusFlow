# FocusFlow

**FocusFlow** is a full-stack personal productivity and daily planning web application built with **React**, **Vite**, **Node.js**, **Express**, and **MongoDB Atlas (Mongoose)** with JWT access + refresh token authentication.

- **Guest Mode (Local Storage):** Start using FocusFlow immediately without signing in — all tasks, daily plans, sessions, and profile data are persisted in `localStorage`.
- **Authenticated Mode (MongoDB Atlas):** Sign in or create an account to sync and persist all data directly with the Express + MongoDB backend via JWT access & HTTP-only refresh tokens.

---

## Project Structure

```text
FocusFlow/
├── package.json                 # Root convenience scripts (dev:client, dev:server, build, lint)
├── client/                      # Frontend (React + Vite)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js           # Proxies /api -> http://localhost:5000
│   └── src/
│       ├── components/
│       │   ├── layout/          # Header, Sidebar, Layout
│       │   ├── progress/        # Circular ProgressBar
│       │   ├── tasks/           # TaskSection, TaskList, TaskItem
│       │   └── ui/              # Standardized UI primitives & ToastContainer
│       ├── context/
│       │   └── AppContext.jsx   # Global workspace state
│       ├── pages/               # Dashboard, MyTasks, Categories, Sessions, Progress, History, Profile, AuthModal
│       ├── services/
│       │   ├── api.js           # Fetch API client with automatic JWT refresh
│       │   └── dataRepository.js# Unified storage adapter (API when signed in, localStorage for guest)
│       ├── styles/
│       │   └── tokens.css       # Design system tokens
│       └── utils/               # Local-timezone date helpers, storage sanitizers, validation
└── server/                      # Backend (Node.js + Express + Mongoose)
    ├── .env.example             # Environment variable template
    ├── package.json
    └── src/
        ├── config/              # env.js & db.js (MongoDB Atlas)
        ├── middleware/          # auth.js & errorHandler.js
        ├── models/              # User, Task, DailyPlan, Session
        ├── routes/              # auth, profile, tasks, plans, sessions
        ├── utils/               # AppError, jwt, validation
        ├── app.js               # Express app configuration
        └── server.js            # Server entry point
```

---

## Getting Started

### 1. Configure MongoDB Atlas & Environment Variables

```bash
cp server/.env.example server/.env
```

Update `server/.env` with your `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.

### 2. Install Dependencies

```bash
npm --prefix client install
npm --prefix server install
```

### 3. Run the Application

In two terminals:

```bash
# Terminal 1: Start Express API server (port 5000)
npm run dev:server

# Terminal 2: Start Vite frontend dev server (port 5173)
npm run dev:client
```

### Available Root Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev:client` | Start Vite frontend dev server (`client/`) |
| `npm run dev:server` | Start Express backend with `--watch` (`server/`) |
| `npm run build` | Build frontend production bundle (`client/dist/`) |
| `npm run lint` | Run Oxlint across `client/` |
| `npm start` | Start Express backend in production mode |
