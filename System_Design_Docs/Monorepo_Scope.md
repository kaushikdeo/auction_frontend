# Auction workspace scope

| Path | Role |
| --- | --- |
| `auction_frontend` | React app, Playwright audit, System_Design_Docs |
| `auction_backend` | GraphQL API, Redis live auction state, `excel_upload` |
| `Fantasy_league` | Reference AFL v3 bundle (Worker/D1); production path is GraphQL integration in auction repos |

Cross-repo local dev: backend `:4000`, frontend `:3000`. Restart backend after schema changes (`removeConnection`, viewer auction fields).