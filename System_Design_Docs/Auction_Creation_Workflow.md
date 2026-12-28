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

**Create Auction:** single validation pass before `addNewAuction` — required basics (including minimum bid and bid step &gt; 0), end after start, optional `walletBalDifference` (when set must be &lt; `bucketWalletBalance`), optional per-team initial wallet on Teams step (when set must be &gt; 0), ≥1 team, ≥1 player in pool (matches server expectations). Toast first error and do not call the mutation if invalid.

**Schedule fields:** Step 0 `DatePicker` values are controlled dayjs objects in wizard state. Leaving Basic details and returning keeps the selected start/end. Create sends RFC 3339 ISO strings (`toAuctionDateTimeIso`) because GraphQL `DateTimeType` rejects Ant Design `YYYY-MM-DD HH:mm:ss` strings.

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
- Teams Excel: `teams-template.xlsx` via `parseTeamsExcel.js`. Optional **Initial Wallet Balance** column; blank uses auction default from step 0.
- Teams table: optional **Initial Wallet** per row (same override semantics). See [`Per_Team_Initial_Wallet.md`](./Per_Team_Initial_Wallet.md).

## After create

Navigates to `/auctioneerDashboard`. Configure viewers and open floor from the dashboard card.

## Related docs

- [`Players_Excel_Upload.md`](./Players_Excel_Upload.md)
- [`Auction_Soft_Delete.md`](./Auction_Soft_Delete.md)
- [`Per_Team_Initial_Wallet.md`](./Per_Team_Initial_Wallet.md)