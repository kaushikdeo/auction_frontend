# Players Excel — roster and auction pool

## Decision tree

```
Need full player accounts + stats from Master sheet?
  → Connections (/connections): Master upload or addConnections — NOT the wizard

Need only who is in this auction's pool?
  → New Auction step 2: players .xlsx (Email column) from existing connections

One-off user by email?
  → Connections: search + Add Connections (uses addConnections + bucket label)
```

## Purpose

- **Roster:** build auctioneer `connections` (season-long).
- **Tournament pool:** subset of roster for a single auction on the wizard **Players** step.

## Location

- Roster UI: `src/components/Auctions/PlayerConnections.js`
- Pool UI: `src/components/Auctions/NewAuction.js` (Players step)
- Auction list parser: `src/utils/parsePlayersExcel.js`
- Master upload: `src/utils/uploadConnectionsExcel.js` → `POST {REACT_APP_API_BASE_URL}/excel_upload` (see `apiConfig.js`)

## Tournament players spreadsheet
| Column | Required | Headers |
| :--- | :--- | :--- |
| Email | Yes | Email, Player Email |
| Full Name | No | Full Name, Name, Player Name |

Rows resolve against auctioneer **connections** (then `searchUsers` by email). Matches append to `playerBucket` (same shape as manual **Add**).

## Legacy Master upload

Uses backend `excel_upload` with `auctioneer_userId` and **target bucket** on Connections (defaults to `PoolA`). Wizard **Default connection bucket** only labels imports when you use Connections; Master upload is not on the wizard.

`uploads/` is gitignored. `server.ts` creates that directory on boot and again in the multer destination callback. Without it, Render returns Express HTML `Internal Server Error` (`ENOENT` opening `uploads/<file>`).

**Template:** Connections page → **Download template** → `connections-master-template.xlsx` (sheet `Master`, two header rows, sample row). Generator: `src/utils/downloadConnectionsMasterTemplate.js`.

| Col | Field | Notes |
|-----|--------|--------|
| A | Full Name | First + last name (space); maps to `firstName` / `lastName` |
| B | Email | Required |
| D | Gender | Required string |
| E | Age | Integer |
| F | Player Type | `Allrounder`, `Batter`, `Batsman`, `Bowler`, `None` |
| G–I | Batting hand, Bowling hand, Bowling style | See Joi schema / Field rules sheet |
| K–M | Batting innings, runs, strike rate | Optional numbers |
| O–Q | Overs, wickets, economy | Optional numbers |

`addConnections` GraphQL mutation writes `{ user, connectionBucket }` subdocuments (optional `connectionBucket` arg; default `PoolA`).

## Provisioned accounts (planned)

New rows on Master import get a **one-time temporary password** (shown in upload summary to the auctioneer). First login requires password change — see [`Provisioned_User_First_Login.md`](./Provisioned_User_First_Login.md). Replaces `{emailLocal}@123`.

## Feedback
Toast success / warning / error consistent with Teams Excel upload.