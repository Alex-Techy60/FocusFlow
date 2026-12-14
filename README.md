# FocusFlow

**FocusFlow** is a full-stack personal productivity and daily planning web application built with **React**, **Vite**, **Node.js**, **Express**, and **MongoDB Atlas (Mongoose)** with JWT access + refresh token authentication.

---

## Features

- **Authentication & Security**
  - User registration and sign-in with `bcryptjs` password hashing.
  - Dual-token JWT flow: short-lived Bearer access token (in memory) + HTTP-only refresh token cookie with rotation and revocation on sign-out.
  - Strict user ownership checks and database indexes on all MongoDB collections.
- **Dashboard (Today's Plan)**
  - View, filter (`Pending`, `Completed`, `All`), and toggle today's planned tasks.
  - Quick-add new tasks directly to today's plan or pick existing tasks from your library.
  - Live circular progress ring and quick summary stats (`Planned`, `Done`, `Remaining`).
- **My Tasks (Task Library)**
  - Master library of reusable tasks with title, description, category, and priority (`High`, `Medium`, `Low`).
  - Search and filter by category or priority, edit or delete tasks (with confirmation), and add any task to today's plan.
- **Categories**
  - Tasks organized across `Work`, `Study`, `Personal`, `Health`, and `General` with expand/collapse cards, today's completion progress bar, and quick-add.
- **Sessions**
  - Custom daily schedule blocks with color coding, multiple `HH:MM` time slots, active days, overlap validation, and a weekly overview grid.
- **Progress**
  - Global productivity metrics (`Library Tasks`, `Days Tracked`, `Avg Completion`, `Current Streak`, `Best Day`), 30-day completion bar chart, and day-by-day breakdown table.
- **History**
  - Pick any calendar date or jump to any active day to inspect and toggle that day's task list independently.
- **Profile**
  - Manage personal details (`Full Name`, `Age`, `Email`, `Profession`, `Bio`) and view lifetime productivity stats.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Lucide Icons, CSS Design System (`tokens.css` + UI primitives)
- **Backend:** Node.js, Express 4, Helmet, CORS, Cookie Parser
- **Database:** MongoDB Atlas + Mongoose 8
- **Auth:** JWT (`jsonwebtoken`) + `bcryptjs`

---

## Project Structure

```text
├── server/
│   ├── .env.example             # Environment variable template
│   ├── package.json             # Backend dependencies & scripts
│   └── src/
│       ├── config/              # env.js & db.js (MongoDB Atlas connection)
│       ├── middleware/          # auth.js & errorHandler.js
│       ├── models/              # User, Task, DailyPlan, Session
│       ├── routes/              # auth, profile, tasks, plans, sessions
│       ├── utils/               # AppError, jwt, validation
│       ├── app.js               # Express app configuration
│       └── server.js            # Server entry point
└── src/
    ├── components/
    │   ├── layout/              # Header, Sidebar, Layout
    │   ├── progress/            # Circular ProgressBar
    │   ├── tasks/               # TaskSection, TaskList, TaskItem
    │   └── ui/                  # Standardized UI primitives & ToastContainer
    ├── context/
    │   └── AppContext.jsx       # Global state synced with backend API
    ├── pages/                   # AuthPage, Dashboard, MyTasks, Categories, Sessions, Progress, History, Profile
    ├── services/
    │   └── api.js               # Fetch client with automatic JWT refresh
    ├── styles/
    │   └── tokens.css           # Design system tokens
    └── utils/                   # Local-timezone date helpers & validation
```

---

## Getting Started

### 1. Configure MongoDB Atlas & Environment Variables

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) and copy your connection string.
2. Copy `server/.env.example` to `server/.env`:
   ```bash
   cp server/.env.example server/.env
   ```
3. Update `server/.env` with your MongoDB Atlas URI and strong random secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.

### 2. Install Dependencies

```bash
# Frontend dependencies
npm install

# Backend dependencies
npm --prefix server install
```

### 3. Run the Application

In two terminals:

```bash
# Terminal 1: Start Express API server (port 5000)
npm --prefix server run dev

# Terminal 2: Start Vite frontend dev server (port 5173, proxies /api -> localhost:5000)
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite frontend dev server |
| `npm run build` | Build frontend production bundle into `dist/` |
| `npm run lint` | Run Oxlint across frontend files |
| `npm --prefix server run dev` | Start Express backend with `--watch` |
| `npm --prefix server start` | Start Express backend in production mode |
