# IH-01 Smart Curriculum — Activity & Attendance App

Full-stack attendance + study-suggestion platform with rotating anti-proxy QR codes,
timetables, free-period suggestions, and analytics dashboards.

- **Backend**: Node.js, Express, Mongoose, JWT, bcryptjs — runs on **in-memory MongoDB** (no install needed).
- **Client**: React 18, Vite, Tailwind CSS (dark UI), Recharts, html5-qrcode.

## Features

- Role-based auth: teachers & students (JWT, bcrypt passwords).
- **Rotating QR attendance** — HMAC-signed token with a 10-second window, previous window grace, and expiry grace.
  The QR payload carries the session id; the student's camera scan decodes it and calls `POST /api/attendance/mark`.
- **Anti-proxy protection** — one mark per student per session, and a unique per-device id blocks using another device's QR to mark for someone else.
- Sessions auto-close at their end time (lazy marking of absent students).
- Timetables with free-period computation per weekday.
- **Free-period study suggestions** — rule engine: pending task fit → weak-subject fit → generic pool.
- Student & class analytics (attendance %, trends).

## Quick start

> MongoDB is bundled in-memory. The first boot downloads a MongoDB binary automatically
> (already cached after the first run). No environment variables are required; optional `.env`:

```
PORT=5000
JWT_SECRET=change-me
QR_SECRET=change-me
API_BASE=http://localhost:5000/api
```

### 1. Start the backend

```
cd server
npm install
npm run dev          # or: node src/index.js
```

Seeds demo data automatically on first boot (empty DB). Force reseed:

```
npm run seed -- --force
```

### 2. Start the client

```
cd client
npm install
npm run dev
```

Open http://localhost:5173 (Vite proxies `/api` → `http://localhost:5000`).

## Demo accounts

| Role    | Email                  | Password     |
| ------- | ---------------------- | ------------ |
| Teacher | `ananya@school.edu`    | `password123` |
| Student | `aarav@school.edu`     | `password123` |
| Student | `ishita@school.edu`    | `password123` |
| Student | `rohan@school.edu`     | `password123` |
| Student | `sneha@school.edu`     | `password123` |
| Student | `kabir@school.edu`     | `password123` |

Teacher: **Classes → Start session** shows the live QR (refreshes every 10 s with the rotation).
Student: **Scanner** page scans it. `aarav` has deliberately low attendance to demo weak-subject suggestions.

## Scanning with a phone (camera needs HTTPS)

Browsers block the camera on plain `http://`. The server also runs HTTPS on **port 5443**
(a self-signed cert in `server/certs/`).

1. Phone and PC on the **same Wi-Fi**. Find the PC's LAN IP: `ipconfig`.
2. On the phone open `https://<PC-LAN-IP>:5443` — Chrome shows "Your connection is not private" → **Advanced → Proceed**.
3. Log in as a student and use the **Scanner**. Camera now works.

Regenerate the cert anytime: `cd server; npm run cert`.

## Verify

```
cd server
npm run verify          # node scripts/verify-api.js   — 18 API checks
npm run proxy-test      # node scripts/proxy-test.js   — 4 anti-proxy checks
npm run e2e             # node scripts/e2e-scan.js     — full QR scan path
```

## API overview

| Method | Endpoint                        | Purpose                        |
| ------ | ------------------------------- | ------------------------------ |
| POST   | `/api/auth/register`            | Create teacher/student account |
| POST   | `/api/auth/login`               | JWT login                      |
| GET    | `/api/auth/me`                  | Current user profile           |
| GET/POST | `/api/classes`                | List / create classes          |
| POST   | `/api/sessions/start`           | Start session → QR payload     |
| GET    | `/api/sessions/:id/token`       | Fresh rotating token+payload   |
| GET    | `/api/sessions/:id`             | Session detail + live roster   |
| POST   | `/api/sessions/:id/end`         | Close a session early          |
| POST   | `/api/attendance/mark`          | Mark attendance from a scan    |
| GET    | `/api/attendance/session/:id`   | Session attendance rows        |
| GET    | `/api/attendance/student`       | Student's attendance history   |
| GET    | `/api/timetable/:classId`       | Weekly timetable               |
| GET    | `/api/freeperiods/:classId`     | Free periods per weekday       |
| GET    | `/api/suggestions/student`      | Free-period study suggestions  |
| GET    | `/api/tasks` / POST `/api/tasks` | Student task list / add task  |
| PATCH  | `/api/tasks/:id`                | Toggle task completion         |
| GET    | `/api/analytics/student`        | Student analytics              |
| GET    | `/api/analytics/class/:id`      | Class analytics                |

## How the anti-proxy QR works

1. `issueToken(classId, ts)` = HMAC-SHA256(`${classId}:${10sWindowStart}`, `QR_SECRET`).
2. The QR payload is base64url JSON `{ sessionId, token }`; the scanner decodes it before marking.
3. Verification accepts the **current** window and the **previous** window, plus a 5 s expiry grace.
4. Each token is single-use per student per session; a per-session `deviceId` is stored, so a
   second scan from a different device for the same student is rejected.
