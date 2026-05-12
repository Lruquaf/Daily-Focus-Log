# Daily Focus Log

TypeScript pnpm workspace. The repo currently contains three main runnable surfaces:

- `artifacts/gun-takip`: Expo mobile app
- `artifacts/api-server`: Express API server
- `artifacts/mockup-sandbox`: Vite-based component sandbox

## Recommended local toolchain

- Node.js `24.x`
- pnpm `10.3.0`

The code was originally developed on Replit with Node 24. Local development on macOS is now configured as well, but Node 24 is still the safest baseline for Expo and the workspace tooling.

## First-time setup

From the repo root:

```bash
cd /Users/yavuzselim/Desktop/Cursor/DailyFocusLog/Daily-Focus-Log
corepack enable
corepack use pnpm@10.3.0
pnpm install
```

If you use `nvm`, this repo includes `.nvmrc`:

```bash
nvm use
```

## Run locally

### Mobile app

The mobile app persists its data in `AsyncStorage`. It does not currently require the API server or PostgreSQL to run.

```bash
pnpm dev:mobile
pnpm dev:mobile:ios
pnpm dev:mobile:android
pnpm dev:mobile:web
```

If you want to see the real app in a browser, use `pnpm dev:mobile:web`.

### API server

```bash
pnpm dev:api
```

Defaults:

- Host: `127.0.0.1`
- Port: `3101`
- Health endpoint: `http://127.0.0.1:3101/api/healthz`

For LAN/device access:

```bash
HOST=0.0.0.0 PORT=3101 pnpm dev:api
```

### Mockup sandbox

This is not the main application. It is a small Vite server used to preview standalone mockup components from `artifacts/mockup-sandbox/src/components/mockups`.

If that folder is empty, the server intentionally shows the `Component Preview Server` placeholder page.

```bash
pnpm dev:mockup
```

Defaults:

- Port: `3000`
- Base path: `/`

## Database

Database access is only needed when you start using the Drizzle package or add real API persistence.

Example:

```bash
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/daily_focus_log
pnpm db:push
```

`lib/db/src/schema/index.ts` is currently just a placeholder, so there is no actual schema to push yet.

## Useful checks

```bash
pnpm typecheck
pnpm build
pnpm --filter @workspace/api-spec run codegen
```
