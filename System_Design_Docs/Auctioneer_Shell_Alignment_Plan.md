# Auctioneer shell alignment plan

**Goal:** Every auctioneer private route uses the same chrome as dashboard + connections: `AuctioneerLayout` sidebar, header, dark main area, consistent nav highlighting.

**Out of scope (this pass):** Captain/viewer shells (already separate). Live floor `/auction/:id` (floor UX stays full-width). Merging duplicate `Sidebar.jsx` MUI component into layout.

---

## Current state

| Route | Shell |
|-------|--------|
| `/auctioneerDashboard` | `AuctioneerLayout` |
| `/connections` | `AuctioneerLayout` |
| `/newAuction` | Standalone `.newAuctionContainer` full viewport, no sidebar |
| `/additionalAuctioneerInfo` | Centered `.stub-info-page` card, no sidebar |

`AuctioneerLayout` nav: Auctions, New Auction, Connections, Logout — **no Profile** (legacy MUI sidebar had Profile).

---

## Design decisions

1. **Profile in sidebar** — Add nav item `Profile` → `/additionalAuctioneerInfo`, `activeNav="profile"`. Matches old sidebar intent; auctioneers can edit onboarding fields after first login.

2. **Onboarding vs settings** — Same form for first-time and return visits. With shell, page is “settings” not a standalone gate. Optional later: skip redirect to dashboard if user landed from sidebar vs post-registration funnel (`/role` flow).

3. **New auction wizard** — Keep inner card + Steps; only outer chrome changes. Header title: “Create auction”; subtitle: step name or “Step N of 3”.

4. **Nav while wizard in progress** — Clicking sidebar links leaves wizard (no unsaved guard in app today). **Do not add modal in v1**; document as known gap. Optional v2: `beforeunload` / confirm when step > 0 or dirty form.

5. **Styles** — Drop full-viewport centering from wizard wrapper; rely on `dashboard-content` padding. Trim `.newAuctionContainer` `min-height: 100vh` / outer padding so content scrolls inside main panel. Align zinc palette with `#0f0f0f` dashboard background or keep wizard card zinc-900 inside content (acceptable contrast).

---

## Implementation tasks

### Phase 1 — Layout extension (small)

- [x] Extend `AuctioneerLayout` `activeNav` union: `auctions` \| `newAuction` \| `connections` \| `profile`.
- [x] Add Profile button → `/additionalAuctioneerInfo` (user icon, same button styles as other nav items).
- [x] Export layout prop types in a one-line JSDoc comment for consistency.

### Phase 2 — `/newAuction`

- [x] Import `AuctioneerLayout` in `NewAuction.js`.
- [x] Wrap existing return:
  ```jsx
  <AuctioneerLayout activeNav="newAuction" title="Create auction" subtitle={stepSubtitle}>
    <div className="newAuctionContainer newAuctionContainer--in-shell">
      …existing Steps + renderStepsForms()…
    </div>
  </AuctioneerLayout>
  ```
- [x] Derive `stepSubtitle` from `currentStep` (Basic details / Teams / Players).
- [x] SCSS: `.newAuctionContainer--in-shell` — `min-height: auto`, reduce outer padding, `width: 100%`, keep inner `.innterAuctionContainer` max-width 1200px.
- [x] Remove unused top-level `Layout` / `Content` import from `NewAuction` if present.

### Phase 3 — `/additionalAuctioneerInfo`

- [x] Split presentation in `ProfileOnboardingForm`:
  - **Option A (preferred):** prop `variant: "standalone" \| "embedded"` — `embedded` drops `.stub-info-page` flex centering, renders only `.stub-info-card` (or rename to `.profile-form-card`).
  - **Option B:** wrap only in `AdditionalAuctioneerInfo.js` with layout; form component stays dumb via `embedded` class on wrapper div.
- [x] `AdditionalAuctioneerInfo`:
  ```jsx
  <AuctioneerLayout activeNav="profile" title="Auctioneer profile" subtitle="Account details">
    <ProfileOnboardingForm variant="embedded" … />
  </AuctioneerLayout>
  ```
- [x] SCSS: `.profile-form-card` max-width ~560px inside `dashboard-content` (left-aligned or subtle center within main column — not full viewport center).
- [x] Leave `/additionalPlayerInfo` **standalone** for captains unless product asks for `PlayerSidebar` wrap (separate task).

### Phase 4 — Playwright

- [x] `navigation-ui.spec.js`: after Connections test, open Profile from sidebar (once added); assert heading “Auctioneer profile” and `.auctioneer-dashboard`.
- [x] `navigation-ui.spec.js`: on `/newAuction`, assert `.auctioneer-dashboard`, sidebar visible, `active` on New Auction.
- [x] `app-audit.spec.js`: visit `/additionalAuctioneerInfo` — expect layout shell (not stub-only body); remove or tighten `bodyPreview.length < 120` stub heuristic for this route.
- [ ] Mobile: `visitRoute` connections at 390px — repeat for `/newAuction` or one snapshot; sidebar fixed — confirm hamburger not required (current layout is fixed 280px; note overflow risk in doc, fix in v2 if needed).

### Phase 5 — Docs

- [x] Update `Navigation_UI_Audit.md` — all auctioneer routes listed with shell.
- [x] Update `Deploy_Checklist.md` — no change required.

---

## Acceptance criteria

- Auctioneer can reach Dashboard, New Auction, Connections, Profile via sidebar from any of those four routes without layout jump.
- Visual: same sidebar + header band on `/newAuction` and `/additionalAuctioneerInfo` as on dashboard.
- `npm run test:navigation` and `npm run test:audit` pass.
- Production build clean (`npm run build`).

---

## Risks / follow-ups

| Risk | Mitigation |
|------|------------|
| Wizard state lost on nav click | Document; v2 dirty guard |
| Fixed sidebar on 390px width | Test audit mobile; consider collapsible sidebar later |
| `newAuction.scss` global `*` reset inside file | Avoid widening; scope resets under `.newAuctionContainer` only (tech debt) |
| Profile form fields cricket-specific for all auctioneers | OK for current product; generalize later |

**Estimated diff:** ~4 files substantive (`AuctioneerLayout`, `NewAuction`, `AdditionalAuctioneerInfo` + `ProfileOnboardingForm`, SCSS), ~2 E2E files, 1 doc update. **~1–2 hours** focused work.

---

## Suggested execution order

1. Layout + Profile nav  
2. `AdditionalAuctioneerInfo` (smaller, validates embedded form pattern)  
3. `NewAuction` wrap + SCSS  
4. E2E + doc update  