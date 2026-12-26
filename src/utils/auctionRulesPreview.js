import { isUserInConnectionBucket } from "./connectionBucketUtils";

export function getCaptainUserIdsFromTeams(teams = []) {
  return new Set(teams.map((t) => t.teamCaptainUserId).filter(Boolean));
}

/** Players sent to auction `players[]` (wizard pool minus team captains). */
export function countBiddablePlayers(playerBucket = [], teams = []) {
  return resolveAuctionPoolSize(playerBucket, teams).auctionPoolSize;
}

/** Floor cap when max players per team is blank: floor(biddable ÷ teams). */
/** Non-captain players already on the team squad. */
export function nonCaptainPlayersOnTeam(teamPlayers = []) {
  return Math.max((teamPlayers?.length ?? 1) - 1, 0);
}

export function unallocatedPlayerUserIds(unallocatedPlayers = []) {
  const ids = [];
  (unallocatedPlayers ?? []).forEach((entry) => {
    const id =
      typeof entry === "string" ? entry : entry?.userId ?? entry?.player?.userId;
    if (id) ids.push(id);
  });
  return ids;
}

/** Players still in the live auction bucket (not on a team, not in unsold). */
export function listRemainingPoolPlayerCards({
  players = [],
  boughtPlayerIds = [],
  unallocatedPlayers = [],
}) {
  const bought = new Set(boughtPlayerIds);
  const unalloc = new Set(unallocatedPlayerUserIds(unallocatedPlayers));
  return players
    .filter(
      (p) => p?.userId && !bought.has(p.userId) && !unalloc.has(p.userId)
    )
    .map((player) => ({
      playerId: player.userId,
      playerImage: "",
      playerName: `${player.firstName} ${player.lastName}`,
      playerType: player.playerType,
    }));
}

export function findAuctionTeamForCaptainUser(auctionTeams = [], captainUserId) {
  if (!captainUserId || !Array.isArray(auctionTeams)) return null;
  const uid = String(captainUserId);
  return (
    auctionTeams.find((team) =>
      team?.teamPlayers?.some((tp) => {
        const playerId = tp?.player?.userId ?? tp?.player;
        return (
          String(playerId) === uid &&
          (tp.role?.includes?.("Captain") || tp.role === "Captain")
        );
      })
    ) ??
    auctionTeams.find((team) => {
      const players = team?.teamPlayers ?? [];
      return players.some((tp) => {
        const playerId = tp?.player?.userId ?? tp?.player;
        return String(playerId) === uid;
      });
    }) ??
    null
  );
}

/** Auction picks still to fill (max cap is non-captain picks only). */
export function auctionPicksRemaining(maxPicksPerTeam, nonCaptainBought) {
  return Math.max(Number(maxPicksPerTeam) - Number(nonCaptainBought), 0);
}

export function isTeamWalletOverrideProvided(value) {
  return value !== null && value !== undefined && value !== "";
}

/** Same rule at create and on the floor: per-team initial if set, else auction initial. */
export function resolveTeamWalletBalanceAtCreate(
  perTeamInitialWallet,
  auctionInitialWalletBalance
) {
  if (!isTeamWalletOverrideProvided(perTeamInitialWallet)) {
    return Number(auctionInitialWalletBalance) || 0;
  }
  const parsed = Number(perTeamInitialWallet);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return Number(auctionInitialWalletBalance) || 0;
}

/**
 * Starting purse for purse-left math.
 * Uses persisted `auctionTeam.initialWalletBalance` when present (written at create as the resolved value),
 * otherwise falls back to `auction.bucketWalletBalance` for legacy auctions.
 */
export function resolveTeamWalletBalance(auctionTeam, auction) {
  const stored = auctionTeam?.initialWalletBalance;
  const parsedStored = Number(stored);
  if (
    stored !== null &&
    stored !== undefined &&
    Number.isFinite(parsedStored) &&
    parsedStored > 0
  ) {
    return parsedStored;
  }
  return resolveTeamWalletBalanceAtCreate(
    null,
    auction?.bucketWalletBalance
  );
}

