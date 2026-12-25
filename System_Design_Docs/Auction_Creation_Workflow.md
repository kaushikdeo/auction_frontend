# Auction creation workflow

## Entry

- Route: `/newAuction` — three-step wizard inside `AuctioneerLayout`.
- Component: [`NewAuction.js`](../src/components/Auctions/NewAuction.js).

## Steps

| Step | Purpose |
|------|---------|
| 0 Basic | Name, venue, sport, wallet/min bid/step, default connection bucket, optional max players per team, dates, stats toggle |
| 1 Teams | Manual team + captain search, teams Excel |
| 2 Pool | Players Excel; filter [connection pool](../System_Design_Docs/Connections_Pool_and_Buckets.md) by bucket; add rows or **add all from bucket** into tournament list |
| 3 Summary & rules (planned) | Read-only [rules preview](./Auction_Rules_and_Preview.md); **Create Auction** on this step |

**Step navigation:** unrestricted (stepper, Next, and back — no validation gates).

**Local Mongo:** standalone `mongod` cannot use multi-document transactions; `addNewAuction` falls back to non-transactional writes (see `auction_backend/src/utils/mongoTransaction.ts`). Real errors are returned in GraphQL `errors`, not as `null` on `Mutation.addNewAuction`.

**Create Auction:** single validation pass before `addNewAuction` — required basics, end after start, optional `walletBalDifference` (when set must be &lt; `bucketWalletBalance`), ≥1 team, ≥1 player in pool (matches server expectations). Toast first error and do not call the mutation if invalid.

## Roster vs tournament pool

| Action | Where | File / API |
|--------|--------|------------|
| Season roster (Master sheet, search-by-email) | `/connections` | `PlayerConnections.js`, `POST /excel_upload`, `addConnections` |
| Tournament pool for one auction | Wizard step 2 | Email `.xlsx` via `parsePlayersExcel.js`, or pick from connections |

Do not import Master spreadsheets on the wizard Players step — use Connections first.

**Basic details:** `Default connection bucket` is a dropdown of bucket names from Connections (`connectionBuckets` + tags on connections).

**Teams step:** The selected default connection bucket is always enforced. Optional: **connection player pool** filter (ALL or named bucket). Captains are **not** added to the Step 3 bidding pool — on create, backend places each captain on their team at **soldFor 0**; frontend strips captain user IDs from `players` sent to `addNewAuction`.

## Teams

- Captains are stored on Team docs and pre-placed on the floor roster as sold at 0 (backend `addNewAuction`).
- Teams Excel: `teams-template.xlsx` via `parseTeamsExcel.js`.

## After create

Navigates to `/auctioneerDashboard`. Configure viewers and open floor from the dashboard card.

## Related docs

- [`Players_Excel_Upload.md`](./Players_Excel_Upload.md)
- [`Auction_Soft_Delete.md`](./Auction_Soft_Delete.md)