# Tawaasol Chat — Base44 Dev Environment

## What this is
A realtime chat **backend API** (Node.js + Express + Socket.io + MongoDB). The `mobile/` and `android/` dirs are Kotlin Android clients (not run here); `backend/` is an unused Ktor stub with no Gradle build. The runnable service is `server.js` at the repo root. There is **no web UI**, so the preview shows the API's JSON responses.

## Running
```
docker compose -f docker-compose.base44.yml up -d
```
- `app` service: `node:22` base image, repo bind-mounted at `/app`, runs `npm ci` then `nodemon --legacy-watch server.js` (live reload on edits; `--legacy-watch` is required because bind-mount inotify events don't arrive).
- `mongo` service: `mongo:7` with auth; app waits for it to be healthy.
- Entry point on host port **3000**: `GET /` returns service info, `GET /health` returns `{"status":"ok"}` (also used by the compose healthcheck), `GET /messages` and the `/auth/*` routes are JSON APIs.
- Dependencies install on container start via `npm ci` (node_modules in a named volume).

## Why `main` failed to start
`main` (head `0f5ab0c`) had **no `package.json`** and no compose file, so `npm start` failed with `ENOENT ... package.json` and `node server.js` with `Cannot find module 'express'`. The manifest, lockfile and compose file were authored on branch `base44/setup-111fd3af` (commit `2c53d68`) but never merged; this branch carries them.

## Secrets
None required to boot. Firebase FCM degrades gracefully when `serviceAccountKey.json` / `GOOGLE_APPLICATION_CREDENTIALS` are absent (logs a warning). JWT secrets and Mongo URI have dev defaults in `.env.base44-defaults`; `/run/base44/app.env` is loaded after it so dashboard secrets win. To enable push notifications, provide a Firebase service account key.

## Notes / quirks
- `.env.example` had been overwritten with a full `server.js` variant (commits `2ed6b43`, `44d7ae4`) instead of env vars; it is restored to an env sample. That hardened implementation (bcrypt password auth, helmet, rate limiting, env-driven CORS) is still in git history if it needs to be ported into `server.js` — note it needs `bcryptjs`, `helmet` and `express-rate-limit` added to `package.json`.
- `mongoose` `useNewUrlParser`/`useUnifiedTopology` are deprecated no-ops (harmless warnings).
- The `uuid` package pins v10 (npm deprecation warnings are cosmetic).

## Verifying
```
curl -s localhost:3000/health                      # {"status":"ok"}
curl -s -X POST localhost:3000/auth/login -H 'content-type: application/json' -d '{"userId":"smoke1"}'
curl -s "localhost:3000/messages?user1=a&user2=b" -H "Authorization: Bearer <accessToken>"
```
Login auto-creates the user, so delete the `users`/`refreshtokens`/`devicetokens` docs you create when smoke-testing.
