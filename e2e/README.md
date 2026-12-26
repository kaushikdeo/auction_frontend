# E2E / audit

```bash
npm run test:audit
```

Requires local app at `http://localhost:3000` and GraphQL at `http://localhost:4000/graphql`.

Optional env (defaults exist for local audit):
- `AUDIT_AUCTIONEER_EMAIL`
- `AUDIT_AUCTIONEER_PASSWORD`
- `AUDIT_CAPTAIN_EMAIL` / `AUDIT_CAPTAIN_PASSWORD` (default captain: `dhanaraj@gmail.com`)
- `AUDIT_VIEWER_EMAIL` / `AUDIT_VIEWER_PASSWORD`

Output: `System_Design_Docs/App_Audit_Playwright.md`, screenshots under `e2e/artifacts/screenshots/`.