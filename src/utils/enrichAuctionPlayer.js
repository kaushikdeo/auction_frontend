export function enrichPlayerFromAuctionPool(player, auction) {
  if (!player?.userId || !auction?.players?.length) return player;
  const fromPool = auction.players.find((p) => p.userId === player.userId);
  if (!fromPool) return player;
  return {
    ...fromPool,
    ...player,
    stats: player.stats ?? fromPool.stats,
    imageUrl: player.imageUrl ?? fromPool.imageUrl,
    playerType: player.playerType ?? fromPool.playerType,
    battingHand: player.battingHand ?? fromPool.battingHand,
    bowlingHand: player.bowlingHand ?? fromPool.bowlingHand,
  };
}