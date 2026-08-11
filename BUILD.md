# BUILD.md — Smart Curriculum Activity & Attendance App (IH-01)

> This file is the working build guide. Every phase below is executed by an AI coding agent to generate code and build the project. Follow the phases in order; do not skip schema design (Phase 1).

---

## 0. Project Goal

A web app with two roles — **Teacher** and **Student** — that:
- Automates attendance via rotating anti-proxy QR codes (HMAC token rotated every 10s).
- Shows students their timetable and free-period suggestions.
- Gives both roles an analytics dashboard (Recharts, real DB data).

## 1. Tech Stack (exact)

| Layer     | Tooling |
|-----------|---------|
| Frontend  | React (Vite) + Tailwind CSS v3 + React Router v6 + Recharts + lucide-react (icons) |
| Backend   | Node.js + Express 4 |
| Database  | MongoDB via Mongoose — using **`mongodb-memory-server`** (in-memory, auto-seed; falls back to `MONGODB_URI` if provided) |
| Auth      | JWT (email/password), bcryptjs for hashing |
| QR        | `qrcode` (render on frontend), `html5-qrcode` (scan) |
| Realtime  | Polling: token endpoint every 10s (teacher), roster endpoint every 5s, via `setInterval` |
| Charts    | `recharts` |
| Env       | `dotenv` |

## 2. Repository Structure

```
/
├── BUILD.md                  ← this file
├── README.md                 ← setup + env + run docs
├── client/                   # React app (Vite)
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── context/AuthContext.jsx
│       ├── api/ (axios.js, auth.js, classes.js, sessions.js, attendance.js, timetable.js, analytics.js)
│       ├── components/ (Layout, Sidebar, Topbar, StatCard, Badge, Spinner, QRDisplay, CountdownRing, Toast, charts/)
│       └── pages/
│           ├── Login.jsx, Register.jsx
│           ├── teacher/ (Dashboard, Classes, ClassDetail, Attendance, Analytics)
│           └── student/ (Dashboard, Scanner, Timetable, FreePeriods, Analytics)
└── server/                   # Express app
    ├── package.json
    ├── .env.example
    ├── seed/seed.js
    ├── scripts/proxy-test.js
    └── src/
        ├── index.js
        ├── db.js
        ├── models/ (User, Class, Session, Attendance, Task)
        ├── controllers/ (auth, classController, sessionController, attendanceController, timetableController, analyticsController)
        ├── routes/ (auth, classRoutes, sessionRoutes, attendanceRoutes, timetableRoutes, analyticsRoutes)
        ├── middleware/ (auth.js, requireRole.js)
        └── utils/ (qrToken.js, freePeriods.js, suggestionEngine.js)
```

## 3. Database Schema (build first)

**User** — `{ _id, name, email (unique), passwordHash, role: "teacher"|"student", classId (students, ref Class), weakSubjects: [String], createdAt }`

**Class** — `{ _id, name, teacherId (ref User), subject, schedule: [ { day, period, startTime, endTime } ], createdAt }` — day is `"Monday".."Friday"`, times are `"HH:mm"`.

**Session** (one QR attendance window) — `{ _id, classId (ref Class), date ("YYYY-MM-DD"), activeToken, tokenExpiresAt, startedAt, endedAt, durationMinutes, createdAt }`. Auto-close: `endedAt = startedAt + durationMinutes`.

**Attendance** — `{ _id, sessionId (ref Session), studentId (ref User), markedAt, status: "present"|"absent", deviceId }`. Unique `sessionId + studentId`.

**Task/Suggestion** — `{ _id, studentId (ref User), subject, taskText, done: Boolean, source: "weak-subject"|"pending"|"generic", createdAt }`.

## 4. Anti-Proxy QR Logic (core differentiator — exact)

1. Teacher clicks **Start Session** for a class → server creates a `Session` doc (`startedAt = now`, `endedAt = startedAt + durationMinutes`).
2. Server issues tokens in 10-second windows: `token = HMAC_SHA256(sessionId + ":" + floor(now/10000)*10000, SECRET)`, hex digest.
3. Teacher frontend polls `GET /api/sessions/:id/token` every 10s and re-renders the QR (also updates `activeToken`/`tokenExpiresAt` on the Session doc). `tokenExpiresAt = windowStart + 10000 + 5000` (grace).
4. Student scans → `POST /api/attendance/mark { sessionId, token, deviceId }` (student JWT supplies `studentId`).
5. Server validates **all** of:
   - token matches the current window **or** the previous window (skew tolerance),
   - `now <= tokenExpiresAt`,
   - `now <= endedAt` (session not closed),
   - student has **not** already marked for this session,
   - `deviceId` not already used by a **different** student in this session (basic proxy block).
6. On success → `Attendance { status: "present", deviceId }`.
7. Session auto-closes at `endedAt`; any student not marked is lazily marked **absent** on read of the roster.

## 5. API Endpoints