/** @deprecated Use resolveTeamWalletBalance */
export const resolveTeamInitialBalance = resolveTeamWalletBalance;

/** @deprecated Use resolveTeamWalletBalanceAtCreate */
export function resolveWizardTeamInitialBalance(teamRow, auctionInitialWalletBalance) {
  return resolveTeamWalletBalanceAtCreate(
    teamRow?.initialWalletBalance,
    auctionInitialWalletBalance
  );
}

/** Highest bid this team can pay now while reserving minimum for every remaining auction pick. */
export function maxAffordableBidForTeam({
  balance,
  nonCaptainBought,
  maxPicksPerTeam,
  minimumBid,
}) {
  const purse = Number(balance) || 0;
  const minBid = Number(minimumBid) || 0;
  const picksRemaining = auctionPicksRemaining(maxPicksPerTeam, nonCaptainBought);
  if (picksRemaining <= 0 || purse <= 0) return 0;
  const reserveForFutureMins = Math.max(picksRemaining - 1, 0) * minBid;
  return Math.max(purse - reserveForFutureMins, 0);
}

/** Minimum total purse still required to fill every open auction pick at base price. */
export function minimumPurseForOpenPicks(picksRemaining, minimumBid) {
  const n = Math.max(Number(picksRemaining) || 0, 0);
  const base = Number(minimumBid) || 0;
  return n * base;
}

export function teamWalletSummary({
  resolvedWalletBalance,
  startingPurse,
  bucketWalletBalance,
  teamPlayers,
  maxPicksPerTeam,
  minimumBid,
}) {
  const initialPurse =
    Number(resolvedWalletBalance ?? startingPurse ?? bucketWalletBalance) || 0;
  const spent = (teamPlayers ?? []).reduce(
    (total, tp) => total + (Number(tp?.soldFor) || 0),
    0
  );
  const nonCaptainBought = nonCaptainPlayersOnTeam(teamPlayers);
  const picksRemaining = auctionPicksRemaining(maxPicksPerTeam, nonCaptainBought);
  const purseLeft = initialPurse - spent;
  const minPurseForOpenPicks = minimumPurseForOpenPicks(
    picksRemaining,
    minimumBid
  );
  const shortfallVsMinCompletion = Math.max(minPurseForOpenPicks - purseLeft, 0);
  return {
    resolvedWalletBalance: initialPurse,
    startingPurse: initialPurse,
    spent,
    nonCaptainBought,
    picksRemaining,
    purseLeft,
    minPurseForOpenPicks,
    shortfallVsMinCompletion,
  };
}

export function teamCannotAffordAsk({
  balance,
  nonCaptainBought,
  maxPicksPerTeam,
  minimumBid,
  askBid,
  stepPrice,
  /** When confirming a sell at the hammer, only the current ask must fit (no next-step check). */
  forHammerSell = false,
}) {
  const ask = Number(askBid) || 0;
  if (auctionPicksRemaining(maxPicksPerTeam, nonCaptainBought) <= 0) return true;
  const maxBid = maxAffordableBidForTeam({
    balance,
    nonCaptainBought,
    maxPicksPerTeam,
    minimumBid,
  });
  if (ask > maxBid) return true;
  if (forHammerSell) return false;
  const step = Number(stepPrice) || 0;
  if (step > 0 && ask + step > maxBid) return true;
  return false;
}

export function fairSplitAuctionPicksPerTeam(biddableCount, teamCount) {
  if (!teamCount || !biddableCount) return 0;
  return Math.floor(biddableCount / teamCount);
}

