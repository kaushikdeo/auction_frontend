import React, { useState, useEffect, memo } from "react";
import "./singleAuction.scss";
import SideBar from "../Sidebar/Sidebar";
import NavBar from "../Navbar/Navbar";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { useQuery, useMutation, useSubscription } from "@apollo/client";
import AuctionDetails from "../AuctionDetails/AuctionDetails";
import RandomSelectButton from "../RandomSelectButton/RandomSelectButton";
import PlayersWidget from "../BucketPlayersTable/PlayersWidget";
import { useParams } from "react-router-dom";
import { GET_SINGLE_AUCTION } from "../../../graphql/queries/auctionQueries";
import Button from "@mui/material/Button";
import AuctionPlayerDrawer from "../../Dashbaord/AuctionPlayerDrawer";
import { toast } from 'react-toastify';
import {
  HANDLE_BID_FOR_PLAYER,
  HANDLE_BUY_PLAYER,
  HANDLE_PLAYER_SELECT,
  HANDLE_RESET_BUY_PLAYER,
  HANDLE_SHIFT_PLAYER_TO_UNALLOCATED_BUCKET,
} from "../../../graphql/mutations/auctionMutations";
import {
  HANDLE_MOVE_PLAYER_TO_UNALLOCATED,
  HANDLE_PLAYER_BUY_FEED,
  HANDLE_PLAYER_SELECT_SUBSCRIPTION,
} from "../../../graphql/subscriptions/auctionSubscriptions";
import dayjs from "dayjs";
import {
  resolveMaxPlayersPerTeam,
  resolveTeamWalletBalance,
  teamCannotAffordAsk,
  teamWalletSummary,
} from "../../../utils/auctionRulesPreview";
import {
  makeRoundRobinPairings,
  makeSingleEliminationParing,
} from "../../mobileScreens/roundrobinAlgo";
import LoadingPage from "../../UtilityComponents/LoadingPage";
import { enrichPlayerFromAuctionPool } from "../../../utils/enrichAuctionPlayer";

