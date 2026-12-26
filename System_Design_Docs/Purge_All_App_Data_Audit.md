# Purge all app data — script and impact audit

## Script

Path: [`auction_backend/scripts/purge-all-app-data.ts`](../../auction_backend/scripts/purge-all-app-data.ts)

**Not executed by default.** Requires `DESTROY_ALL_DATA_CONFIRM=auction_app` for a live run, or `--dry-run` to print actions only.

| Flag | Effect |
|------|--------|
| `--dry-run` | Log counts and intended actions; no deletes |
| `--skip-redis` | Do not `FLUSHDB` Redis (live purge includes Redis by default if `REDIS_URL` is set) |
| `--skip-uploads` | Do not delete files under `auction_backend/uploads/` |

**Env:** `MONGODB_URI` (preferred) or `MONGO_HOST` + `MONGO_USERNAME` + `MONGO_PASSWORD` from [`.env`](../../auction_backend/.env.example). Redis: `REDIS_URL` or `REDIS_HOSTNAME` / `REDIS_PASSWORD` / `REDIS_PORT`.

**Local gotcha:** `mongoConnector.ts` uses database name **`auction_app`**. Older/local Compass data may be under **`auctions`** or **`mydb`** on the same `localhost:27017` instance. Purging only `auction_app` leaves those intact.

---

## What the script removes

| Store | Scope | App data |
|-------|--------|----------|
| MongoDB `user` | `deleteMany({})` | All accounts: credentials (hashed), profiles, stats, `connections[]`, `auctions[]`, `managedAuctions[]`, `auctionViewer[]`, `mustChangePassword`, buckets |
| MongoDB `auction` | `deleteMany({})` | All auctions (including soft-deleted), teams linkage, `players[]`, wallets, schedules, `auctionDetails` / floor state on disk |
| MongoDB `team` | `deleteMany({})` | All team docs (names, captains, logos, retained players) |
| Redis (optional) | `FLUSHDB` | Per-auction live keys (`selectedPlayer`, current bid JSON, TTL ~24h) |
| `uploads/` (optional) | Unlink files | Temporary Master Excel files from `/excel_upload` only |

**Indexes** on the three collections remain (empty collections).

**Script gap:** fantasy collections in `auction_app` (`fantasy_league`, `fantasy_team`, `fantasy_player`, membership, predictions, matches, points, follows, cheers, audit) are not deleted by `purge-all-app-data.ts`. A complete wipe must `deleteMany` those collections as well.

**Not touched by script:** Other databases on the same Mongo cluster, other Redis DB indices (only connected DB flushed), MongoDB Atlas backups (until they rotate), Sentry/history, Netlify/Render deploy config, git repos, [`Fantasy_league`](../../Fantasy_league) (separate app).

---

## Live wipe 2026-12-26

Local `auction_app` and Redis were cleared by hand. All 16 `auction_app` collections, including fantasy, went to 0 documents. Redis went from 2 keys to 0. Uploads and other localhost Mongo databases were left intact. Atlas `auction_app` behind `auctions-backend.onrender.com` was not wiped. A later `registerUser` `E11000` for `kaushikmdeo@gmail.com` matched production, not local Mongo. Details: [`auction_backend/System_Design_Docs/Database_Data_Clear.md`](../../auction_backend/System_Design_Docs/Database_Data_Clear.md).

---

## Product / UX impact after a live purge

| Area | Effect |
|------|--------|
| Login / register | No users → every login fails until someone registers again |
| JWT in browsers | Old tokens still decode but `getMe` / loaders find no user → effective logout |
| Auctioneer dashboard | Empty; no auctions to configure or delete |
| Connections / roster | Empty pool |
| New auction wizard | Can run only after new users exist; teams/players data gone |
| Live / player / viewer routes | No auctions; broken links to old `auctionId`s |
| `/excel_upload` | Works on empty roster; can recreate users and connections |
| Playwright / E2E | Fixtures that assume seeded users (e.g. audit auctioneer) fail until re-seeded |
| External profile images | `imageUrl` values pointed at third-party hosts; blobs not deleted |

---

## Operational risks

1. **Irreversible** for app data unless Mongo/Redis point-in-time backup is restored.
2. **Shared cluster:** `MONGODB_URI` must target the intended `auction_app` database only; wrong URI can wipe the wrong DB.
3. **Redis `FLUSHDB`** clears all keys in the **selected Redis logical database** for that connection URL (live auction state for every environment sharing that DB).
4. **Concurrent API:** Run with backend stopped or accept races if traffic continues during purge.
5. **Secrets in repo:** Historical scripts/embed connectors may contain URIs; prefer `.env` for purge runs and rotate credentials if ever leaked.

---

## Recommended procedure (when you choose to run)

1. Atlas / host backup snapshot.
2. Stop API instances (or maintenance window).
3. `--dry-run` and verify counts.
4. `DESTROY_ALL_DATA_CONFIRM=auction_app` live run.
5. Re-create admin/auctioneer via register or seed script; re-import Master roster; re-run E2E seed if needed.
6. Clear `auth_token` in browsers (logout) or use incognito.

---

## Out of scope for this script

- Dropping/recreating indexes ([`scripts/create_indexes.ts`](../../auction_backend/scripts/create_indexes.ts) if needed after restore).
- Purging frontend `localStorage` (client-side only).
- Deleting GitHub/GitLab or CI artifacts.
- Wiping production Netlify build or environment variables.