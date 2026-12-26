# Auction pool panel layout

Live auction floor (`/auction/:auctionId`) renders player bucket, unsold bucket, and sold players in `AuctionDetails`.

## Cause of the collapsed pool UI

`PromoteFantasyModal` on the auctioneer dashboard loads `fantasy-afl.scss`. That sheet previously declared a global `.right { display:flex; align-items:center }`. Auction panels also use `className="right"`, so titles, search fields, and the unsold divider icon shrank and centered. A leftover `UserDeleteOutlined` divider then appeared as a stray icon between empty buckets.

## Fix

- Scope fantasy header actions to `.afl-root .right`.
- Force `.auctionDetailsWidget > .right` to `align-items: stretch`, `min-width: 0`, full-width children.
- Search inputs use `width: 100%`.
- Empty buckets show a text empty state instead of a search field.
- Replace the icon divider with a plain `hr.bucketDivider`.
- Stack the two pool columns under 1100px.
- Random-select button wraps long labels such as `AUCTION POOL COMPLETE — NO PLAYERS LEFT`.
- On viewports ≤768px, `.playerDetailsWidget .right` no longer uses `min-height: 100%`, which had overflowed the current-player panel over the pool.

## Verify

1. Open Auctioneer Dashboard (loads fantasy CSS).
2. Open a completed auction.
3. Confirm bucket titles and search/empty states span the left panel, with no floating user icon.
4. Confirm the sold-players table remains usable on the right, and columns stack on a narrow viewport.
