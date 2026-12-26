# Per-team initial wallet balance

## Purpose

Auctioneers set one **Initial Wallet Balance** on the New Auction basic step as the default starting purse for every team. On the Teams step they can optionally set a different starting purse per team. Blank override uses the auction default.

## Rules

| Input | Behavior |
|-------|----------|
| Auction initial wallet (`bucketWalletBalance`) | Required on step 0; default for every team |
| Per-team initial (wizard / Excel / `TeamsInput.initialWalletBalance`) | Optional override only; blank means use auction default |
| **Resolved wallet balance** (at create) | `perTeamInitial` when set and **> 0**, else `bucketWalletBalance` |
| Override when provided | Must be numeric and **> 0** (rejected at create if `<= 0` or invalid) |
| Legacy auctions | No `auctionTeams[].initialWalletBalance` → floor resolves to `bucketWalletBalance` |

## Persistence

On `addNewAuction`, the backend computes `resolvedWalletBalance` per team and stores it on `auctionDetails.auctionTeams[].initialWalletBalance`. The mutation input carries an override only when the auctioneer set one; the API field on read is always the **resolved** starting purse.

## Floor formula

```text
resolvedWalletBalance = resolveTeamWalletBalance(auctionTeam, auction)
purseLeft = resolvedWalletBalance - sum(teamPlayers[].soldFor)
```

Shared helpers in `src/utils/auctionRulesPreview.js`:

- `resolveTeamWalletBalanceAtCreate(perTeamInitial, auctionInitial)` — wizard preview and create rule
- `resolveTeamWalletBalance(auctionTeam, auction)` — live floor (reads persisted resolved value, legacy fallback)
- `teamWalletSummary({ resolvedWalletBalance, ... })`

Unit tests: `src/utils/auctionRulesPreview.wallet.test.js`.

## UI surfaces

- **Create:** Teams table column **Initial Wallet**; optional Excel column **Initial Wallet Balance**
- **Summary:** Per-team starting purse in roster table and floor-rules list
- **Auctioneer floor:** `TeamsTable`, `SingleAuction` team affordance
- **Captain floor:** `CurrentBidDetails`, `AllTeamsTable`

## E2E

- Spec: `e2e/per-team-wallet.spec.js`
- Run: `npm run test:per-team-wallet`
- Creates two teams with 800000 / 1200000 overrides (default 1000000), asserts GraphQL stored values, auctioneer **Balance Amount** (`8 L` / `12 L`), and captain purse UI when captain login succeeds

## Related

- [`Auction_Creation_Workflow.md`](./Auction_Creation_Workflow.md)
- [`Auction_Rules_and_Preview.md`](./Auction_Rules_and_Preview.md)
- [`Teams_Excel_Upload.md`](./Teams_Excel_Upload.md)