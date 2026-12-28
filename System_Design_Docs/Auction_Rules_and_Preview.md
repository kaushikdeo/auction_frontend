# Auction rules (floor) and creation preview tab

## Purpose

Fourth wizard step **Summary & rules** (after Basic → Teams → Pool): read-only view of what will be created and how the **live auction floor** will treat wallet, squad size, and bidding — using the **same formulas** as the player floor UI where possible.

No step validation gates; **Create Auction** remains on this step (with create-time validation only).

## Fields stored on `Auction`

| Field | Set in wizard | Used on floor today |
|-------|----------------|---------------------|
| `bucketWalletBalance` | Step 0 | Default per-team starting purse when no team override |
| `auctionTeams[].initialWalletBalance` | Teams step / create | Resolved starting purse per team (override or default) |
| `walletBalDifference` | Step 0 (optional, default 0) | Stored; **not referenced** in floor components (when set at create, must be &lt; `bucketWalletBalance`) |
| `minimumBid` | Step 0 | Opening / floor bid increment baseline |
| `stepPrice` | Step 0 | Raise/lower bid by this amount (`AuctionCalc.js`) |
| `maxPlayersPerTeam` | Step 0 (planned exposure) | Stored; floor **currently ignores** — see below |
| `players[]` | Step 2 pool | Pool size |
| `teams[]` | Step 1 | Team count |
| `showPlayerStats` | Step 0 | Viewer/player UI |

## Squad size logic (important)

Floor code today derives max roster slots per team as:

```text
maxPlayersCanBuy = floor(players.length / teams.length)
```

References: `ExpandableTable.js`, `CurrentBidDetails.js`, `SingleAuction.js`.

**Captain** is pre-inserted as `teamPlayers[0]` with `soldFor: 0`. `resolveMaxPlayersPerTeam` (and stored `maxPlayersPerTeam` when blank at create) is the max **non-captain** auction picks per team: `floor(biddablePlayers / teamCount)` where `biddablePlayers` = wizard pool minus team captains.

If wizard sets **`maxPlayersPerTeam`**, it is saved on the document but **not yet wired** into floor math. Preview tab should show:

- **Effective squad cap (floor today):** `floor(poolSize / teamCount)` total slots per team (including captain in `teamPlayers.length`).
- **Configured `maxPlayersPerTeam`:** when set, show alongside with a **warning** if it differs from fair-split formula.

**Follow-up (post-preview):** unify floor to `maxPlayersPerTeam ?? floor(players/teams)` in one shared helper used by preview + floor.

## Wallet / bidding restrictions (floor today)

Per team at bid time (simplified):

- **Spent** = sum of `soldFor` on `teamPlayers`.
- **Purse left** = `resolveTeamWalletBalance(team, auction) - spent` where resolved wallet = per-team initial at create if set, else auction `bucketWalletBalance`.
- **Min purse for open picks** = `picksRemaining × minimumBid` (e.g. 3 picks at 2 L → **6 L** required to complete at base). **Shortfall** when purse left is below that (Hurricanes: 4 L left vs 6 L needed → 2 L short from prior overspend).
- **Reserve for remaining slots:** keeps `minimumBid` worth of budget for each unfilled non-captain slot (see `allowedMaxBidForCurrentPlayer`, `maxAmountAllowedForBid` in `ExpandableTable.js`).
- **Can bid:** disabled when current ask exceeds affordable max or squad cap reached (`SingleAuction.js` `canBuy` / `isAllowedToBuyForThisBid`).
- **Max affordable bid:** `maxAffordableBidForTeam` in `auctionRulesPreview.js` — `balance − (picksRemaining − 1) × minimumBid`. Red team rows, auctioneer chips, and captain warning use `teamCannotAffordAsk` (includes next step). **Confirm sell** dropdown uses `canSellAtCurrentBid` (`forHammerSell: true` — current ask only, so e.g. 10 L hammer when max is exactly 10 L).
- **Shift to unsold:** `handleAddPlayerToUnallocatedBucket` clears Redis and publishes `SELECTED_PLAYER` with `user: null` (same as sell). Auctioneer listens for `playerMovedToUnallocatedFeed` so Current Player does not stick after refetch.
- **Bid steps:** current bid ± `stepPrice`, not below `minimumBid`.

Preview tab (per team, same inputs):

| Line | Value |
|------|--------|
| Teams | N |
| Pool players | M |
| Slots per team (floor formula) | `floor(M / N)` |
| Non-captain picks per team (typical) | `floor(M / N)` (captain not in `players[]`) |
| **Players to be bought** (UI) | `maxPlayersPerTeam − non‑captain already on squad` (no extra −1) |
| Starting purse | Per team: stored `initialWalletBalance` or auction `bucketWalletBalance` |
| Min bid / step | `minimumBid`, `stepPrice` |
| Example max opening bid (empty squad except captain) | same as `allowedMaxBidForCurrentPlayer` with `playersBought = 0` |

## Preview tab content (UX)

1. **Auction info** — name, venue, sport, schedule (`formatAuctionDateTime` on controlled picker values), stats toggle.
2. **Roster** — team count, pool size, captain list (note: captains pre-assigned at 0).
3. **Squad size** — auction pool size (wizard pool minus captains), cap source (configured max vs fair split), **auction buys per team**, per-team table (total squad slots incl. captain + auction buys).
4. **Rules & calculations** — purse, min bid, step, example max opening bid.
5. **Warnings** — empty auction pool; pool &lt; teams; uneven division; `maxPlayersPerTeam` mismatch; `walletBalDifference` stored but unused on floor (informational).
6. **Actions** — **Create Auction** (primary).

## Implementation notes

- Shared module: `src/utils/auctionRulesPreview.js` — export `computeAuctionPreview(state)` mirroring floor formulas; unit-testable.
- Wizard: add step 4 in `NewAuction.js` Steps; move Create button from step 2 to step 4 **or** keep quick-create on step 2 and duplicate on summary (plan: **Create only on Summary** to force review).
- E2E: extend create path to open Summary step and assert visible rule lines.

## Related

- [`Auction_Creation_Workflow.md`](./Auction_Creation_Workflow.md)
- Phase 2 review step in workflow plan (merged into this tab)