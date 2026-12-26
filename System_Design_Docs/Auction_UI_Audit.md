# Auction App — UI audit (Playwright)

Last updated: 2026-12-26 (P0–P3 remediation)

## Re-run
```bash
cd auction_frontend && npm run test:auction-ui-audit
```

## Remediation summary

| Priority | Item | Status |
| --- | --- | --- |
| P0 | Live floor mobile layout (hide sidebar/nav, stack widgets) | Fixed `singleAuction.scss` |
| P0 | Connections horizontal scroll | Fixed `playerConnections.scss` |
| P1 | Sport card images | `getSportThumbnail()` + fallback letter |
| P1 | Profile Age / Ant inputs on dark | `stubInfoPage.scss` |
| P1 | Configure modal Save button | Gold `.btn-save` |
| P1 | New auction steps mobile | Vertical `Steps` under 768px |
| P1 | Ant table empty state on dark | `newAuction.scss` |
| P1 | **Sidebar logo white box** | Renamed to `.sidebar-brand`; scoped `.afl-root .logo` in `fantasy-afl.scss` |
| P2 | FL vs configure buttons | `promote-fantasy-button` / `configure-auction-button` |
| P2 | Mobile nav drawer | `dashboardMobileNav.scss` + layouts |
| P2 | `/` landing | `Home.scss` sign-in landing |
| P2 | `/change-password` from profile | Link + no forced redirect |
| P2 | Captain mobile dashboard | Player dashboard nav drawer |
| P2 | Captain tab labels / tap targets | `TableTabs.js`, `auctionMuiTables.scss` |
| P2 | Viewer empty state | Dark `.card` in `viewerSingleAuction.scss` |
| P2 | Auth mobile padding | `Auth.scss` |
| P3 | Viewer E2E | Still needs viewer credentials in DB |
| P3 | Wizard steps 3–4 screenshots | Re-run audit after deploy |

## Why the logo bug was not caught

1. **Order of navigation:** Playwright audit hit auctioneer `AuctioneerLayout` first (text logo `sidebar-logo`). The broken **`.logo`** class lives on **live-floor / captain `Sidebar`** (`span.sidebar-brand`, formerly `logo`).
2. **Fantasy CSS load timing:** `fantasy-afl.scss` ships with `PromoteFantasyModal`. Global rules `.logo{… white box …}` apply only **after** that chunk loads. Audits that never open promote (or run before lazy CSS) miss the leak.
3. **Heuristics gap:** Automated checks flagged broken `<img>` and overflow, not **computed style collisions** between fantasy globals and auction class names.
4. **Fix in audit:** `auction-app-ui-audit.spec.js` now flags `.sidebar-brand` when height/background match fantasy logo styling.

Fantasy league UI remains under `.afl-root`; auction tables under `.auction-mui-table` / `.auction-captain-tables`.

Fantasy `.right` is scoped to `.afl-root .right`. Unscoped `.right { align-items: center }` collapsed the live-floor pool panels after dashboard navigation. See [Auction_Pool_Panel_Layout.md](./Auction_Pool_Panel_Layout.md).

Captain E2E default: `dhanaraj@gmail.com`.

Evidence: `e2e/artifacts/screenshots/auction-audit/`