# Environment configuration

## Frontend (`auction_frontend`)

| File | When loaded |
|------|-------------|
| `.env` | `npm start` (development) |
| `.env.production` | `npm run build` |
| `.env.example` | Template only |

| Variable | Purpose |
|----------|---------|
| `REACT_APP_GRAPHQL_HTTP_URL` | Apollo HTTP (`src/utils/apiConfig.js`) |
| `REACT_APP_GRAPHQL_WS_URL` | Subscriptions WebSocket (optional; derived from HTTP if unset) |
| `REACT_APP_API_BASE_URL` | `POST /excel_upload` and other REST (`uploadConnectionsExcel.js`) |

Local defaults target `http://localhost:4000`. Production build points at `https://auctions-backend.onrender.com` (see `.env.production`). Override in Netlify/host env if the API URL changes.

Restart `npm start` after editing `.env`.

## Backend (`auction_backend`)

Copy `.env.example` → `.env` (gitignored). Required keys are validated in `src/config/index.ts`:

`SERVER_PORT`, `JWT_SECRET`, `REDIS_*`. Mongo uses `MONGODB_URI`, or `MONGO_HOST` / `MONGO_USERNAME` / `MONGO_PASSWORD` when the full URI is unset.

HTTP listen port uses `config.SERVER_PORT` in `src/server.ts`.

Mongo URI: `src/config/mongoUri.ts` (`getMongoUri`). See `auction_backend/System_Design_Docs/Mongo_Connection.md`.

## Playwright audit

| Variable | Purpose |
|----------|---------|
| `PLAYWRIGHT_BASE_URL` | Frontend under test |
| `AUDIT_GRAPHQL_URL` | Direct GraphQL in audit spec (defaults to local / `REACT_APP_*`) |
| `AUDIT_API_BASE_URL` | Optional REST base for future audit steps |
| `AUDIT_*_EMAIL` / `PASSWORD` | Test accounts |

CI: set repo variables `AUDIT_BASE_URL`, `AUDIT_GRAPHQL_URL` (and optional `AUDIT_API_BASE_URL`). See [CI_App_Audit.md](./CI_App_Audit.md).