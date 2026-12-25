export function validateNewAuctionCreate({
  auctionName,
  venueName,
  sportsName,
  bucketWalletBalance,
  walletBalanceDifference,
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
      errors.push("Wallet difference must be less than initial wallet balance.");
    }
  }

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