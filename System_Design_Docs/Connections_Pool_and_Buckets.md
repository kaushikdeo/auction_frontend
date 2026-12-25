# Connections pool and buckets

## Concepts

| Concept | Meaning | Rules |
|---------|---------|--------|
| **Connection pool** | Every player linked to the auctioneer | One row per `userId`; no duplicate users in `getMe.connections` |
| **Bucket** | Named label for grouping/filtering | A user may belong to **many** buckets; membership is stored on that user’s connection as `connectionBucket: string[]` |
| **Filter** | UI view | Choosing a bucket shows only connections whose `connectionBucket` includes that name; **ALL** shows the full pool |

Example: 100 users in the pool; bucket `APL10` has 10 of them, `APL20` has 20, `Season100` has all 100 — overlaps are expected.

## Data model (current)

Auctioneer `User.connections[]`:

```text
{ user: <userId>, connectionBucket: ["APL10", "Season100"] }
```

GraphQL also exposes `User.connectionBuckets: [String]` on the type — **not yet used** in resolvers/UI; plan treats this as an optional **bucket registry** (known bucket names before any member is assigned).

Writes today: Master `excel_upload`, `addConnections` (fix in Phase 1), `removeConnection` (drops user from pool entirely).

**New users via import:** if email is not in the DB, `excel_upload` creates the account. Planned: random temporary password + first-login forced change ([`Provisioned_User_First_Login.md`](./Provisioned_User_First_Login.md)). `addConnections` only attaches **existing** users.

## Connections page (`/connections`) — target UX

1. **Header:** “Connection pool (N users)” — always total pool size.
2. **Bucket filter:** dropdown (ALL + each bucket name); table subtitle “Showing M users” when filtered.
3. **Bucket management:** create bucket names; **Add individual to bucket** (email + target bucket); per-row bucket multi-select; Master import tags **target bucket**.
4. **Invariant:** adding an existing user by email or Excel **merges** bucket tags; never a second pool row.

## New auction — Players step — target UX

1. Same bucket filter against the pool (read-only roster).
2. Actions:
   - **Add** — one user to tournament `playerBucket`.
   - **Add all from bucket** — every user in the **selected bucket** not already in `playerBucket` (union; no duplicates in pool list).
   - **Add all (entire pool)** — only when filter is ALL, or separate control — all connections → tournament list.
3. Tournament `playerBucket` is **per auction**; buckets only **select** from the pool, not a second copy of users.

## API gaps (planned)

| Capability | Purpose |
|------------|---------|
| Fix `addConnections` + `connectionBucket` | Correct subdocument shape |
| `updateConnectionBucketTags(connectionUserId, buckets: [String])` | Edit membership without re-import |
| Optional `addConnectionBucket(name)` / persist `connectionBuckets[]` on auctioneer | Named buckets before members exist |
| Normalize `excel_upload` | Always `$addToSet` bucket strings; ensure single connection row per user |

Phase 1 does **not** require bucket CRUD UI — only fixes and wizard “add from bucket” clarity. Bucket management UI lands Phase 1b / Phase 2 per main workflow plan.