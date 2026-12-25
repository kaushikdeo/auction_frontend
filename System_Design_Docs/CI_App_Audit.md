# CI — App audit

Workflow: [`.github/workflows/app-audit.yml`](../.github/workflows/app-audit.yml)

Runs `npm run test:audit` against a **running** frontend + GraphQL API (not started in CI by default).

## GitHub configuration

Repository **Variables**:
- `AUDIT_BASE_URL` — e.g. `https://auctionsapp.netlify.app` (workflow is skipped if empty)
- `AUDIT_GRAPHQL_URL` — e.g. `https://auctions-backend.onrender.com/graphql` (audit meta query; optional if same origin as built app)
- `AUDIT_API_BASE_URL` — optional REST root for upload checks

Repository **Secrets**:
- `AUDIT_AUCTIONEER_EMAIL` / `AUDIT_AUCTIONEER_PASSWORD`
- `AUDIT_CAPTAIN_EMAIL` / `AUDIT_CAPTAIN_PASSWORD` (optional; defaults in spec)
- `AUDIT_VIEWER_EMAIL` / `AUDIT_VIEWER_PASSWORD` (optional)

Target environment must expose the same routes as local (`/login`, `/newAuction`, live auction, etc.) and a compatible backend.

## Local

```bash
cd auction_frontend && npm run test:audit
```

See [App_Audit_Playwright.md](./App_Audit_Playwright.md).

## API base URL (frontend build)

- `REACT_APP_GRAPHQL_HTTP_URL` — GraphQL HTTP endpoint
- `REACT_APP_GRAPHQL_WS_URL` — subscriptions WebSocket
- `REACT_APP_API_BASE_URL` — REST root for `/excel_upload` (defaults from GraphQL URL)

## Related repos

- `auction_backend` — GraphQL + `excel_upload` (separate git root)
- `Fantasy_league` — legacy/deploy bundle; not part of this audit harness