export function resolveEffectiveMaxPlayersPerTeam({
  biddableCount,
  teamCount,
  maxPlayersPerTeam,
}) {
  const configured =
    maxPlayersPerTeam !== null &&
    maxPlayersPerTeam !== "" &&
    maxPlayersPerTeam !== undefined
      ? Number(maxPlayersPerTeam)
      : null;
  if (configured && !Number.isNaN(configured) && configured > 0) {
    return configured;
  }
  return fairSplitAuctionPicksPerTeam(biddableCount, teamCount);
}

export function resolveAuctionPoolSize(playerBucket = [], teams = []) {
  const wizardPoolSize = playerBucket.length;
  const captainIds = getCaptainUserIdsFromTeams(teams);
  let captainsExcludedFromPool = 0;
  playerBucket.forEach((p) => {
    if (p?.userId && captainIds.has(p.userId)) captainsExcludedFromPool += 1;
  });
  const auctionPoolSize = wizardPoolSize - captainsExcludedFromPool;
  return { wizardPoolSize, auctionPoolSize, captainsExcludedFromPool, captainCount: teams.length };
}

/** Max non-captain players a team may buy on the floor (configured or fair split). */
export function resolveMaxPlayersPerTeam({ poolSize, teamCount, maxPlayersPerTeam }) {
  return resolveEffectiveMaxPlayersPerTeam({
    biddableCount: poolSize,
    teamCount,
    maxPlayersPerTeam,
  });
}

export function inferBiddableFromConnectionBucket(connections, connectionBucket, teams = []) {
  const bucket = (connectionBucket || "").trim();
  if (!bucket || !Array.isArray(connections) || !teams.length) return 0;
  const captainIds = getCaptainUserIdsFromTeams(teams);
  const seen = new Set();
  let count = 0;
  connections.forEach((entry) => {
    const uid = entry?.user?.userId;
    if (!uid || seen.has(uid) || captainIds.has(uid)) return;
    if (isUserInConnectionBucket(connections, uid, bucket)) {
      seen.add(uid);
      count += 1;
    }
  });
  return count;
}

