# Scholar — Vercel deployment checklist

A top-to-bottom guide to putting the frontend **and** backend on Vercel, with a Turso (serverless SQLite) database. Tick each box as you go.

---

## 0. Before you start

- [ ] You have a [GitHub](https://github.com) account
- [ ] You have a [Vercel](https://vercel.com) account (free Hobby tier is fine)
- [ ] You have a [Turso](https://turso.tech) account (free tier is fine)
- [ ] Node 20+ installed locally (only needed if you want to test before deploying)

Why Turso: Vercel's backend runs as serverless functions with no persistent disk, so a local SQLite file would reset between requests. Turso is network SQLite that persists. In local dev the app automatically falls back to a file, so you don't need Turso just to run it.

---

## 1. Create the database (Turso)

Install the CLI and sign in:

```bash
# macOS / Linux
curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup        # or: turso auth login
```

Create the database and capture two values:

```bash
turso db create scholar

turso db show scholar --url        # -> copy as TURSO_DATABASE_URL  (libsql://...)
turso db tokens create scholar     # -> copy as TURSO_AUTH_TOKEN
```

- [ ] Saved `TURSO_DATABASE_URL` (looks like `libsql://scholar-you.turso.io`)
- [ ] Saved `TURSO_AUTH_TOKEN` (a long string)

You do **not** need to create any tables — the app builds the schema and seeds demo data on first request.

---

## 2. Push the project to GitHub

From the project folder:

```bash
git init
git add .
git commit -m "Scholar SMS"
git branch -M main
git remote add origin https://github.com/<you>/scholar-sms.git
git push -u origin main
```

- [ ] Repo is on GitHub
- [ ] `.gitignore` is keeping `node_modules`, `dist`, `.env`, and `server/scholar.db*` out of the commit (already configured)

---

## 3. Import into Vercel

- [ ] Vercel dashboard → **Add New… → Project** → import your GitHub repo
- [ ] Framework Preset: **Other** (the included `vercel.json` already sets build command `npm run build` and output `dist`)
- [ ] Leave build/output settings as detected — don't override them

---

## 4. Add environment variables

In the Vercel project: **Settings → Environment Variables**. Add all three to the **Production** (and Preview, if you want) environment:

| Key | Value |
|-----|-------|
| `TURSO_DATABASE_URL` | the `libsql://…` URL from step 1 |
| `TURSO_AUTH_TOKEN` | the token from step 1 |
| `JWT_SECRET` | a long random string — generate with `openssl rand -hex 32` |

- [ ] `TURSO_DATABASE_URL` added
- [ ] `TURSO_AUTH_TOKEN` added
- [ ] `JWT_SECRET` added (do **not** reuse the dev default)

---

## 5. Deploy

- [ ] Click **Deploy** (or push a commit — Vercel auto-builds)
- [ ] Build finishes green

What Vercel does, per `vercel.json`:
- builds the SPA to `dist/` and serves it as static files
- turns `api/index.js` into a serverless function
- routes `/api/*` to that function; everything else falls back to `index.html` for client-side routing

---

## 6. Verify it works

Replace `<your-app>` with your Vercel URL.

- [ ] Health check returns `{"status":"ok"}`:
  ```bash
  curl https://<your-app>.vercel.app/api/health
  ```
- [ ] The site loads in a browser
- [ ] You can log in with a demo account:
  - `admin@scholar.edu` / `admin123`
  - `teacher@scholar.edu` / `teacher123`
  - `student@scholar.edu` / `student123`
  - `parent@scholar.edu` / `parent123`
- [ ] Open it on your phone — the sidebar becomes a hamburger drawer and tables become cards

---

## 7. Lock it down (before sharing)

- [ ] Confirm `JWT_SECRET` is set in Vercel (the server logs a warning at boot if it isn't)
- [ ] Change or remove the demo passwords — they're public in this README. Sign in as admin, then update the seeded accounts (or wipe the tables in Turso and create your own).
- [ ] Optional: restrict open registration if you don't want anyone creating accounts (the `/api/auth/register` route).

---

## Troubleshooting

**Build fails immediately**
Usually a missing env var. Open the Vercel deployment's **Build Logs** / **Function Logs** — the error names the variable.

**App loads but every API call 500s**
`TURSO_DATABASE_URL` or `TURSO_AUTH_TOKEN` is wrong or missing. Re-copy them (the URL must start with `libsql://`) and redeploy.

**Login works locally but not on Vercel**
You're likely missing `JWT_SECRET` in the Vercel environment, or it differs between Preview and Production. Set it in both.

**Data "disappears"**
If the Turso vars aren't set, the function falls back to an ephemeral file that resets on cold starts. Set the Turso vars to persist.

**Function timeout**
The first request runs schema creation + seeding. It's quick, but `vercel.json` allows up to 15s (`functions.api/index.js.maxDuration`) — raise it if your plan permits and you ever need more.

---

## Run locally against Turso (optional)

To mirror production on your machine, put the three variables in a `.env` file (see `.env.example`) and start:

```bash
npm install
node --env-file=.env server/index.js
```

Without those variables, `npm run dev` just uses a local SQLite file at `server/scholar.db` — no account needed.

---

## Alternative: always-on server (Render / Docker)

If you'd rather run a traditional long-lived server with a persistent disk instead of serverless, the included `Dockerfile` and `render.yaml` still work and need no Turso:

```bash
docker build -t scholar-sms .
docker run -p 3000:3000 -e JWT_SECRET="$(openssl rand -hex 32)" -v scholar-data:/data scholar-sms
```
