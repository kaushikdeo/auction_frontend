# App Audit — Playwright

Run: 2026-12-26T07:54:06.843Z → 2026-12-26T07:55:41.360Z

## Re-run
```bash
cd auction_frontend && npm run test:audit
```

## Summary
- Pages visited: 9
- Bugs recorded: 1
- UI issues: 0
- Improvement notes: 0

Screenshots: `auction_frontend/e2e/artifacts/screenshots/`
Raw JSON: `auction_frontend/e2e/artifacts/audit-raw.json`

## Bugs
### 1. Audit run failed (critical)
- Route: n/a
- page.waitForURL: Timeout 60000ms exceeded.
=========================== logs ===========================
waiting for navigation to "**/auctioneerDashboard" until "load"
============================================================

## UI defects
- None.
## UX / product improvements
### Auctioneer
### Bidder / captain
### Viewer
### Shared

## Page crawl log
| Route | Role | Viewport | URL | Issues |
| --- | --- | --- | --- | --- |
| /login | public | 1440x900 | http://localhost:3000/login | ok |
| /register | public | 1440x900 | http://localhost:3000/register | ok |
| /role | auctioneer | 1440x900 | http://localhost:3000/role | ok |
| /connections | auctioneer | 1440x900 | http://localhost:3000/connections | ok |
| /auctioneerDashboard | auctioneer | 1440x900 | http://localhost:3000/auctioneerDashboard | ok |
| /newAuction | auctioneer | 1440x900 | http://localhost:3000/newAuction | 1 console errors |
| /additionalPlayerInfo | auctioneer | 1440x900 | http://localhost:3000/additionalPlayerInfo | ok |
| /additionalAuctioneerInfo | auctioneer | 1440x900 | http://localhost:3000/additionalAuctioneerInfo | ok |
| /connections | auctioneer | 390x844 | http://localhost:3000/connections | ok |
