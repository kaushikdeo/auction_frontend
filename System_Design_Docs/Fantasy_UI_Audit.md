# Fantasy League UI audit

Date: 27 Dec 2026  
League under test: `fantasy-bf3496e3` (APL 6 Test Fantasy)  
Frontend: `http://localhost:3001`  
Viewports: 1440×900 desktop; 375×667, 390×844, 412×915 mobile

Spec (desktop): `e2e/fantasy-ui-audit.spec.js`  
Screenshots: `e2e/artifacts/screenshots/fantasy-*-1440.png`, `e2e/artifacts/screenshots/mobile/`

## Coverage

| Surface | Desktop | Mobile |
| --- | --- | --- |
| `/fantasy` list | Pass | Pass |
| `/fantasy/new` create | Pass | Pass |
| Hub Overview … Rules | Pass | Pass |
| `/fantasy/:slug/admin` | Pass | Pass |
| Fan access modal | Pass | Pass |

## Findings before fix (mobile)

| Issue | Impact |
| --- | --- |
| Bootstrap 3 `.modal { display: none }` hid Fan access | Overlay dimmed the page; dialog never appeared |
| `.afl-root .grid2` overrode the 560px stack rule | Round 1, Dugout, Rules, Overview, Fan Pulse stayed two columns; labels wrapped one word per line |
| Header brand, tournament select, and Fan access shared one row | Brand wrapped to four lines; select truncated to `APL 6 Test Fantas`; 16px page overflow |
| Tab / header controls under 44px | Hard to tap |
| Rules copy `fmtIst(...) IST` | Rendered `IST IST` |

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
- Isolate AFL `.modal`, `.btn`, `.panel` from Bootstrap 3
- Stack `.grid2` / `.grid3` / `.cols` / squad grids below 720px; keep Round 1 stat pair two-up
- Mobile header: brand row, then full-width tournament select + Fan access
- 44px tap targets on tabs, select, primary buttons, modal close
- 16px form text to avoid iOS focus zoom
- Safe-area padding on header and footer
- Rules close time uses `fmtIst` once

## Recheck

- Horizontal overflow: 0 on list, create, hub tabs, admin at 375 / 390 / 412 and 1440
- Mobile `.grid2`: single column (`351px` at 375)
- Desktop `.grid2`: two columns (`563.5px 563.5px`)
- Fan access modal `display: block` on mobile and desktop
- Hub tabs, Round 1 form, Dugout, Match centre, Squads (8 teams), Leaderboard, Fan Pulse, Rules, Organiser desk exercised in browser at 375×667

## Remaining product rules

- Match centre stays empty until the organiser opens Step 3
- Fan Pulse crowd polls stay locked until the signed-in fan seals a Round 1 ballot

## Follow-up (28 Dec 2026)

- Phone header is one compact row (brand + Fan access) plus a full-width league picker. Tabs wrap, so every label stays on screen.
- League state, the signed-in entry, and the tournament list refetch every 12s while the tab is visible, and again when the window regains focus or the fan changes hub tabs. Background refetches no longer replace the page with the loading shell.

Run desktop fantasy audit: `npx playwright test e2e/fantasy-ui-audit.spec.js`
