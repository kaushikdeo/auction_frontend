import React from "react";
import { convertNumbers } from "../../utils/utility";
import Grid from "@mui/material/Unstable_Grid2";
import { useAuthContext } from "../../hooks/useAuthContext";
import {
  findAuctionTeamForCaptainUser,
  maxAffordableBidForTeam,
  resolveMaxPlayersPerTeam,
  resolveTeamWalletBalance,
  teamWalletSummary,
} from "../../utils/auctionRulesPreview";

const CurrentBidCalculations = ({
  currentBid,
  playersBought,
  maxPlayersCanBuy,
  currentAuction,
}) => {
  const { user } = useAuthContext();
  const currentTeam = findAuctionTeamForCaptainUser(
    currentAuction?.auctionDetails?.auctionTeams,
    user?.user?.userId
  );
  if (!currentTeam) {
    return null;
  }
  const maxPicksPerTeam = resolveMaxPlayersPerTeam({
    poolSize: currentAuction.players?.length,
    teamCount: currentAuction.teams?.length,
    maxPlayersPerTeam: currentAuction.maxPlayersPerTeam,
  });
  const resolvedWalletBalance = resolveTeamWalletBalance(
    currentTeam,
    currentAuction
  );
  const wallet = teamWalletSummary({
    resolvedWalletBalance,
    teamPlayers: currentTeam.teamPlayers,
    maxPicksPerTeam,
    minimumBid: currentAuction.minimumBid,
  });
  const allowedToSpend = maxAffordableBidForTeam({
    balance: wallet.purseLeft,
    nonCaptainBought: wallet.nonCaptainBought,
    maxPicksPerTeam,
    minimumBid: currentAuction.minimumBid,
  });

  return (
    <div>
      <Grid container spacing={2}>
        <Grid xs={6}>
          <div
            style={{ margin: 17 }}
            className={
              allowedToSpend <= currentBid
                ? "number-card number-card-content2"
                : "number-card number-card-content1"
            }
          >
            <h3 className="number-card-number">
              {convertNumbers(allowedToSpend)}
            </h3>
            <div className="number-card-divider"></div>
            <div className="number-card-dollars">Max affordable bid</div>
          </div>
        </Grid>
        <Grid xs={6}>
          <div style={{ margin: 17 }} className="number-card number-card-content1">
            <h3 className="number-card-number">
              {convertNumbers(resolvedWalletBalance)}
            </h3>
            <div className="number-card-divider"></div>
            <div className="number-card-dollars">Initial wallet balance</div>
          </div>
        </Grid>
      </Grid>
    </div>
  );
};

export default CurrentBidCalculations;