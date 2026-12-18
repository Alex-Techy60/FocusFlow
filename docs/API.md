# FocusFlow REST API Documentation

Base URL:
- Local development: `http://localhost:5000/api` (proxied via Vite `/api`)
- Production: `https://<your-backend-domain>/api`

## Authentication & Error Format

Protected endpoints require `Authorization: Bearer <accessToken>`.
Refresh tokens are stored in an `httpOnly` cookie (`ff_refresh_token`) scoped to `/api/auth`.

All errors follow a consistent envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error description",
    "details": { "field": "Optional field-level error" }
  }
}
```

---

## Health

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns `{ status, service, database }`. Returns `503` if MongoDB is disconnected. |

---

## Auth (`/api/auth`)

| Method | Endpoint | Auth | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ email, password, name? }` | Registers user, hashes password (`bcryptjs`), issues access + refresh tokens. |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | Authenticates email/password user, issues access + refresh tokens. |
| `POST` | `/api/auth/google` | Public | `{ credential }` | Verifies Google ID token via `google-auth-library`, links/creates user, issues tokens. |
| `POST` | `/api/auth/refresh` | Cookie | — | Rotates `ff_refresh_token` cookie and returns `{ accessToken, user }`. |
| `POST` | `/api/auth/logout` | Cookie | — | Revokes refresh token in MongoDB and clears cookie (`204`). |
| `GET` | `/api/auth/me` | Bearer | — | Returns `{ user }` for the authenticated user. |

---

## Profile (`/api/profile`)

| Method | Endpoint | Auth | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/profile` | Bearer | — | Returns `{ profile }`. |
| `PATCH` | `/api/profile` | Bearer | `{ name?, age?, profession?, email?, bio? }` | Validates and updates user profile. |

---

## Tasks (`/api/tasks`)

| Method | Endpoint | Auth | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks` | Bearer | — | Lists all user-owned master tasks (`{ tasks }`). |
| `POST` | `/api/tasks` | Bearer | `{ title, description?, category?, priority?, dateKey? }` | Creates task (and optionally adds it to `dateKey`'s plan). |
| `PATCH` | `/api/tasks/:id` | Bearer | `{ title?, description?, category?, priority? }` | Updates an owned task. |
| `DELETE` | `/api/tasks/:id` | Bearer | — | Deletes an owned task and removes it from all daily plans (`204`). |

---

## Daily Plans (`/api/plans`)

| Method | Endpoint | Auth | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/plans` | Bearer | — | Returns `{ dailyPlans, dailyProgress }` across all dates. |
| `GET` | `/api/plans/:dateKey` | Bearer | — | Returns `{ dateKey, items }` for a `YYYY-MM-DD` date. |
| `POST` | `/api/plans/:dateKey/tasks` | Bearer | `{ taskId }` | Adds an owned task to `dateKey`'s plan. |
| `PATCH` | `/api/plans/:dateKey/tasks/:taskId` | Bearer | `{ completed? }` | Toggles or sets completion for that task on `dateKey` only. |
| `DELETE` | `/api/plans/:dateKey/tasks/:taskId` | Bearer | — | Removes task from `dateKey`'s plan (`204`). |

---

## Sessions (`/api/sessions`)

| Method | Endpoint | Auth | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/sessions` | Bearer | — | Lists all user-owned schedule sessions (`{ sessions }`). |
| `POST` | `/api/sessions` | Bearer | `{ label, description?, color?, days, timeSlots }` | Validates non-overlapping slots and creates session. |
| `PATCH` | `/api/sessions/:id` | Bearer | `{ label?, description?, color?, days?, timeSlots? }` | Validates non-overlapping slots and updates session. |
| `DELETE` | `/api/sessions/:id` | Bearer | — | Deletes an owned session (`204`). |
