# Fantasy League integration

## Scope

Aryavarta Fantasy League v3 logic is ported into the auction monorepo:

- Backend: MongoDB collections + GraphQL in `auction_backend`
- Frontend: React routes under `/fantasy` in `auction_frontend`
- Shared JWT login; no Cloudflare Worker, D1, or invite codes

## Entity model

- `FantasyLeague`: schedule, status, `adminUserIds[]`, optional `sourceAuctionId`
- `FantasyTeam` / `FantasyPlayer`: league-scoped roster; optional auction source IDs
- Ballots, match desk, points, audit: see `src/models/fantasyPlay.ts`

## Creation paths

1. **Manual:** `/fantasy/new` → organiser imports `Team | p1, p2` → reveal opens Round 1
2. **Promote auction:** Auctioneer dashboard **FL** on a card → snapshot sold squads → same organiser desk

**Reset from auction:** One active league per `sourceAuctionId`. To recreate with new dates or a clean slate: auctioneer **FL** modal → **Delete existing league** or **Delete old league & create new**, or organiser **Danger zone · Delete league** then promote again from the dashboard.

**Promote roster rules:** Squad = auction players with `isbidded`, any numeric `soldFor` (including **0** for pre-seeded captains), or `Captain` role. Old promote logic skipped `soldFor: 0`; use **Re-sync missing players from auction** (organiser Step 1) on existing leagues.

`deleteFantasyLeague(slug)` / `deleteFantasyLeagueForAuction(auctionId)` hard-delete league row and all `leagueId`-scoped fantasy collections. Query `fantasyLeagueByAuction(auctionId)` for the auction owner.

Promoted roster is stored immediately and the league is set to **`status: open`** (same as reveal). Manual imports stay **`draft`** until **Reveal & open Round 1**. **Step 3** needs league `open`/`live`, Round 1 not accepting ballots (lock or IST cutoff), and **`kickoffDate` IST midnight reached** (`openFantasyMatch`). `updateFantasySchedule` stays allowed until the first fixture row exists (even after ballots / manual lock); recalculates `seasonClosesAt` from kickoff.

Fans may `joinFantasyLeague` while `status: draft` (membership only). Round 1 ballots require organiser **Reveal & open Round 1** (`status: open`) and `seasonOpensAt` ≤ now.

**Counts:** `fanCount` is memberships (registered fans). Round 1 “ballots” is `FantasySeasonPrediction` rows. The leaderboard lists only fans with a sealed Round 1 ballot, a match ballot, or scored points — joining alone does not add a standings row.

**Auth:** Fantasy routes use the shared platform JWT (`auth_token` on GraphQL). Catalog and hub queries require sign-in. Published leagues (`open` / `live` / `completed`) are visible to **any** signed-in user; `draft` leagues only to `adminUserIds`. Join and ballots do not require auction membership or a specific `currentRole`. **Organiser** tab and `/admin` require league admin. See `System_Design_Docs/Public_Fantasy_Access.md`.

**Session:** User profile and `currentRole` persist in `localStorage` (`auth_session`) with the token so sign-in survives browser restarts (`src/utils/authStorage.js`, `AuthContext.js`).

**Auctions exit:** `FantasyAppShell` header **Auctions** leaves the fantasy entity. Auctioneer → `/auctioneerDashboard`, captain → `/playerDashboard`, viewer → `/viewerAuctionList`. Other signed-in users → `/role` or `/fantasy` from home redirect.

**Entry:** After sign-in, users without an auction role land on `/fantasy` by default (`Home.js`). Auction roles still route to their dashboards. Fantasy remains reachable from all role shells.

**Apollo cache:** `fantasyApollo.js` — `typePolicies` replace (no deep merge) for `fantasyLeagueState`, `myFantasyEntry`, `fantasyLeagues`; `cache-and-network` on state/entry; **`network-only`** on `fantasyLeagues` in `useFantasyLeagueCatalog` so deleted/wrong slugs do not linger. Organiser tab only when `fantasyLeagueState.isAdmin` is true. `refetchFantasyLeagueData` after organiser mutations and promote/delete.

## Scoring

- Round 1 max **75**, match max **17**
- IST close: 23:59:59.999 on kickoff minus one day
- Module: `auction_backend/src/utils/fantasyScoring.ts`

## GraphQL entrypoints

Queries: `fantasyLeagues`, `fantasyLeagueState`, `myFantasyEntry`, `fantasyAudit`, `fantasyLeagueByAuction`

Mutations: `createFantasyLeague`, `promoteAuctionToFantasyLeague`, `deleteFantasyLeague`, `deleteFantasyLeagueForAuction`, `addFantasyAdmin`, roster/reveal/lock, ballots, match publish, season awards

## Frontend routes

| Route | Purpose |
| --- | --- |
| `/fantasy` | League list |
| `/fantasy/new` | Create league |
| `/fantasy/:slug` | Fan play (tabs) |
| `/fantasy/:slug/admin` | Organiser desk |

## UI (AFL v3 parity)

Matches `Fantasy_league/.../Aryavarta_Fantasy_League_v3_Interactive_Demo.html`:

- `FantasyAppShell.jsx` + `fantasy-afl.scss` (demo CSS tokens and components)
- Colors: `#071320` bg, `#d9fe69` lime accents, `#56e7c0` teal / poll bars, `#6fd8ff` cyan links
- Nav tabs: Overview, Round 1, My Dugout, Match centre, Squads, Leaderboard, Fan Pulse, Rules, Organiser
- Asset: `public/satranji-boys-official-logo.webp`
- Playwright UI pass: `e2e/fantasy-ui-audit.spec.js` — see `System_Design_Docs/Fantasy_UI_Audit.md`

Role `fantasy` on `/role` skips auction onboarding.

## Branch

`feature/public-fantasy-signed-in-users` (public fantasy access + persistent login).

## Tests

- Backend: `npm test` in `auction_backend` (scoring unit tests)
- E2E: `e2e/fantasy-league.spec.js` (navigation smoke)