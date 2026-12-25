# Contributing to Grandstreet

Welcome! This is the single shared repository for **Grandstreet** (authoritative Node WebSocket backend + React/TypeScript UI).

## Local Setup

Requires **Node.js 18+** (22+ recommended).

```bash
git clone https://github.com/sanket-kankariya/Grandstreet.git
cd Grandstreet
npm install
```

### Run in Development (Hot Reload)

Open two terminals:

```bash
# Terminal 1: Authoritative Node WebSocket server (port 3001)
npm run server

# Terminal 2: Vite frontend (port 5173, proxies /ws and /api to :3001)
npm run dev
```

### Run in Production Mode (Single Server)

```bash
npm run build
npm start        # http://127.0.0.1:3001/
# Or share on your Wi-Fi / LAN:
npm run server:lan
```

## Project Layout

- `src/` — React 19 + TypeScript UI, Three.js 3D dice, sound effects, and WebSocket client (`src/net/`, `src/adapters/`)
- `shared/` — Shared board definitions (`board.js`), deterministic rules engine (`engine.js`), bots (`bots.js`), room manager (`rooms.js`), and payload validator (`validate.js`)
- `server/` — Dependency-free Node HTTP + RFC 6455 WebSocket server (`serve.mjs`, `ws.mjs`)
- `tests/` — Vitest unit tests (`tests/*.test.ts`) and backend tests (`tests/backend/`)

## Branch & PR Workflow

`master` is auto-deployed to Render. Please work on feature branches rather than pushing straight to `master`:

```bash
git checkout master
git pull origin master
git checkout -b feat/your-feature-name

# Make changes, then verify before pushing:
npm run build && npm test

git add .
git commit -m "Describe your change"
git push -u origin feat/your-feature-name
```

Open a **Pull Request** on GitHub against `master`. Once reviewed and merged, Render deploys automatically.

## Rules of Thumb

- **Server is authoritative:** clients only send action intents (`roll`, `buy`, `bid`, etc.)—never trust client-computed dice, cash, or ownership.
- **Grandstreet boards only:** keep board changes in both `shared/board.js` and `src/data/boards.ts` in sync.
- **Keep dependencies minimal:** `server/` and `shared/` stay pure zero-dependency ESM.
