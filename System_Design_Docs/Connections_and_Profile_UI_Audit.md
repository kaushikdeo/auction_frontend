# Connections & profile UI audit (2025-12-25)

## Connections (`/connections`)

**Component:** `PlayerConnections.js` + `AddConnections.js` in `AuctioneerLayout`.

### What works

| Area | Behavior |
|------|----------|
| Layout | Shell, nav highlight, four stacked panels (add, buckets, import, pool table) |
| Pool table | Avatar, name, email, role tags, bucket multi-select, remove |
| Bucket filter | `ALL` + named buckets from `connectionBuckets` + buckets on connections |
| Add bucket | `addConnectionBucketName` → `$addToSet` on `connectionBuckets`; refetch updates pool filter + row tag options; sets import target. **Verified** via GraphQL (2025-12-25). Reserved name `ALL` returns `false`. No chip list in Buckets panel — names only visible in filter dropdown after add. |
| Master import | Dropzone `.xlsx`, target bucket, refresh, import summary modal (valid/invalid counts, **invalid row reasons**, temp passwords only when import committed) |
| Add by email | Lazy search after 6+ chars, staging table, `addConnections` with `defaultConnectionBucket` |

### UI defects (match current screenshots)

1. **Stray `0` in “Add by email”** — `AddConnections.js` uses `{selectedUsers && selectedUsers.length && (...)}`. Empty array yields rendered `0`. Use `selectedUsers.length > 0` or boolean cast.
2. **Search styling** — Global `main.css` `.search-bar-container` (`padding-top: 20vh`, white `.input-wrapper`) dominates inside the dark panel. `playerConnections.scss` only tweaks `.search-input` / `.search-result`, not container/wrapper.
3. **Copy drift** — Empty-state subtitle in error branch still says “Manage players and buckets”; happy path uses “Prepare roster…”.
4. **Buckets panel** — No list of existing bucket names (only filter dropdown and per-row tags); auctioneers cannot delete/rename buckets from UI.
5. **Ant Design tables** — Staging table in `AddConnections` uses default light theme inside dark panel (pool table is themed in SCSS).

### Access

Route is under `PrivateRoutes` with **no role guard**. Only auctioneer sidebar links here; players/viewers can open `/connections` directly if they know the URL.

### Recommended fixes (priority)

1. Fix `0` render + scope search styles under `.connections-panel` (override padding/background/border).
2. Theme `AddConnections` staging table like `.connections-table`.
3. Align error subtitle with main subtitle.
4. Optional: show read-only chip list of `connectionBuckets` under Buckets panel.

---

## Auctioneer profile (`/additionalAuctioneerInfo`)

**Component:** `AdditionalAuctioneerInfo.js` → `ProfileOnboardingForm` (`variant="embedded"`) in `AuctioneerLayout`.

Captain equivalent: `/additionalPlayerInfo` → same form, `variant="standalone"`, `defaultRole="Player"`, redirect `/playerDashboard`.

### What works

- Profile in auctioneer sidebar; title “Auctioneer profile” / “Account details”.
- Submit calls `updateUserinfo` with age, gender, battingHand, bowlingStyle, and **forces** `role: ["Auctioneer"]` when `defaultRole` is set.
- Success toast + navigate to `/auctioneerDashboard` (including when opened from Profile, not only onboarding).

### Gaps

| Issue | Detail |
|-------|--------|
| No pre-fill | Form never reads `getMe`. `GET_LOGGED_IN_USER` includes `age`, `gender` but not `battingHand` / `bowlingStyle`; return visits show blank fields. |
| Wrong domain for auctioneer | Cricket playing fields on auctioneer profile; product doc (`Auctioneer_Shell_Alignment_Plan.md`) already flags this. |
| Role overwrite | Saving auctioneer profile sets `role: ["Auctioneer"]` only — risky if user is also Player/Viewer. |
| CTA copy | Embedded settings still shows “Save and continue” and always redirects to dashboard (no “save and stay”). |
| No account settings | No edit for name, email, mobile, avatar, or link to `/change-password` except forced first-login gate. |

### Route note

Canonical path is **`/additionalAuctioneerInfo`**. No `editCore/AuctioneerInfo` route in this repo; old bookmarks should redirect if needed.

---

## One profile page for all roles?

**Do not use a single cricket onboarding form for every role.**

| Layer | Who | Content | Where |
|-------|-----|---------|--------|
| **Account** | All roles | Identity, password, optional avatar, current role / switch role | Shared **Account settings** (one component, role-specific shell wrapper) |
| **Player sport profile** | Player (captain uses player flow) | Age, gender, batting, bowling | `/additionalPlayerInfo` first time; **Player** shell “Profile” later |
| **Auctioneer org profile** | Auctioneer only | Display name, contact, timezone — **not** batting/bowling unless auctioneer is also in the player pool | `/additionalAuctioneerInfo` → replace cricket fields or split tabs |
| **Auction settings** | Auctioneer | Teams, purse, bid rules, connections bucket, roster | **`/newAuction`** wizard + per-auction edit on dashboard — **not** user profile |

**Viewers** need account settings only (no sport profile).

**Reuse:** `ProfileOnboardingForm` with `fieldSet: "player-sport" | "auctioneer-account" | "account-only"` and `prefillFromGetMe: true`. Shared `AccountSettingsForm` for email display, change-password link, role picker.

**Auction settings:** Keep separate from profile. Pool/buckets belong on **Connections**; purse/rules on **Create/Edit auction**.

---

## Suggested implementation order

1. Connections UI quick fixes (`0`, search SCSS, staging table theme).
2. Profile pre-fill + extend `GET_LOGGED_IN_USER` with batting/bowling fields.
3. Split auctioneer profile fields from player sport profile.
4. Add `/settings/account` (or role-specific paths) shared across shells.
5. Role guard on `/connections` (auctioneer only).