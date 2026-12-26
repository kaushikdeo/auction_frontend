import React from "react";
import './teamsTable.scss';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import {CAPTAIN} from '../../../Constants/index.js'
import ExpandableTable from "../../UtilityComponents/ExpandableTable";
import {
  resolveMaxPlayersPerTeam,
  resolveTeamWalletBalance,
  teamWalletSummary,
} from "../../../utils/auctionRulesPreview";

const TeamsTable = ({handleRevertBuy, teamCalc, currentBid, selectedPlayer, currentAuction}) => {
  const maxPicksPerTeam = resolveMaxPlayersPerTeam({
    poolSize: currentAuction?.players?.length,
    teamCount: currentAuction?.teams?.length,
    maxPlayersPerTeam: currentAuction?.maxPlayersPerTeam,
  });
  const minimumBid = currentAuction?.minimumBid ?? 0;

  let rows = currentAuction.auctionDetails.auctionTeams.map(team => {
    let captainData = team.teamPlayers.find(e => e.role.includes("Captain"))
    const resolvedWalletBalance = resolveTeamWalletBalance(team, currentAuction);
    const wallet = teamWalletSummary({
      resolvedWalletBalance,
      teamPlayers: team.teamPlayers,
      maxPicksPerTeam,
      minimumBid,
    });
    return { 
      teamId: team.team.teamId, 
      teamName: team.team.teamName, 
      captainName: `${captainData.player.firstName} ${captainData.player.lastName}`, 
      playersBought: team.teamPlayers.length - 1, 
      balanceAmount: wallet.purseLeft, 
      amountSpent: wallet.spent, 
      allocatedFunds: wallet.resolvedWalletBalance,
      players: team.teamPlayers.map(player => {
        console.log("askxjnaksjnxttttt", player);
        return {
          playerId: player.player.userId,
          playerName: `${player.player.firstName} ${player.player.lastName} ${!player.soldFor ? '(C)' : ''}`,
          boughtFor: player.soldFor,
        }
      })
    }
  })
  return (
    <div className="teamsTableWrapper auction-mui-table">
      <ExpandableTable handleRevertBuy={handleRevertBuy} teamCalc={teamCalc} intialRows={rows} currentAuction={currentAuction} currentBid={currentBid} selectedPlayer={selectedPlayer}/>
    </div>
  )
}

export default TeamsTable