const SingleAuction = () => {
  const params = useParams();
  console.log("PARAMS", params);
  const {
    data: selectedPlayerSubData,
    loading: selectedPlayerSubLoading,
    error: selectedPlayerSubError,
  } = useSubscription(HANDLE_PLAYER_SELECT_SUBSCRIPTION);
  const { data: buyFeedData } = useSubscription(HANDLE_PLAYER_BUY_FEED);
  const { data: moveToUnallocatedFeedData } = useSubscription(
    HANDLE_MOVE_PLAYER_TO_UNALLOCATED
  );
  const [
    handlePlayerSelectMutation,
    {
      data: playerSelectData,
      loading: playerSelectLoading,
      error: playerSelectError,
    },
  ] = useMutation(HANDLE_PLAYER_SELECT);
  const [
    handlePlayerIncreaseBidMutation,
    {
      data: handlePlayerIncreaseBidData,
      loading: handlePlayerIncreaseBidLoading,
      error: handlePlayerIncreaseBidError,
    },
  ] = useMutation(HANDLE_BID_FOR_PLAYER);
  const [
    handlePlayerShiftToUnAllocatedMutation,
    {
      data: handlePlayerShiftToUnAllocatedData,
      loading: handlePlayerShiftToUnAllocatedLoading,
      error: handlePlayerShiftToUnAllocatedError,
    },
  ] = useMutation(HANDLE_SHIFT_PLAYER_TO_UNALLOCATED_BUCKET);
  const [
    handleBuyPlayer,
    { data: playerBuyData, loading: playerBuyLoading, error: playerBuyError },
  ] = useMutation(HANDLE_BUY_PLAYER);
  const [
    handleRevertBuyMutation,
    {
      data: handleRevertBuyMutationData,
      loading: handleRevertBuyMutationLoading,
      error: handleRevertBuyMutationError,
    },
  ] = useMutation(HANDLE_RESET_BUY_PLAYER);
  const { loading, error, data, refetch } = useQuery(GET_SINGLE_AUCTION, {
    variables: { auctionId: params.auctionId },
  });
  const [scheduledMatches, setScheduledMatches] = useState();
  const [teamCalc, setTeamCalc] = useState([]);
  const [open, setOpen] = useState(false);
  const [currentAuction, setCurrentAuction] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [drawerSelectedPlayer, setDrawerSelectedPlayer] = useState(null);
  const [currentBid, setCurrentBid] = useState(null);
  const [boughtPlayers, setBoughtPlayers] = useState([]);
  const [isSelling, setIsSelling] = useState(false);
  const [biddablePlayers, setBiddablePlayers] = useState([]);
  const [isRandomSelection, setIsRandomSelection] = useState(true);

  useEffect(() => {
    if (
      handleRevertBuyMutationData &&
      !handleRevertBuyMutationLoading &&
      !selectedPlayerSubError
    ) {
      console.log(
        "selectedPlayerSubDataselectedPlayerSubDataselectedPlayerSubData",
        handleRevertBuyMutationData
      );
    }
  }, [
    handleRevertBuyMutationData,
    handleRevertBuyMutationLoading,
    handleRevertBuyMutationError,
  ]);

  useEffect(() => {
    if (
      selectedPlayerSubData &&
      selectedPlayerSubData.auctionFeed &&
      !selectedPlayerSubLoading &&
      !selectedPlayerSubError &&
      currentAuction &&
      selectedPlayerSubData.auctionFeed.auctionId === currentAuction.auctionId
    ) {
      console.log(
        "selectedPlayerSubDataselectedPlayerSubDataselectedPlayerSubData",
        selectedPlayerSubData.auctionFeed
      );
      
      // Handle both selecting a player and clearing selection
      if (selectedPlayerSubData.auctionFeed.user === null) {
        // Clear selected player
        setSelectedPlayer(null);
      } else {
        setSelectedPlayer(
          enrichPlayerFromAuctionPool(
            selectedPlayerSubData.auctionFeed.user,
            currentAuction
          )
        );
        setCurrentBid(currentAuction.minimumBid);
      }
    }
  }, [selectedPlayerSubData, selectedPlayerSubLoading, selectedPlayerSubError, currentAuction]);

  useEffect(() => {
    const feed = buyFeedData?.buyFeed;
    if (feed?.auctionId && currentAuction?.auctionId === feed.auctionId) {
      setSelectedPlayer(null);
      setCurrentBid(currentAuction.minimumBid);
    }
  }, [buyFeedData, currentAuction?.auctionId, currentAuction?.minimumBid]);

  useEffect(() => {
    if (moveToUnallocatedFeedData?.playerMovedToUnallocatedFeed) {
      setSelectedPlayer(null);
      if (currentAuction?.minimumBid != null) {
        setCurrentBid(currentAuction.minimumBid);
      }
      refetch();
    }
  }, [moveToUnallocatedFeedData, currentAuction?.minimumBid]);

  useEffect(() => {
    if (
      !loading &&
      !error &&
      data &&
      data.getAuction &&
      data.getAuction.auctionId
    ) {
      console.log(
        "AUCTIONJHXSJHB",
        data.getAuction.auctionDetails.auctionTeams
      );
      const auction = data.getAuction;
      let addedPlayers = [];
      if (
        auction?.auctionDetails?.auctionTeams &&
        auction.auctionDetails.auctionTeams.length
      ) {
        auction.auctionDetails.auctionTeams.map((team) => {
          team.teamPlayers.map((tp) => {
            addedPlayers.push(tp.player.userId);
          });
        });
      }
      setBoughtPlayers(addedPlayers);
      setCurrentAuction(auction);

      if (auction.selectedPlayer) {
        setSelectedPlayer(
          enrichPlayerFromAuctionPool(auction.selectedPlayer, auction)
        );
        setCurrentBid(auction.currentPlayerBid || auction.minimumBid);
      } else {
        setSelectedPlayer(null);
        setCurrentBid(auction.minimumBid);
      }
    }
  }, [data, error, loading]);

  const generateSchedule = () => {
    let teamSchedule = makeSingleEliminationParing(
      currentAuction.teams.map((t) => t.teamId)
    );
    // let teamSchedule = makeRoundRobinPairings(currentAuction.teams.map(t => t.teamId));
    console.log("teamSchedule", teamSchedule);
    setScheduledMatches(teamSchedule);
  };

  const renderMatchSchedule = () => {
    return scheduledMatches.map((sm) => {
      console.log("asjxnsjnxsjxnjsGGGGG");
      return (
        <div style={{ display: "flex", flex: 1 }}>
          <div style={{ display: "flex", flex: 2, justifyContent: "center" }}>
            {currentAuction.teams.find((e) => e.teamId === sm[0])?.teamName
              ? currentAuction.teams.find((e) => e.teamId === sm[0])?.teamName
              : "BYE"}
          </div>
          <div style={{ display: "flex", flex: 2, justifyContent: "center" }}>
            VS
          </div>
          <div style={{ display: "flex", flex: 2, justifyContent: "center" }}>
            {currentAuction.teams.find((e) => e.teamId === sm[1])?.teamName
              ? currentAuction.teams.find((e) => e.teamId === sm[1])?.teamName
              : "BYE"}
          </div>
        </div>
      );
    });
  };

  const handleConfirmAuctionPlayer = async ({
    playerId,
    currentBid,
    currentTeam,
  }) => {
    // FIX 6: Prevent double submission
    if (isSelling) {
      console.log("Sale already in progress");
      return;
    }
    
    setIsSelling(true);
    
    try {
      const result = await handleBuyPlayer({
        variables: {
          playerId,
          teamId: currentTeam,
          bidAmount: currentBid,
          auctionId: currentAuction.auctionId,
        },
      });
      
      if (!result.data?.handleBuyPlayer) {
        throw new Error("Player sale failed - no response from server");
      }
      
      console.log("Player sold successfully", {
        playerId, 
        currentBid, 
        currentTeam
      });
      
      // Only clear state on success
      setSelectedPlayer(null);
      await refetch();
      
      toast.success("Player sold successfully!", {
        position: "top-center",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
      });
      
    } catch (error) {
      console.error("Failed to sell player:", error);
      
      const errorMessage = error.graphQLErrors?.[0]?.message || 
                          error.networkError?.message || 
                          "Failed to sell player. Please try again.";
      
      toast.error(errorMessage, {
        position: "top-center",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
      });
      
      // Don't clear state on error
    } finally {
      setIsSelling(false);
    }
  };

  const showDrawer = () => {
    console.log("asdnaslkxmaklsmx");
    setOpen(true);
  };

  const shiftPlayerToUnallocatedTable = async () => {
    console.log(
      "asjnxakjsnxas",
      selectedPlayer.userId,
      currentAuction.auctionId
    );
    await handlePlayerShiftToUnAllocatedMutation({
      variables: {
        playerId: selectedPlayer.userId,
        auctionId: currentAuction.auctionId,
      },
    });
    setSelectedPlayer(null);
    setCurrentBid(currentAuction.minimumBid);
    refetch();
  };

  const selectPlayer = async (userData) => {
    if (!userData?.playerId) {
      toast.warning("No player available to select.", { position: "top-center" });
      return;
    }
    const fromPool = currentAuction.players.find(
      (p) => p.userId === userData.playerId
    );
    if (fromPool) {
      setSelectedPlayer(fromPool);
      setCurrentBid(currentAuction.minimumBid);
    }
    try {
      const result = await handlePlayerSelectMutation({
        variables: {
          playerId: userData.playerId,
          auctionId: currentAuction.auctionId,
        },
      });
      const picked = result?.data?.handlePlayerSelect;
      if (picked?.userId) {
        setSelectedPlayer(
          enrichPlayerFromAuctionPool(picked, currentAuction)
        );
        setCurrentBid(currentAuction.minimumBid);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to select player.");
      if (!fromPool) {
        setSelectedPlayer(null);
      }
    }
  };

  const handleDrawerSelectedPlayer = (player) => {
    const poolPlayer = currentAuction.players.find(
      (p) => p.userId === player.playerId
    );
    setDrawerSelectedPlayer(poolPlayer || player);
    showDrawer();
  };

  const onClose = () => {
    setOpen(false);
  };

  const handleRevertBuy = async (playerId, teamId) => {
    console.log("boom", playerId, teamId);
    await handleRevertBuyMutation({
      variables: {
        playerId,
        teamId,
        auctionId: currentAuction.auctionId,
      },
    });
    console.log(playerId, teamId, currentAuction.auctionId);
    refetch();
  };

  const downloadAuctionDetails = () => {
    if (currentAuction) {
      console.log("curremnt", currentAuction);
      let headers = [
        { header: "Player Name", key: "playerName", width: 40, height: 7 },
        { header: "Player Type", key: "playerType", width: 40, height: 7 },
        { header: "Auctioned For", key: "auctionFor", width: 40, height: 7 },
        { header: "Team Name", key: "teamName", width: 40, height: 7 },
      ];
      let rowsData = [];
      currentAuction?.auctionDetails?.auctionTeams.map((team) => {
        let teamName = team.team.teamName;
        team.teamPlayers.map((player) => {
          rowsData.push({
            playerName: `${player.player.firstName} ${player.player.lastName} ${
              player.soldFor === 0 ? "(C)" : ""
            }`,
            teamName,
            playerType: player.player.playerType,
            auctionFor: player.soldFor,
          });
        });
      });
      console.log("rowsDatarowsData", rowsData);
      const workBook = new ExcelJS.Workbook();
      workBook.creator = "Auctions App";
      const workSheet = workBook.addWorksheet("AuctionData", {
        properties: { tabColor: { argb: "FF00FF00" } },
        views: [{ showGridLines: true }],
      });
      workSheet.columns = headers;
      workSheet.addRows(rowsData);
      workSheet.getRow(1).font = { size: 20, bold: true };

      const ext = ".xlsx";
      const fileType = "application/vnd.ms-excel";
      workBook.xlsx.writeBuffer().then((buffer) => {
        const blobn = new Blob([buffer], {
          type: "vdn.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8",
        });
        const fileName = `${currentAuction.auctionName}-${dayjs(
          new Date()
        ).format("DD/MM/YYY_HH:mm:ss")}.xlsx`;
        saveAs(blobn, fileName);
      });
    }
  };

  useEffect(() => {
    let allTeamsData = currentAuction?.auctionDetails?.auctionTeams;
    if (allTeamsData && allTeamsData.length) {
      const floorActive = Boolean(selectedPlayer);
      const askBid = floorActive
        ? currentBid
        : currentAuction.minimumBid;
      let teamsD = allTeamsData.map((team) => {
        let maxPlayersCanBuy = resolveMaxPlayersPerTeam({
          poolSize: currentAuction.players?.length,
          teamCount: currentAuction.teams?.length,
          maxPlayersPerTeam: currentAuction.maxPlayersPerTeam,
        });
        const resolvedWalletBalance = resolveTeamWalletBalance(team, currentAuction);
        const wallet = teamWalletSummary({
          resolvedWalletBalance,
          teamPlayers: team.teamPlayers,
          maxPicksPerTeam: maxPlayersCanBuy,
          minimumBid: currentAuction.minimumBid,
        });
        const amountSpent = wallet.spent;
        const nonCaptainBought = wallet.nonCaptainBought;
        const squadFull = nonCaptainBought >= maxPlayersCanBuy;
        const balance = wallet.purseLeft;
        const cannotAffordAsk =
          floorActive &&
          teamCannotAffordAsk({
            balance,
            nonCaptainBought,
            maxPicksPerTeam: maxPlayersCanBuy,
            minimumBid: currentAuction.minimumBid,
            askBid,
            stepPrice: currentAuction.stepPrice,
          });
        const cannotAffordHammer =
          floorActive &&
          teamCannotAffordAsk({
            balance,
            nonCaptainBought,
            maxPicksPerTeam: maxPlayersCanBuy,
            minimumBid: currentAuction.minimumBid,
            askBid,
            stepPrice: currentAuction.stepPrice,
            forHammerSell: true,
          });
        return {
          teamId: team.team.teamId,
          teamName: team.team.teamName,
          players: {
            playersBought: team.teamPlayers.length,
            amountSpent,
            canBuy: squadFull || cannotAffordAsk ? false : true,
            canSellAtCurrentBid:
              !floorActive
                ? !squadFull && wallet.purseLeft > 0
                : !(squadFull || cannotAffordHammer),
            isAllowedToBuyForThisBid:
              !floorActive
                ? !squadFull && wallet.purseLeft > 0
                : !(squadFull || cannotAffordAsk),
            isBalanceZero: wallet.purseLeft <= 0,
          },
        };
      });
      console.log("teamsDteamsDteamsD", teamsD);
      setTeamCalc(teamsD);
    }
    console.log("ALL TEAMS DATA", allTeamsData);
  }, [currentBid, currentAuction, selectedPlayer]);
  return (
    <div className="home auction-live-floor">
      {currentAuction ? (
        <>
          <AuctionPlayerDrawer
            drawerSelectedPlayer={drawerSelectedPlayer}
            showStats={currentAuction?.showPlayerStats}
            onClose={onClose}
            open={open}
          />
          <SideBar />
          <div className="homeContainer">
            <NavBar />
            <div className="widgets">
              <PlayersWidget
                isRandomSelection={isRandomSelection}
                setIsRandomSelection={setIsRandomSelection}
                teamCalc={teamCalc}
                handleRevertBuy={handleRevertBuy}
                shiftPlayerToUnallocatedTable={shiftPlayerToUnallocatedTable}
                minBid={currentAuction.minimumBid}
                handleConfirmAuctionPlayer={handleConfirmAuctionPlayer}
                showDrawer={showDrawer}
                currentBid={currentBid}
                setCurrentBid={setCurrentBid}
                handlePlayerIncreaseBidMutation={
                  handlePlayerIncreaseBidMutation
                }
                currentAuction={currentAuction}
                selectPlayer={selectPlayer}
                setSelectedPlayer={setSelectedPlayer}
                selectedPlayer={selectedPlayer}
                setDrawerSelectedPlayer={setDrawerSelectedPlayer}
              />
              {isRandomSelection && (
                <RandomSelectButton
                  boughtPlayers={boughtPlayers}
                  selectPlayer={selectPlayer}
                  currentAuction={currentAuction}
                />
              )}
              <AuctionDetails
                selectPlayer={selectPlayer}
                isRandomSelection={isRandomSelection}
                boughtPlayers={boughtPlayers}
                currentAuction={currentAuction}
                showDrawer={showDrawer}
                handleDrawerSelectedPlayer={handleDrawerSelectedPlayer}
                handleRevertBuy={handleRevertBuy}
              />
              {/* <BucketPlayerTable /> */}
              <Button variant="outlined" onClick={downloadAuctionDetails}>
                Export Auction Details
              </Button>
              {currentAuction?.teams && (
                <Button variant="outlined" onClick={generateSchedule}>
                  Generate Match Schedule
                </Button>
              )}
              {scheduledMatches &&
                scheduledMatches.length &&
                renderMatchSchedule()}
            </div>
          </div>
        </>
      ) : (
        <LoadingPage />
      )}
    </div>
  );
};

export default memo(SingleAuction);
