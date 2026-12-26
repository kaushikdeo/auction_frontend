# Deploy checklist (auction app)

## Local gate

```bash
# terminal 1 — auction_backend
npm run compile && npm start

# terminal 2 — auction_frontend
npm start

# terminal 3
cd auction_frontend && npm run verify:local && npm run test:audit
```

## Render (`auction_backend`)

1. Wake or recreate the web service; root `render.yaml` defines build/start.
2. Build must install devDependencies: `npm install --include=dev && npm run compile`. Production `npm install` skips `typescript` and `@types/*`.
3. Start: `node ./dist/server.js`.
4. Dashboard env (required by `src/config/index.ts`): `SERVER_PORT` (4000), `JWT_SECRET`, `REDIS_*`, plus `MONGODB_URI` or `MONGO_HOST` / `MONGO_USERNAME` / `MONGO_PASSWORD`.
5. Confirm `GET https://<host>/health` → `{"health":"OK"}`.
6. Confirm `POST https://<host>/graphql` with `{ __typename }`.

See `auction_backend/System_Design_Docs/Render_TypeScript_Build.md`.

## Netlify (`auction_frontend`)

1. Build: `npm run build` (see `netlify.toml`).
2. API URLs: committed `.env.production` or Netlify env vars (`REACT_APP_GRAPHQL_HTTP_URL`, `REACT_APP_GRAPHQL_WS_URL`, `REACT_APP_API_BASE_URL`).
3. Redeploy after URL changes (CRA bakes env at build time).
4. Custom domain `fantasyhammer.com`: GoDaddy DNS must point at Netlify. See [Custom_Domain_Fantasyhammer.md](./Custom_Domain_Fantasyhammer.md).

## GitHub Actions (audit)

Repository **variables**: `AUDIT_BASE_URL`, `AUDIT_GRAPHQL_URL`  
**secrets**: `AUDIT_AUCTIONEER_EMAIL`, `AUDIT_AUCTIONEER_PASSWORD`, (+ captain/viewer optional)

Run **App audit (Playwright)** manually after deploy.

## Secrets in git

Never commit `auction_backend/.env` or variants. Use `.env.example` only in repo.

If `JWT_SECRET` or DB passwords were pushed historically, rotate in Render/Mongo/Redis and issue new tokens.