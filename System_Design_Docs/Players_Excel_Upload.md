# Players Excel — New Auction

## Purpose
Auctioneers can add players to the tournament list on the New Auction **Players** step via `.xlsx`, and optionally import the legacy **Master** sheet into connections.

## Location
- UI: `src/components/Auctions/NewAuction.js` (Players step)
- Auction list parser: `src/utils/parsePlayersExcel.js`
- Connections upload: `src/utils/uploadConnectionsExcel.js` → `POST {REACT_APP_API_BASE_URL}/excel_upload` (see `apiConfig.js`)

## Tournament players spreadsheet
| Column | Required | Headers |
| :--- | :--- | :--- |
| Email | Yes | Email, Player Email |
| Full Name | No | Full Name, Name, Player Name |

Rows resolve against auctioneer **connections** (then `searchUsers` by email). Matches append to `playerBucket` (same shape as manual **Add**).

## Legacy Master upload
Uses backend `excel_upload` with `auctioneer_userId` and `bucketName` from the wizard **Buckets** field (defaults to `PoolA`). After upload, `getMe` is refetched.

## Feedback
Toast success / warning / error consistent with Teams Excel upload.