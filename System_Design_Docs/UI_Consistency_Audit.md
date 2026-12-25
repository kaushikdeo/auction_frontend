# UI & alignment consistency audit

Run: `npm run test:ui-consistency` (plus `test:navigation`, `test:audit`).

## Shell matrix (by route)

| Route | Shell | Sidebar width | Notes |
|-------|--------|---------------|--------|
| `/login`, `/register` | `.auth-container` centered card | — | Aligned |
| `/role`, `/dashboard` | `.userRoleContainer` | — | Role gate; redirects via `/` |
| `/auctioneerDashboard` | `AuctioneerLayout` | 280px fixed | Reference auctioneer chrome |
| `/connections` | `AuctioneerLayout` | 280px | Aligned |
| `/newAuction` | `AuctioneerLayout` | 280px | Wizard card inside `dashboard-content` |
| `/additionalAuctioneerInfo` | `AuctioneerLayout` | 280px | Embedded profile form |
| `/playerDashboard` | `.player-dashboard-container` + `PlayerSidebar` | 250px MUI sidebar | **Different** nav component & width vs auctioneer/viewer |
| `/additionalPlayerInfo` | `.stub-info-page` centered | — | **No** player sidebar (onboarding only) |
| `/viewerAuctionList` | `ViewerLayout` | 280px | Aligned with viewer chrome |
| `/viewerAuction/:id` | `ViewerLayout` | 280px | Live view inside shell (fixed v2025-12) |
| `/auction/:id` | `.home` + legacy `pages/Sidebar/Sidebar` | 250px + `NavBar` | **Legacy** auctioneer floor; not `AuctioneerLayout` |
| `/playerauction/:id` | MUI `Sidebar` + `NavBar` | 250px | **Legacy** captain floor |

## Design tokens (intentional drift)

| Area | Background | Accent |
|------|------------|--------|
| Auctioneer / viewer dashboard | `#0f0f0f` | White/gray nav |
| Player dashboard / legacy sidebar | `#18181b` zinc | Amber `#f59e0b` / `#d97706` |
| New auction wizard card | `#18181b` inner card | Amber primary in form |
| Auth / role gate | Dark + gold brand | Aligned branding text |

Consolidating to one token file is **not** done; floors reuse older layout for density.

## Alignment issues fixed (this pass)

- Viewer list: extracted `ViewerLayout`; sidebar uses `<button>` nav (no `href="#"`).
- Viewer live: same shell as list; removed duplicate full-viewport chrome.
- Player sidebar: “My Teams” now routes to `/playerDashboard` (was `/#`).

## Remaining inconsistencies (backlog)

1. **Three sidebar implementations** — `AuctioneerLayout`, `ViewerLayout`, `pages/Sidebar/sidebar.scss` (player + live floors). Unify or document floors as intentional.
2. **Sidebar width** — 280px (auctioneer/viewer) vs 250px (player/legacy).
3. **Live auctioneer floor** — `/auction/:id` not wrapped in `AuctioneerLayout` (full operational UI).
4. **Captain onboarding** — `/additionalPlayerInfo` standalone card; optional `PlayerLayout` wrap.
5. **Mobile** — Fixed sidebars on &lt;390px; no drawer; horizontal squeeze risk.
6. **Past auctions tabs** — Placeholder on auctioneer + viewer dashboards.
7. **Folder typo** — `Dashbaord/` vs Dashboard (rename is cosmetic).
8. **`useAuthContext` console.log** — Noise in dev console.

## Automated checks

`e2e/ui-consistency.spec.js` asserts:

- Auth, auctioneer hub, player dashboard, viewer list shells
- No horizontal overflow on visited pages (±2px)
- Role page layout class

Extend with `/viewerAuction/:id` and `/auction/:id` once stable auction IDs are available in CI.