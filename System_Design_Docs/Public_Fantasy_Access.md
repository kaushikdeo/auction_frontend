# Public fantasy access (signed-in users)

## Goal

Every **published** fantasy league is playable by any signed-in platform user. Auction role, auction membership, and `sourceAuctionId` do not gate join or play. Login stays required (no anonymous browse).

## Access rules

| Action | Requirement |
| --- | --- |
| List tournaments (`/fantasy`) | Signed in; published leagues for everyone; draft only for league admins |
| Open hub (`/fantasy/:slug`) | Signed in; same visibility as list |
| Join, ballots, follow, cheer | Signed in; same visibility as hub (`requireVisibleLeague`); not `archived` |
| Create league | Not via fantasy UI; auctioneer promotes finished auction |
| `/fantasy/new` | Redirect or info; auto-send to organiser desk only if `canOrganise` |
| Organiser (`/admin`) | Signed in + league admin + `sourceAuctionId` (`canOrganise`) |
| Promote from auction | Signed in + auction owner |

Promote-from-auction remains an optional roster path; it does not restrict who can play.

## Backend

- `canViewLeague` / `assertCanViewLeague` and `canOrganiseFantasyLeague` / `requirePromotedLeagueAdmin` in `auction_backend/src/services/fantasyService.ts`
- `createFantasyLeague` mutation disabled (promote-only creation)
- `FantasyLeagueSummary.canOrganise` and `FantasyLeagueState.canOrganise` exposed to the UI
- `fantasyLeagues`, `fantasyLeague`, `fantasyLeagueState` require `requireUser` and hide draft leagues from non-admins
- Tests: `tests/fantasyLeagueVisibility.test.mjs`

## Frontend

- Routes stay behind `PrivateRoutes` (`auth_token`)
- Deep links (e.g. `https://www.fantasyhammer.com/fantasy`): `PrivateRoutes` sends guests to `/login` with `state.from`; after login/register/password change, `authReturnPath` sends them back to `/fantasy` instead of `/` → `/role`
- Default home redirect for users without `currentRole`: `/fantasy` (`Home.js`)
- Fantasy copy uses “Fantasy Hammer account”, not auction-only wording
- Auctioneer / captain / viewer shells still link to `/fantasy`

## Persistent login

- JWT: 1 year (`userResolver` `expiresIn: "1y"`)
- `auth_token` and `auth_session` (user + `currentRole`) in `localStorage` via `src/utils/authStorage.js`
- `getMe` refreshes profile on load; token cleared only on auth failures or logout
- `Home` / `Login` show loading while hydrating when a token exists

## Verification

- Captain or viewer: open `/fantasy`, enter a league from another organiser, join
- Signed out: `/fantasy` → `/login`
- Non-admin: draft slug not in catalog / state returns not found
- New fan account on `/fantasy`: no Organiser tab; no Create league
- Auctioneer who promoted an auction: Organiser tab + `/fantasy/:slug/admin`
- Sign in, close browser, reopen: still signed in
- Logout: requires sign-in again

## Related docs

- [Fantasy_League_Integration.md](./Fantasy_League_Integration.md)
- [../../auction_backend/System_Design_Docs/Fantasy_League_Auction_Binding.md](../../auction_backend/System_Design_Docs/Fantasy_League_Auction_Binding.md)