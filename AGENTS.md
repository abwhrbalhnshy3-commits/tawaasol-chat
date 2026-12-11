# Tawaasol Chat — Base44 Dev Environment

## What this is
A realtime chat app with two runnable parts:
- **`web/`** — React + Vite web client (the preview on host port 3000). Pages: dashboard, chat, contacts, requests, shared media, message history, profile, settings.
- **`server.js`** — Express + Socket.io + MongoDB API (host port 3001, internal 3000).

`mobile/` and `android/` are Kotlin Android clients (not run here); `backend/` is an unused Ktor stub with no Gradle build.

## Running
```
docker compose -f docker-compose.base44.yml up -d
```
- `web`: `node:22`, runs `npm ci` then `vite` on 3000; proxies `/api`, `/auth`, `/messages`, `/uploads`, `/socket.io` to `http://app:3000`, so the browser only ever talks to one origin.
- `app`: `node:22`, repo bind-mounted, `npm ci` then `nodemon --legacy-watch server.js` (live reload; `--legacy-watch` is required for bind mounts).
- `mongo`: `mongo:7` with auth; `app` waits for it to be healthy.
- Dependency changes: both services run `npm ci` on start, so commit `package-lock.json` and `web/package-lock.json`.

## Web client notes
- Sign-in posts a **user ID** to `/auth/login` (the API auto-creates unknown IDs). Tokens live in `localStorage` (`tawaasol.access` / `tawaasol.refresh`) and the API client refreshes them on 401.
- `demo` is a seeded sample account with conversations, contacts, requests and shared files.
- `web/src/lib/api.js` is the only place that talks HTTP; pages use it plus `lib/format.js` helpers.
- Styling is one hand-written stylesheet (`web/src/styles.css`); no Tailwind/build step beyond Vite.
- Vite only allows the preview host when `BASE44_PREVIEW_MODE=1`: it derives `allowedHosts` from `BASE44_SANDBOX_HOST_DOMAIN` and switches HMR to `wss` on port 443. With the flag unset it behaves as a normal local dev server.

## API
Existing: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/messages`, `/register-token`, `/health`, Socket.io events.
New (all under `/api`, bearer token required): `me`, `settings`, `contacts`, `directory`, `conversations`, `conversations/:userId/messages`, `connection-requests`, `media`, `upload`, `search`. Route files live in `routes/`, models in `models/`.

`POST /api/conversations/:userId/messages` honours the receiver's message privacy (`everyone` / `contacts` / `nobody`) and returns 403 when blocked.

## Demo data
```
docker compose exec app node scripts/seed.js
```
Idempotent: it exits without changes once demo messages exist. Uploads are written to `uploads/` (gitignored) and served at `/uploads/<file>` (public URL — anyone with the link can open them).

## Why `main` failed to start
`main` (head `0f5ab0c`) had no `package.json`, lockfile or compose file, so `npm start` failed with `ENOENT ... package.json`. The manifest and compose were authored on branch `base44/setup-111fd3af` (commit `2c53d68`) and are now carried here.

## Secrets
None required. JWT secrets and Mongo URI have dev defaults in `.env.base44-defaults`; `/run/base44/app.env` is loaded after it so dashboard secrets win. Firebase FCM degrades gracefully without a service account key.

## Notes / quirks
- `.env.example` had been overwritten with a full `server.js` variant (commits `2ed6b43`, `44d7ae4`); it is restored to an env sample. That hardened version (bcrypt auth, helmet, rate limiting) is still in git history and would need `bcryptjs`, `helmet`, `express-rate-limit` added to `package.json`.
- `mongoose` `useNewUrlParser`/`useUnifiedTopology` are deprecated no-ops (harmless warnings).
- Uploaded files cap at 15 MB (multer).

## Verifying
```
curl -s localhost:3001/health
curl -s -X POST localhost:3000/auth/login -H 'content-type: application/json' -d '{"userId":"demo"}'
```
Signing in creates the user, so delete the `users`/`refreshtokens`/`devicetokens`/`contacts`/`messages` docs you create when smoke-testing.