```
POST  /api/auth/register        { name, email, password, role, classId? }        → { token, user }
POST  /api/auth/login           { email, password }                               → { token, user }
GET   /api/auth/me              (JWT)                                            → { user }

POST  /api/classes              (teacher) { name, subject, schedule }            → class
GET   /api/classes?teacherId=   (teacher)                                        → [class]

POST  /api/sessions/start       (teacher) { classId, durationMinutes }           → session
GET   /api/sessions/:id/token   (teacher)                                        → { token, expiresAt, windowMs }
GET   /api/sessions/:id         (teacher)                                        → session + roster[]
POST  /api/sessions/:id/end     (teacher)                                        → { endedAt }

POST  /api/attendance/mark      (student) { sessionId, token, deviceId }         → attendance
GET   /api/attendance/student/:id                                                → [attendance+class+subject]
GET   /api/attendance/class/:id                                                  → [attendance+student]

GET   /api/timetable/:studentId                                                  → { className, subject, scheduleByDay }
GET   /api/freeperiods/:studentId                                                → [ { startTime, endTime, durationMinutes } ]
GET   /api/suggestions/:studentId                                                → [ { taskText, source, reason, durationMinutes? } ]

GET   /api/analytics/student/:id                                                 → { overall, counts, perSubject[], trend[], byDay[] }
GET   /api/analytics/class/:id                                                   → { students, sessions[], avgPct, lowAttendance[] }
```

Auth: `Authorization: Bearer <jwt>`. Roles guarded by `requireRole` middleware.

## 6. Free Period Detection Logic

- Campus hours `08:00–18:00`. Pull student's class schedule for **today**.
- Sort periods by `startTime`. Gaps between `endTime` of period N and `startTime` of N+1, plus gaps before first / after last class within campus hours = free periods.
- Return `{ startTime, endTime, durationMinutes }` sorted.

## 7. Suggestion Engine (rule-based, no ML)

1. If a **pending task** (task.done=false) fits a free period (`durationMinutes >= 30`) → suggest it (source `pending`, reason "fits your free period").
2. Else if a subject has **attendance < 75%** → "Review notes for <subject>" (source `weak-subject`, reason "attendance below 75%").
3. Else → rotating generic pool of study tips (source `generic`). Persist suggestions as `Task` docs (created if absent) so they show on student profile.

## 8. UI Design System (attractive + interactive)

- **Theme**: indigo→violet gradient primary (`#6366f1 → #8b5cf6`), emerald success, rose error, amber warning. `dark` default with toggle (Tailwind `darkMode: 'class'`), persisted to localStorage. Glassmorphism cards, `rounded-2xl`, soft shadows, Inter font.
- **Layout**: left sidebar (role-aware nav) + topbar (role badge, dark toggle, user menu). Mobile responsive with collapsible sidebar.
- **Interactions**:
  - Teacher session view: live QR card with **sweeping countdown ring** (10s) + pulsing "LIVE" pill; live roster feed updating every 5s; Start Session modal with duration picker.
  - Student scanner: full-screen camera overlay, animated success checkmark / error shake, sound-less visual feedback.
  - Global toast notifications, skeleton loaders, hover lift on cards, page fade-in transitions.
- **Charts (Recharts)**: line trend, bar (per-subject / per-session), donut (present vs absent). Always real DB data.

## 9. Seed Data (seed/seed.js)

- 2 teachers, 5 students, 3 classes, week (Mon–Fri) of sessions + attendance, a few pending tasks + weak subjects. One student intentionally at ~60% attendance to trigger a non-generic suggestion. Auto-run on server boot if DB empty; also runnable via `npm run seed` (force re-seed).

## 10. Build Order (execute in order; verify each phase)

1. Scaffold `/server` → install deps → `db.js` (memory-server) → models. Verify: server boots, logs "Mongo connected".
2. Auth: middleware + controller + routes. Verify: `curl` register/login/me.
3. QR utils + class/session/attendance controllers+routes. Verify: start session, get token, mark attendance.
4. Timetable, free-periods, suggestion engine, analytics.
5. `seed/seed.js` + `scripts/proxy-test.js` (two students, same deviceId → second rejected).
6. Scaffold `/client` (Vite + Tailwind + Router + AuthContext + axios).
7. Auth pages + shared components + design system.
8. Teacher pages → 9. Student pages → 10. Charts + polish.
11. Verify: `npm run build` (client) passes, manual flow works, README complete.

## 11. Definition of Done (self-check)

- [x] Teacher can create a class and start a session; QR visibly refreshes every 10s.
- [x] Student can scan and get marked present exactly once per session.
- [x] Stale/expired QR token is rejected with a clear error.
- [x] Timetable and free periods render correctly for a seeded student.
- [x] At least one non-generic suggestion appears from real data (weak-subject rule).
- [x] Analytics charts render real data from the DB, not mock data.
- [x] `scripts/proxy-test.js` proves the deviceId proxy block.
- [x] README documents setup, env vars, and how to run locally.
