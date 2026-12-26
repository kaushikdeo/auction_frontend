# Navigation & UI audit

## Playwright

```bash
npm run test:navigation   # sidebar / shell checks per role
npm run test:audit        # full crawl + live auction
```

## Auctioneer shell

Shared layout: `src/components/Dashbaord/AuctioneerLayout.jsx`

Nav: Auctions, New Auction, Connections, Fantasy League, Profile, Logout.

Fantasy shell (`FantasyAppShell`) header **Auctions** returns to the current auction role dashboard, or `/role` when `currentRole` is `fantasy`.

Used by:
- `AuctionnerDashboard` (`activeNav="auctions"`)
- `PlayerConnections` (`connections`)
- `NewAuction` (`newAuction`)
- `AdditionalAuctioneerInfo` (`profile`)

Live floor `/auction/:id` stays full-width (no sidebar).

## Connections page

See earlier fixes: add/import, table, bucket filter — `PlayerConnections.js`.

## Role shells

| Role | Shell |
|------|--------|
| Auctioneer | `AuctioneerLayout` on dashboard, connections, new auction, profile |
| Captain | `PlayerSidebar` on player dashboard / floor |
| Viewer | `ViewerLayout` on list + live auction |
| Captain onboarding | `/additionalPlayerInfo` — centered form (standalone) |