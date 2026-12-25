# Auction workspace scope

| Path | Role |
| --- | --- |
| `auction_frontend` | React app, Playwright audit, System_Design_Docs |
| `auction_backend` | GraphQL API, Redis live auction state, `excel_upload` |
| `Fantasy_league` | Separate Fantasy League deploy artifacts; not wired into `npm run test:audit` |

Cross-repo local dev: backend `:4000`, frontend `:3000`. Restart backend after schema changes (`removeConnection`, viewer auction fields).