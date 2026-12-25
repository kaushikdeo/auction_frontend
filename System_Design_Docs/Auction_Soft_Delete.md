# Auction soft delete

## Behavior

- Auctioneer removes an auction from the dashboard via **trash** on each card; confirmation uses the same dark `Modal` + `btn-cancel` / `btn-danger` pattern as configure auction (not Ant `Popconfirm`).
- Mongo document is kept; `isDeleted: true` and `deletedAt` are set.
- Lists and live access use `isDeleted: { $ne: true }` (see `auction_backend/src/utils/auctionFilters.ts`).
- Only `createdBy` may soft-delete.

## API

```graphql
mutation SoftDeleteAuction($auctionId: ID!) {
  softDeleteAuction(auctionId: $auctionId)
}
```

## Not in scope

- Hard delete / cascade cleanup
- Restore UI (data remains; restore = clear `isDeleted` / `deletedAt` via admin script)
- Pruning `user.auctions` / `auctionViewer` arrays (stale IDs are harmless once filtered)

## Deploy

Restart backend after schema change. Existing auction rows without `isDeleted` behave as active (`default: false`).