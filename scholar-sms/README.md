# Scholar — School Management System

A complete, mobile-friendly, full-stack school management app. Runs entirely on your machine with one command, and deploys to Vercel (frontend + serverless backend) with a Turso database.

**Frontend:** React 19 · Vite · React Router · Recharts
**Backend:** Express · JWT auth (bcrypt) · SQLite via libSQL (local file in dev, Turso in production)
**Design:** custom "Scholar" identity — warm paper, ink, deep-emerald accent; Fraunces / Inter / JetBrains Mono.

---

## Quick start

```bash
npm install
npm run dev      # → http://localhost:3000  (runs API + frontend on one port)
```

On first run the database seeds itself with demo data (24 students, 4 teachers, 3 classes, fees, announcements).

### Demo logins

| Role | Email | Password | Can do |
|------|-------|----------|--------|
| Administrator | `admin@scholar.edu` | `admin123` | Everything: full CRUD, fees, delete |
| Teacher | `teacher@scholar.edu` | `teacher123` | Add/edit students, manage classes, post announcements |
| Student | `student@scholar.edu` | `student123` | Read-only dashboard, classes, fees |
| Guardian | `parent@scholar.edu` | `parent123` | Private portal: their own child's report card, attendance & fees |

You can also tap a demo account on the login screen to fill the form automatically.

---

## What's inside

### Features
- **Auth** — register / login, hashed passwords, 7-day JWT, role-based access (admin / teacher / student / parent)
- **Dashboard** — live counts, enrolment-by-year bar chart, fee-status donut, collection-rate progress, latest announcements
- **Students** — searchable roster, add / edit / remove, class assignment, status tracking
- **Teachers** — staff cards with subject, contact, add / edit / remove (admin)
- **Classes** — class cards with form teacher, room, capacity and live enrolment bars
- **Fees** — per-student billing, filter by status, record payments (with method) that update balances in real time, each issuing a numbered **receipt** with a one-click **PDF download** and a searchable receipts ledger
- **Attendance** — daily register per class and date, one-tap Present / Late / Absent, mark-all, live counts, and present-rate by class
- **Grades & report cards** — per-student grades on the WAEC A1–F9 scale, auto term average and overall grade, printable report card
- **Timetable** — weekly grid per class (5 days × 6 periods), click-to-edit lessons, with teacher double-booking detection that blocks clashes across all classes
- **Exam scheduling** — an exam-week schedule per class with venue + time-overlap clash detection (a hall can't be double-booked and a class can't sit two exams at once)
- **Announcements** — notice board with pinning, posting and deletion
- **Guardian portal** — a parent role linked to one child, with a focused, read-only view of that child's report card, attendance and fees (and nothing else — enforced server-side)

### Roles enforced on the server
Every protected route checks the JWT and role. A student calling a delete endpoint gets `403`; a request with no token gets `401`. The frontend also hides controls the current role can't use, but the server is the source of truth.

---

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev mode — Express serves the API and runs Vite in middleware mode (HMR) on port 3000 |
| `npm run build` | Builds the frontend to `dist/` |
| `npm start` | Production mode — Express serves the built `dist/` + API on port 3000 |

---

## Project structure

```
scholar-sms/
├── server/
│   ├── index.js            Express app — API + serves frontend (Vite dev / dist prod)
│   ├── db.js               libSQL data layer (async; local file in dev, Turso/serverless in prod)
│   ├── auth.js             bcrypt + JWT helpers, authRequired / roleRequired middleware
│   ├── seed.js             demo data on first run
│   └── routes/             auth, students, teachers, classes, fees, announcements, dashboard
├── src/
│   ├── main.tsx · App.tsx  entry + router with protected, role-gated routes
│   ├── auth.tsx            auth context (token in localStorage)
│   ├── api.ts              fetch wrapper with bearer token
│   ├── index.css           design system
│   ├── components/         Layout (sidebar + topbar), ui (toast, modal, badges)
│   └── pages/              Login, Dashboard, Students, Teachers, Classes, Fees, Announcements
├── index.html · vite.config.ts · tsconfig.json
└── package.json
```

---

## Tests

An automated suite (Node's built-in test runner — no extra dependencies) boots a real server against a throwaway SQLite database and asserts the API contract: authentication, the full role-access matrix, CRUD, report-card grading, and both clash rules (timetable and exams).

```bash
npm test
```
```
# tests 13
# pass 13
# fail 0
```


## Deploy

The frontend is a static SPA; the backend is an Express API that runs either as a long-lived server (Render/Docker) or as a Vercel serverless function. Because serverless has no persistent disk, production uses **Turso** (serverless libSQL) for the database. In dev/test it transparently falls back to a local SQLite file, so no account is needed to run locally.

### Vercel + Turso (frontend + backend on Vercel)

1. Create a free database at [turso.tech](https://turso.tech) and grab its URL + auth token:
   ```bash
   turso db create scholar
   turso db show scholar --url           # -> TURSO_DATABASE_URL (libsql://...)
   turso db tokens create scholar        # -> TURSO_AUTH_TOKEN
   ```
2. Push this repo to GitHub and import it in Vercel (**Add New -> Project**).
3. In the Vercel project's **Environment Variables**, add:
   | Key | Value |
   |-----|-------|
   | `TURSO_DATABASE_URL` | your `libsql://...` url |
   | `TURSO_AUTH_TOKEN` | your token |
   | `JWT_SECRET` | a long random string (`openssl rand -hex 32`) |
4. Deploy. `vercel.json` builds the SPA to `dist/`, serves it statically, and routes `/api/*` to the serverless function in `api/index.js`. The schema is created and seeded automatically on the first request.

To run the same setup locally against Turso instead of a file, put those three vars in `.env` and start with `node --env-file=.env server/index.js`.

### Render / Docker (long-lived server)

The `Dockerfile` and `render.yaml` still work for a traditional always-on deploy with a persistent disk:
```bash
docker build -t scholar-sms .
docker run -p 3000:3000 -e JWT_SECRET="$(openssl rand -hex 32)" -v scholar-data:/data scholar-sms
```

### Environment variables
| Variable | Purpose | Default |
|----------|---------|---------|
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | Serverless libSQL database (Vercel/prod) | local SQLite file |
| `JWT_SECRET` | Signs auth tokens — **set in production** | insecure dev value (warns at boot) |
| `PORT` | Port for the local server | `3000` |
| `DB_PATH` | Local SQLite file path when not using Turso | `server/scholar.db` |


## Notes

- Data persists to a real SQLite file at `server/scholar.db` (WAL mode, created and seeded on first run, gitignored). Delete it to reset to fresh seed data. Survives restarts.
- To use your own JWT secret in production, set `JWT_SECRET` in the environment before `npm start`.
- The currency symbol is the Ghana cedi (₵); change it in `src/pages/Dashboard.tsx` and `Fees.tsx` if needed.
