# Fantasy League UI audit (Playwright)

Spec: `e2e/fantasy-ui-audit.spec.js`  
Screenshots: `e2e/artifacts/screenshots/fantasy-*-1440.png`  
Issues log: `e2e/artifacts/fantasy-ui-issues.json`

## Coverage

| Route / tab | Screenshot |
| --- | --- |
| `/fantasy` | `fantasy-list-1440.png` |
| `/fantasy/new` | `fantasy-create-1440.png` |
| `/fantasy/:slug` Overview … Rules | `fantasy-overview-1440.png`, etc. |
| `/fantasy/:slug/admin` | `fantasy-admin-1440.png` |

## Automated checks

- `.afl-root` present (AFL shell)
- Inter font on shell
- No horizontal overflow
- Ink text, lime active tab, lime eyebrow
- Create page uses `admin-panel`, lime primary button (not legacy `fantasy-panel` / Ant blue)

## Fixes applied

- `ConfigProvider` dark theme + lime primary in `FantasyAppShell`
- Body/html background `#06121d` while on fantasy shell
- `FantasyCreateLeague` restyled to AFL admin panel
- Ant form controls themed; human labels on organiser publish forms
- Round 1 Fan Pulse section heading alignment
- Player list chips in organiser squads use `.person` / `.note`
- `.afl-root .card` resets global `main.css` carousel `.card` (350px height) so hub grids do not clip
- Round 1 tab: demo parity — challenge card + schedule/cutoff, ballot form with final confirm, Fan Pulse eyebrow, roll-call + shared picks row
- Organiser desk: AFL demo parity — access panel, branding, Round 1 calendar (`updateFantasySchedule`), Steps 1–5, audit modal, `admin-organiser` layout (720px forms, `cols` grid, AFL `.btn` CTAs)
- Match centre: demo header (subtitle under title, **Refresh results** top-right), empty dashed state, match cards with timeline / published recap / sealed ballot / labelled prediction form + confirm checkbox / score-recap chips; `hub-section-head` alignment responsive breakpoints
- Fantasy header **Auctions** returns to the auction app (`FantasyAppShell`)

Run fantasy only: `npx playwright test e2e/fantasy-ui-audit.spec.js`

Full app UI pass (public, auctioneer, fantasy, live floor when auction exists): `npm run test:full-ui-audit`  
Report: `e2e/artifacts/full-site-ui-issues.json` · screenshots: `e2e/artifacts/screenshots/full-*-1440.png`  
Deep auction flow (create auction, sell, captain/viewer live): `npm run test:audit`

## HTML demo vs React (organiser Step 3)

Reference: `Fantasy_league/.../public/app.js` admin panel.

| Check | HTML file demo | React + API |
| --- | --- | --- |
| Round 1 closed | `season_locked_at` or `season_closes_at <= screenNow()` | `seasonBallotsOpen` false (lock or IST cutoff) |
| Kickoff day | Demo `open-match` has **no** kickoff gate; `screenNow` fakes **2027-01-24** on “Match day” with seed kickoff **2027-01-24** | `kickoffDate` IST midnight + `openFantasyMatch` enforcement |
| Step 3 UI | Form always visible when Round 1 closed; button disabled until closed / no active window | Same layout: form when Round 1 closed; **Select teams & open predictions** disabled until kickoff + gates |
| Calendar | Auction **2026-12-27**, kickoff **2027-01-24** (APL Season 6 seed) | Use those dates for parity; **not** kickoff one year after auction |