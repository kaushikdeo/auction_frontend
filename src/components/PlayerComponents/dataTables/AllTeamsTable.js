import React, { useEffect, useState } from 'react';
import './playerSoldTableStyle.scss';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import { Button } from "@mui/material";
import { StyledTableRow, StyledTableCell } from '../../Common/StylizedTableRow';
import { convertNumbers } from '../../../utils/utility';
import {
  resolveMaxPlayersPerTeam,
  resolveTeamWalletBalance,
  teamWalletSummary,
} from '../../../utils/auctionRulesPreview';

const AllTeamsTable = ({soldPlayers, allTeamPlayerData, currentAuction}) => {
const [searchInput, setSearchInput] = useState('');
const [fetchedSoldPlayers, setFetchedSoldPlayers] = useState(soldPlayers);
// let reduced = fetchedSoldPlayers.reduce((r, a) => {
//     r[a.team.teamName] = r[a.team.teamName] || [];
//     r[a.team.teamName].push(a);
//     return r;
// }, Object.create(null));
// let allKeys = Object.keys(reduced);
// let allTeamArrays = allKeys.map(t => {
//     return {
//         teamName: t,
//         teamMates: reduced[t].length - 1,
//     }
// })

// TODO: NEW LOGIC
  const maxPicksPerTeam = resolveMaxPlayersPerTeam({
    poolSize: currentAuction?.players?.length,
    teamCount: currentAuction?.teams?.length,
    maxPlayersPerTeam: currentAuction?.maxPlayersPerTeam,
  });
  const minimumBid = currentAuction?.minimumBid ?? 0;

  let allTeamArrays = allTeamPlayerData.map((tl) => {
    const resolvedWalletBalance = resolveTeamWalletBalance(tl, currentAuction);
    const summary = teamWalletSummary({
      resolvedWalletBalance,
      teamPlayers: tl?.teamPlayers,
      maxPicksPerTeam,
      minimumBid,
    });
    return {
      teamName: tl?.team?.teamName,
      auctionPicks: summary.nonCaptainBought,
      balance: summary.spent,
      purseLeft: summary.purseLeft,
      minPurseForOpenPicks: summary.minPurseForOpenPicks,
      shortfall: summary.shortfallVsMinCompletion,
    };
  });
// TODO: NEW LOGIC

  useEffect(() => {
        let filtered = soldPlayers.filter(ele => ele.player.firstName?.toLowerCase().includes(searchInput.toLowerCase()))
        setFetchedSoldPlayers(filtered);
  }, [searchInput])
    return (
    <TableContainer component={Paper}>
      <Table size="medium" aria-label="a dense table">
        <TableHead>
          <TableRow>
            <StyledTableCell style={{fontSize: 12}}><b>{`Team Name (${allTeamArrays.length})`}</b></StyledTableCell>
            <StyledTableCell style={{fontSize: 12}}><b>{`Total Spent`}</b></StyledTableCell>
            <StyledTableCell style={{fontSize: 12}}><b>Purse left</b></StyledTableCell>
            <StyledTableCell style={{fontSize: 12}}><b>Min purse for open picks</b></StyledTableCell>
            <StyledTableCell style={{fontSize: 12}} align="right"><b>Auction picks</b></StyledTableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {allTeamArrays.map((row) => {
            console.log("ALLTEAMSDATA", row)
            return (
            <StyledTableRow
              key={row.teamName}
              sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
            >
              <StyledTableCell style={{fontSize: 12}} component="th" scope="row">
                {row.teamName}
              </StyledTableCell>
              <StyledTableCell style={{fontSize: 12}} align="center">{convertNumbers(row.balance)}</StyledTableCell>
              <StyledTableCell
                style={{
                  fontSize: 12,
                  color: row.shortfall > 0 ? "#f87171" : undefined,
                }}
                align="center"
              >
                {convertNumbers(row.purseLeft)}
                {row.shortfall > 0
                  ? ` (${convertNumbers(row.shortfall)} short vs min ${convertNumbers(row.minPurseForOpenPicks)})`
                  : ""}
              </StyledTableCell>
              <StyledTableCell style={{fontSize: 12}} align="center">
                {row.minPurseForOpenPicks > 0
                  ? convertNumbers(row.minPurseForOpenPicks)
                  : "—"}
              </StyledTableCell>
              <StyledTableCell style={{fontSize: 12}} align="center">{row.auctionPicks}</StyledTableCell>
            </StyledTableRow>
          )})}
        </TableBody>
      </Table>
    </TableContainer>
    )
}

export default AllTeamsTable;