export function computeAuctionPreview({
  auctionName,
  venueName,
  sportsName,
  startDateTime,
  endDateTime,
  bucketWalletBalance,
  walletBalanceDifference,
  minimumBid,
  stepPrice,
  maxPlayersPerTeam,
  shouldShowStats,
  teams = [],
  playerBucket = [],
  connectionBucket = null,
  connections = [],
}) {
  const { wizardPoolSize, auctionPoolSize, captainsExcludedFromPool } =
    resolveAuctionPoolSize(playerBucket, teams);
  const teamCount = teams.length;
  let biddableCount = auctionPoolSize;
  let biddableSource = wizardPoolSize > 0 ? "wizard_pool" : "none";
  if (biddableCount === 0 && connectionBucket && connections.length && teamCount) {
    const inferred = inferBiddableFromConnectionBucket(
      connections,
      connectionBucket,
      teams
    );
    if (inferred > 0) {
      biddableCount = inferred;
      biddableSource = "connection_bucket";
    }
  }
  const auctionPicksPerTeam = resolveEffectiveMaxPlayersPerTeam({
    biddableCount,
    teamCount,
    maxPlayersPerTeam,
  });
  const fairSplit = fairSplitAuctionPicksPerTeam(biddableCount, teamCount);
  const totalSquadSlotsPerTeam = auctionPicksPerTeam + 1;
  const configuredMax =
    maxPlayersPerTeam !== null && maxPlayersPerTeam !== "" && maxPlayersPerTeam !== undefined
      ? Number(maxPlayersPerTeam)
      : null;
  const usesConfiguredCap =
    configuredMax && !Number.isNaN(configuredMax) && configuredMax > 0;
  const warnings = [];

  if (usesConfiguredCap && teamCount && fairSplit !== configuredMax) {
    warnings.push(
      `Configured max auction picks per team (${configuredMax}) differs from fair split floor(${biddableCount}/${teamCount})=${fairSplit}.`
    );
  }
  if (teamCount && biddableCount && biddableCount < teamCount) {
    warnings.push("Biddable pool is smaller than team count; squad math may be uneven.");
  }
  if (teamCount && biddableCount && biddableCount % teamCount !== 0) {
    warnings.push(
      `Biddable pool (${biddableCount}) does not divide evenly by ${teamCount} teams — floor uses integer division.`
    );
  }
  if (teamCount && biddableCount === 0 && biddableSource === "none") {
    warnings.push(
      "No biddable players yet — add players on step 3 (or import rosters into your default connection bucket) before create."
    );
  }
  if (biddableSource === "connection_bucket" && wizardPoolSize === 0) {
    warnings.push(
      `Squad math uses ${biddableCount} non-captain connection(s) in "${connectionBucket}" — confirm the same players are on step 3 before create.`
    );
  }
  const wallet = Number(bucketWalletBalance);
  const minBid = Number(minimumBid) || 0;
  const resolvedPurses = teams.map((t) =>
    resolveTeamWalletBalanceAtCreate(t.initialWalletBalance, wallet)
  );
  const minResolvedPurse =
    resolvedPurses.length > 0
      ? Math.min(...resolvedPurses.filter((n) => Number.isFinite(n)))
      : wallet;
  const allowedMaxBidForCurrentPlayer = maxAffordableBidForTeam({
    balance: minResolvedPurse,
    nonCaptainBought: 0,
    maxPicksPerTeam: auctionPicksPerTeam,
    minimumBid: minBid,
  });
  const allTeamsSamePurse =
    !teams.length ||
    teams.every((t) => !isTeamWalletOverrideProvided(t.initialWalletBalance));

  const teamRosterRows = teams.map((t, i) => ({
    key: t.teamCaptainUserId || `${t.teamName}-${i}`,
    teamName: t.teamName,
    captain: t.teamCaptain || "—",
    resolvedWalletBalance: resolveTeamWalletBalanceAtCreate(
      t.initialWalletBalance,
      wallet
    ),
    startingPurse: resolveTeamWalletBalanceAtCreate(t.initialWalletBalance, wallet),
    usesDefaultPurse: !isTeamWalletOverrideProvided(t.initialWalletBalance),
    totalSquadSlots: totalSquadSlotsPerTeam,
    auctionPicksAtCreate: auctionPicksPerTeam,
    captainPrePlaced: true,
  }));

  return {
    auctionName,
    venueName,
    sportsName,
    startDateTime,
    endDateTime,
    connectionBucket: connectionBucket || null,
    bucketWalletBalance: wallet,
    defaultStartingPurse: wallet,
    allTeamsSamePurse,
    teamStartingPurses: teamRosterRows.map((r) => ({
      teamName: r.teamName,
      resolvedWalletBalance: r.resolvedWalletBalance,
      startingPurse: r.resolvedWalletBalance,
      usesDefault: r.usesDefaultPurse,
    })),
    walletBalanceDifference: Number(walletBalanceDifference),
    minimumBid: minBid,
    stepPrice: Number(stepPrice) || 0,
    showPlayerStats: shouldShowStats,
    teamCount,
    wizardPoolSize,
    auctionPoolSize,
    biddableCount,
    biddableSource,
    captainsExcludedFromPool,
    poolSize: biddableCount,
    slotsPerTeam: auctionPicksPerTeam,
    auctionPicksPerTeam,
    totalSquadSlotsPerTeam,
    nonCaptainSlotsPerTeam: auctionPicksPerTeam,
    squadCapSource: usesConfiguredCap ? "configured" : "fair_split",
    configuredMaxPlayersPerTeam: usesConfiguredCap ? configuredMax : null,
    fairSplitPerTeam: fairSplit,
    allowedMaxBidExample:
      teamCount && auctionPicksPerTeam > 0 ? allowedMaxBidForCurrentPlayer : null,
    teamRosterRows,
    warnings: [
      ...warnings,
      "walletBalDifference is stored but not used on the live bid floor.",
    ],
  };
}