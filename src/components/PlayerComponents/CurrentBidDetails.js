import React, {memo} from "react";
import Grid from "@mui/material/Unstable_Grid2"; // Grid version 2
import './currentBidDetails.scss';
import { convertNumbers } from "../../utils/utility";
import { useAuthContext } from "../../hooks/useAuthContext";
import {
  findAuctionTeamForCaptainUser,
  maxAffordableBidForTeam,
  resolveMaxPlayersPerTeam,
  resolveTeamWalletBalance,
  teamCannotAffordAsk,
  teamWalletSummary,
} from "../../utils/auctionRulesPreview";

const CurrentBidDetails = ({ currentBid, currentAuction, selectedPlayer }) => {
    const { user } = useAuthContext();
    const currentTeam = findAuctionTeamForCaptainUser(
      currentAuction?.auctionDetails?.auctionTeams,
      user?.user?.userId
    );
    if (!currentTeam) {
      return null;
    }
    let maxPlayersCanBuy = resolveMaxPlayersPerTeam({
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
      maxPicksPerTeam: maxPlayersCanBuy,
      minimumBid: currentAuction.minimumBid,
    });
    const playersBought = wallet.nonCaptainBought;
    const playersToBeBought = wallet.picksRemaining;
    const currentWalletBalance = wallet.purseLeft;
    const minPurseForOpenPicks = wallet.minPurseForOpenPicks;
    let allowedToSpend = maxAffordableBidForTeam({
      balance: currentWalletBalance,
      nonCaptainBought: playersBought,
      maxPicksPerTeam: maxPlayersCanBuy,
      minimumBid: currentAuction.minimumBid,
    });
    const floorActive = Boolean(selectedPlayer);
    const cannotAffordFloorAsk =
      floorActive &&
      teamCannotAffordAsk({
        balance: currentWalletBalance,
        nonCaptainBought: playersBought,
        maxPicksPerTeam: maxPlayersCanBuy,
        minimumBid: currentAuction.minimumBid,
        askBid: currentBid,
        stepPrice: currentAuction.stepPrice,
      });
    const reserveForFutureMins =
      Math.max(playersToBeBought - 1, 0) * (Number(currentAuction.minimumBid) || 0);

    return (
        <div className="current-bid-details-container">
            <Grid container spacing={2}>
                <Grid xs={4}>
                    <div className="number-card number-card-content1">
                        <h3 className="number-card-number">{convertNumbers(currentWalletBalance)}</h3>
                        <div className="number-card-divider"></div>
                        <div className="number-card-dollars">Purse left (after spend)</div>
                    </div>
                </Grid>
                <Grid xs={4}>
                    <div className="number-card number-card-content1">
                        <h3 className="number-card-number">{playersToBeBought}</h3>
                        <div className="number-card-divider"></div>
                        <div className="number-card-dollars">Players To Be Bought</div>
                    </div>
                </Grid>
                <Grid xs={4}>
                    <div className="number-card number-card-content1">
                        <h3 className="number-card-number">{playersBought}</h3>
                        <div className="number-card-divider"></div>
                        <div className="number-card-dollars">Auction picks bought</div>
                    </div>
                </Grid>
            </Grid>
            
            <div className="number-card-divider" style={{margin: '24px 0'}}></div>

            {playersToBeBought > 0 && (
              <Grid container spacing={2} style={{ marginBottom: 24 }}>
                <Grid xs={12}>
                  <div className="number-card number-card-content1">
                    <h3 className="number-card-number">
                      {convertNumbers(minPurseForOpenPicks)}
                    </h3>
                    <div className="number-card-divider"></div>
                    <div className="number-card-dollars">
                      {`Min purse for ${playersToBeBought} open pick(s) at ${convertNumbers(currentAuction.minimumBid)} each`}
                    </div>
                  </div>
                </Grid>
                {wallet.shortfallVsMinCompletion > 0 && (
                  <Grid xs={12}>
                    <div className="number-card number-card-content2">
                      <h3
                        className="number-card-number"
                        style={{ fontSize: "1rem", lineHeight: 1.4 }}
                      >
                        {`Purse left ${convertNumbers(currentWalletBalance)} is ${convertNumbers(wallet.shortfallVsMinCompletion)} below that minimum — squad cannot finish at base price unless prices drop or a pick is reverted.`}
                      </h3>
                    </div>
                  </Grid>
                )}
              </Grid>
            )}
            
            <Grid container spacing={2}>
                <Grid xs={6}>
                    <div className="number-card number-card-content1">
                        <h3 className="number-card-number">{currentWalletBalance === 0 ? 0 : convertNumbers(allowedToSpend)}</h3>
                        <div className="number-card-divider"></div>
                        <div className="number-card-dollars">Max offer now (after reserve)</div>
                    </div>
                </Grid>
                <Grid xs={6}>
                    <div className="number-card number-card-content1">
                        <h3 className="number-card-number">
                          {floorActive ? convertNumbers(currentBid) : "—"}
                        </h3>
                        <div className="number-card-divider"></div>
                        <div className="number-card-dollars">Current Player Bid</div>
                    </div>
                </Grid>
                {cannotAffordFloorAsk && 
                <Grid xs={12}>
                    <div className="number-card number-card-content2">
                        <h3 className="number-card-number" style={{ fontSize: "1rem", lineHeight: 1.4 }}>
                          {playersToBeBought > 1 && reserveForFutureMins > 0
                            ? `${convertNumbers(reserveForFutureMins)} reserved for your other ${playersToBeBought - 1} open slot(s) at ${convertNumbers(currentAuction.minimumBid)} minimum each. Max offer now: ${convertNumbers(allowedToSpend)} — current ask ${convertNumbers(currentBid)}${currentAuction.stepPrice ? ` (next step ${convertNumbers(Number(currentBid) + Number(currentAuction.stepPrice))})` : ""}.`
                            : `At this ask, your remaining budget does not support the next increment (${convertNumbers(Number(currentBid) + Number(currentAuction.stepPrice))}).`}
                        </h3>
                    </div>
                </Grid>}
            </Grid>
            
            <div className="number-card-divider" style={{margin: '24px 0'}}></div>
            
            <Grid container spacing={2}>
                <Grid xs={12}>
                    <div className="number-card number-card-content1">
                        <h3 className="number-card-number">{convertNumbers(resolvedWalletBalance)}</h3>
                        <div className="number-card-divider"></div>
                        <div className="number-card-dollars">Initial Wallet Balance</div>
                    </div>
                </Grid>
            </Grid>
        </div>
    )
}

export default memo(CurrentBidDetails);