# Build Spec: Smart Curriculum Activity & Attendance App (IH-01)

> This file is written as an instruction set for an AI coding agent (e.g. Claude Code) to build the project end-to-end. Follow the phases in order. Do not skip schema design.

## 0. Project Goal

Build a web app with two roles — **Teacher** and **Student** — that automates attendance via rotating QR codes, shows students their timetable and free-period suggestions, and gives both roles an analytics dashboard.

## 1. Tech Stack (use exactly this unless a dependency fails)

- Frontend: React (Vite) + Tailwind CSS + React Router
- Backend: Node.js + Express
- Database: MongoDB (Atlas or local) via Mongoose — if MongoDB is unavailable, fall back to Firebase Firestore
- Auth: JWT-based email/password auth (bcrypt for hashing)
- QR: `qrcode` npm package (generate) on backend, `html5-qrcode` (scan) on frontend
- Realtime QR refresh: `setInterval` on frontend polling a `/session/current-token` endpoint every 10s, OR Socket.IO if agent prefers push-based updates
- Charts: `recharts`
- Deployment target: frontend → Vercel/Netlify, backend → Render/Railway

## 2. Repository Structure

```
/client                 # React app
  /src
    /pages
      /teacher
      /student
    /components
    /context (AuthContext)
    /api (axios instance + endpoint calls)
/server                  # Express app
  /models
  /routes
  /controllers
  /middleware (auth.js role-check)
  /utils (qrToken.js)
README.md
```

## 3. Database Schema (build this first)

**User**
```
{ _id, name, email, passwordHash, role: "teacher" | "student", classId (for students), createdAt }
```

**Class**
```
{ _id, name, teacherId, subject, schedule: [ { day, period, startTime, endTime } ] }
```

**Session** (one QR attendance window)
```
{ _id, classId, date, activeToken, tokenExpiresAt, startedAt, endedAt }
```

**Attendance**
```
{ _id, sessionId, studentId, markedAt, status: "present" | "absent", deviceId }
```

**Task/Suggestion** (for free periods)
```
{ _id, studentId, subject, taskText, source: "weak-subject" | "pending" | "generic", createdAt }
```

## 4. Anti-Proxy QR Logic (implement exactly — this is the core differentiator)

1. Teacher clicks "Start Session" for a class → server creates a `Session` doc.
2. Server generates a signed token every 10–15 seconds: `token = HMAC(sessionId + timestamp, SECRET)`.
3. Frontend teacher view polls `/api/session/:id/token` every 10s and re-renders the QR with the new token.
4. Student scans → frontend sends `{ sessionId, token, studentId, deviceId }` to `/api/attendance/mark`.
5. Server validates: token matches current active token AND `now <= tokenExpiresAt` AND student hasn't already marked for this session AND deviceId not already used for another student in this session (basic proxy check).
6. On success, create `Attendance` doc with status `present`.
7. Session auto-closes after teacher-set duration (e.g., 10 min); any student not marked by then = `absent`.

## 5. API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

POST   /api/classes                 (teacher)
GET    /api/classes/:teacherId

POST   /api/sessions/start           (teacher) -> creates session
GET    /api/sessions/:id/token       (teacher, polled)
POST   /api/sessions/:id/end         (teacher)

POST   /api/attendance/mark          (student)
GET    /api/attendance/student/:id
GET    /api/attendance/class/:id

GET    /api/timetable/:studentId
GET    /api/freeperiods/:studentId   -> computed, not stored
GET    /api/suggestions/:studentId

GET    /api/analytics/student/:id
GET    /api/analytics/class/:id
```

## 6. Free Period Detection Logic

- Pull the student's class schedule for the day.
- Sort periods by `startTime`.
- Any gap between `endTime` of period N and `startTime` of period N+1 (and gaps before first/after last class within campus hours) = a free period.
- Return list of `{ startTime, endTime, durationMinutes }`.

## 7. Suggestion Engine (keep it rule-based, no ML needed)

Input signals available: attendance % per subject (low attendance = weak engagement signal), any self-tagged "weak subjects" from student profile, pending tasks student manually logged.

Logic:
```
if student has pending task matching free period length -> suggest it
else if student has a subject with attendance < 75% -> suggest "Review notes for <subject>"
else -> suggest from a static rotating pool of generic study tips
```

## 8. Build Order for the Agent

1. Scaffold `/server` with Express, connect DB, implement User model + auth routes. Test with Postman/curl.
2. Implement Class + Session + Attendance models and routes.
3. Build QR token generation + validation logic (Section 4). Write a quick script to simulate two "students" hitting the endpoint to confirm proxy protection works.
4. Scaffold `/client` with Vite, Tailwind, routing, AuthContext.
5. Build Teacher pages: Login, Dashboard, Create Class, Start Session (QR display + live refresh), Attendance History.
6. Build Student pages: Login, Dashboard, QR Scanner, Timetable, Free Periods + Suggestions.
7. Build Analytics dashboard (Recharts) for both roles: attendance %, trend line, class-wise summary bar chart.
8. Add bonus features if time allows: PDF export (`jspdf`), dark mode (Tailwind `dark:` classes + toggle), Admin dashboard.
9. Seed the database with realistic demo data (5 students, 2 teachers, 3 classes, a week of attendance history) — write a `seed.js` script.
10. Deploy: backend to Render, frontend to Vercel; wire env vars for API base URL.

## 9. Definition of Done (for the agent to self-check)

- [ ] Teacher can create a class and start a session; QR visibly refreshes every 10–15s.
- [ ] Student can scan and get marked present exactly once per session.
- [ ] A stale/expired QR token is rejected with a clear error.
- [ ] Timetable and free periods render correctly for a seeded student.
- [ ] At least one non-generic suggestion appears based on real data (not hardcoded).
- [ ] Analytics charts render real data from the DB, not mock data.
- [ ] App is deployed and reachable via a public URL.
- [ ] README documents setup, env vars, and how to run locally.
