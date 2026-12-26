import { isTeamWalletOverrideProvided } from "./auctionRulesPreview";

export function validateNewAuctionCreate({
  auctionName,
  venueName,
  sportsName,
  bucketWalletBalance,
  walletBalanceDifference,
  minimumBid,
  stepPrice,
  startDateTime,
  endDateTime,
  maxPlayersPerTeam,
  teams,
  playerBucket,
}) {
  const errors = [];
  if (!auctionName?.trim()) errors.push("Auction name is required.");
  if (!venueName?.trim()) errors.push("Venue is required.");
  if (!sportsName?.trim()) errors.push("Sport name is required.");

  const wallet = Number(bucketWalletBalance);
  const diff = Number(walletBalanceDifference);
  if (bucketWalletBalance === null || bucketWalletBalance === "" || Number.isNaN(wallet)) {
    errors.push("Initial wallet balance is required.");
  } else if (wallet <= 0) {
    errors.push("Initial wallet balance must be greater than zero.");
  }
  const diffProvided =
    walletBalanceDifference !== null &&
    walletBalanceDifference !== "" &&
    walletBalanceDifference !== undefined;
  if (diffProvided) {
    if (Number.isNaN(diff)) {
      errors.push("Wallet balance difference must be a valid number.");
    } else if (diff < 0) {
      errors.push("Wallet balance difference cannot be negative.");
    } else if (!Number.isNaN(wallet) && diff >= wallet) {
      errors.push("Wallet balance difference must be less than initial wallet balance.");
    }
  }

  const minBid = Number(minimumBid);
  if (minimumBid === null || minimumBid === "" || Number.isNaN(minBid)) {
    errors.push("Minimum bid is required.");
  } else if (minBid <= 0) {
    errors.push("Minimum bid must be greater than zero.");
  }

  const step = Number(stepPrice);
  if (stepPrice === null || stepPrice === "" || Number.isNaN(step)) {
    errors.push("Bid raise by is required.");
  } else if (step <= 0) {
    errors.push("Bid raise by must be greater than zero.");
  }

  (teams ?? []).forEach((team) => {
    const raw = team?.initialWalletBalance;
    if (!isTeamWalletOverrideProvided(raw)) return;
    const override = Number(raw);
    if (Number.isNaN(override)) {
      errors.push(
        `Initial wallet for team "${team.teamName || "—"}" must be a valid number.`
      );
    } else if (override <= 0) {
      errors.push(
        `Initial wallet for team "${team.teamName || "—"}" must be greater than zero when set.`
      );
    }
  });

  if (!startDateTime || !endDateTime) {
    errors.push("Start and end date/time are required.");
  } else {
    const start = new Date(startDateTime);
    const end = new Date(endDateTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      errors.push("Start and end date/time must be valid.");
    } else if (end <= start) {
      errors.push("End time must be after start time.");
    }
  }

  if (maxPlayersPerTeam !== null && maxPlayersPerTeam !== "" && maxPlayersPerTeam !== undefined) {
    const max = Number(maxPlayersPerTeam);
    if (Number.isNaN(max) || max < 1) {
      errors.push("Max players per team must be at least 1 when set.");
    }
  }

  if (!teams?.length) {
    errors.push("Add at least one team before creating the auction.");
  }
  if (!playerBucket?.length) {
    errors.push("Select at least one player for the auction pool.");
  }

  return errors;
}