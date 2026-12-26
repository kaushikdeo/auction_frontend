import React, { useEffect, useState } from "react";
import "./bucketplayertable.scss";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import { Avatar, Button } from "@mui/material";
import { convertNumbers } from "../../../utils/utility";
import { Input, Skeleton } from "antd";
import { CloseOutlined, UserOutlined } from '@ant-design/icons';

const BoughtPlayersTable = ({ currentAuction, handleRevertBuy }) => {
  const [initialTablePlayers, setInitialTablePlayers] = useState([]);
  const [tablePlayersData, setTablePlayersData] = useState([]);
  useEffect(() => {
    let tableData = [];
    currentAuction.auctionDetails.auctionTeams.map((team) => {
      team.teamPlayers.map((player) => {
        console.log("asjxbxbbbx", player.soldFor);
        let ii = {
          teamId: team.team.teamId,
          teamName: team.team.teamName,
          playerId: player.player.userId,
          playerName: `${player.player.firstName} ${player.player.lastName}`,
          soldFor: player.soldFor,
        };
        tableData.push(ii);
      });
      setTablePlayersData(tableData);
      setInitialTablePlayers(tableData);
    });
  }, [currentAuction]);

  const onSearchChange = (e) => {
    if (e.target.value.length) {
      let filtered = initialTablePlayers.filter((ele) =>
        ele.playerName?.toLowerCase().includes(e.target.value.toLowerCase())
      );
      console.log("SERAKDJCN", filtered);
      setTablePlayersData(filtered);
    } else {
      setTablePlayersData(initialTablePlayers);
    }
  };

  if (tablePlayersData && tablePlayersData.length) {
    return (
      <div>
        <span className="title">{`Players Sold (${tablePlayersData.length})`}</span>
        <Input prefix={<UserOutlined style={{ color: '#a1a1aa' }} />} className="searchInputStyle" placeholder="Search" onChange={onSearchChange} />
        <div style={{ overflowY: "scroll" }} className="playertableContainer auction-mui-table">
          <TableContainer component={Paper}>
            <Table
              stickyHeader
              sx={{ minWidth: '100%' }}
              aria-label="simple table"
            >
              <TableHead>
                <TableRow>
                  <TableCell style={{ fontSize: 17 }}>
                    <h4>
                      <b>Player Name</b>
                    </h4>
                  </TableCell>
                  <TableCell style={{ fontSize: 17 }} align="left">
                    <h4>
                      <b>Team Name</b>
                    </h4>
                  </TableCell>
                  <TableCell style={{ fontSize: 17 }} align="left">
                    <h4>
                      <b>Purchase Price</b>
                    </h4>
                  </TableCell>
                  {handleRevertBuy ? (
                    <TableCell style={{ fontSize: 17 }} align="right">
                      <h4>
                        <b>Action</b>
                      </h4>
                    </TableCell>
                  ) : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {tablePlayersData.map((row) => (
                  <TableRow
                    key={`${row.teamId}-${row.playerId}`}
                    sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                  >
                    <TableCell
                      style={{ fontSize: 17 }}
                      className="tableCellStyle"
                      align="left"
                    >
                      {row.playerName}
                    </TableCell>
                    <TableCell
                      style={{ fontSize: 17 }}
                      className="tableCellStyle"
                      align="left"
                    >
                      {row.teamName}
                    </TableCell>
                    <TableCell
                      style={{ fontSize: 17 }}
                      className="tableCellStyle"
                      align="left"
                    >
                      {convertNumbers(row.soldFor)}
                    </TableCell>
                    {handleRevertBuy ? (
                      <TableCell className="tableCellStyle" align="right">
                        {row.soldFor !== 0 ? (
                          <Button
                            variant="contained"
                            size="small"
                            onClick={() =>
                              handleRevertBuy(row.playerId, row.teamId)
                            }
                          >
                            Revert Buy
                          </Button>
                        ) : null}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      </div>
    );
  } else {
    return (
      <div>
        <span className="title">{`Players Sold (${tablePlayersData.length})`}</span>
        <Input prefix={<UserOutlined style={{ color: '#a1a1aa' }} />} className="searchInputStyle" placeholder="Search" onChange={onSearchChange} allowClear/>
      </div>
    );
  }
};

export default BoughtPlayersTable;
