# App Audit — Playwright

Run: 2026-12-25T11:32:42.552Z → 2026-12-25T11:34:18.269Z

## Re-run
```bash
cd auction_frontend && npm run test:audit
```

## Summary
- Pages visited: 12
- Bugs recorded: 0
- UI issues: 0
- Improvement notes: 0

Screenshots: `auction_frontend/e2e/artifacts/screenshots/`
Raw JSON: `auction_frontend/e2e/artifacts/audit-raw.json`

## Live auction exercise
- Auction ID: `41dc9312-f96d-497a-8225-b7662e62b680`
- Auction name: Playwright Audit 1798198384227
- selectPlayer: ok
- increaseBid: ok
- sellPlayer: ok
- unsoldPlayer: ok
- exportExcel: clicked

## Bugs
- None newly filed during this run.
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
| /newAuction | auctioneer | 1440x900 | http://localhost:3000/newAuction | ok |
| /additionalPlayerInfo | auctioneer | 1440x900 | http://localhost:3000/additionalPlayerInfo | ok |
| /additionalAuctioneerInfo | auctioneer | 1440x900 | http://localhost:3000/additionalAuctioneerInfo | ok |
| /connections | auctioneer | 390x844 | http://localhost:3000/connections | ok |
| /playerDashboard | bidder | 1440x900 | http://localhost:3000/playerDashboard | ok |
| /viewerAuctionList | viewer | 1440x900 | http://localhost:3000/viewerAuctionList | ok |
| /viewerAuction/41dc9312-f96d-497a-8225-b7662e62b680 | viewer | 390x844 | http://localhost:3000/viewerAuction/41dc9312-f96d-497a-8225-b7662e62b680 | ok |
