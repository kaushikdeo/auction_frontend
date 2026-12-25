import React, { useEffect, useRef, useState, memo } from "react";
import { useQuery, useSubscription } from "@apollo/client";
import { useParams } from "react-router-dom";
import { toast } from 'react-toastify';
import BucketPlayerTable from "../pages/BucketPlayersTable/BucketPlayerTable";
import { GET_SINGLE_AUCTION_FOR_PLAYER } from "../../graphql/queries/auctionQueries";
import Grid from "@mui/material/Unstable_Grid2"; // Grid version 2
import { styled } from '@mui/material/styles';
import Paper from '@mui/material/Paper';
import TeamsTable from "../pages/TeamsTable/TeamsTable";
import AuctionPlayerDrawer from "../Dashbaord/AuctionPlayerDrawer";
import SideBar from "../pages/Sidebar/Sidebar";
import NavBar from "../pages/Navbar/Navbar";
import PlayerAuctionDetails from "../pages/AuctionDetails/PlayerAuctionDetails/PlayerAuctionDetails";
import "./newPlayerSingleAuction.scss";
// import AuctionDetailsStrip from "./AuctionDetailsStrip";
import AuctionDetailsStrip from "./AuctionDetailsStrip";
import PlayerProfileCard from "../playerProfile/PlayerProfile";
import CurrentBidDetails from "./CurrentBidDetails";
import { HANDLE_BID_FEED, HANDLE_MOVE_PLAYER_TO_UNALLOCATED, HANDLE_PLAYER_BUY_FEED, HANDLE_PLAYER_SELECT_SUBSCRIPTION, PLAYER_RESET_FEED } from "../../graphql/subscriptions/auctionSubscriptions";
import TableTabs from "../UtilityComponents/TableTabs";
import LoadingPage from "../UtilityComponents/LoadingPage";
import { enrichPlayerFromAuctionPool } from "../../utils/enrichAuctionPlayer";

const PlayerSingleAuction = () => {
  const params = useParams();
  console.log("PARAMS", params);
  const [currentAuction, setCurrentAuction] = useState(null);
  const [drawerSelectedPlayer, setDrawerSelectedPlayer] = useState(null);
  const [open, setOpen] = useState(false);
  const [currentBid, setCurrentBid] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [soldPlayers, setSoldPlayers] = useState([]);
  const [allTeamPlayerData, setAllTeamPlayerData] = useState();
  const [playerBucketCount, setPlayerBucketCount] = useState(0);
  const [unallocatedPlayerBucketCount, setUnallocatedPlayerBucket] = useState(0);
  const [playerSoldBucketCount, setPlayerSoldBucketCount] = useState(0);
  // player selected for bid
  const auctionRef = useRef(null);
  useSubscription(HANDLE_PLAYER_SELECT_SUBSCRIPTION, {
    onData: ({ data: subData }) => {
      const feed = subData?.data?.auctionFeed;
      if (!feed || feed.auctionId !== params.auctionId) return;

      if (feed.user == null) {
        setSelectedPlayer(null);
        setCurrentBid(auctionRef.current?.minimumBid ?? 0);
        return;
      }

      setSelectedPlayer(
        enrichPlayerFromAuctionPool(feed.user, auctionRef.current)
      );
      setCurrentBid(auctionRef.current?.minimumBid ?? 0);
      toast.info("NEW PLAYER SELECTED FOR BIDDING", {
        position: "top-center",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme: "colored",
      });
    },
  });
  // bid update for a selected player
  const { data: bidFeedData, loading: bidFeedLoading, error: bidFeedError } = useSubscription(HANDLE_BID_FEED);
  // player bought update
  const { data: buyFeedData, loading: buyFeedLoading, error: buyFeedError } = useSubscription(HANDLE_PLAYER_BUY_FEED);
  const { data: moveToUnAllocatedFeedData, loading: moveToUnAllocatedFeedLoading, error: moveToUnAllocatedFeedError } = useSubscription(HANDLE_MOVE_PLAYER_TO_UNALLOCATED);
  const { data: playerResetFeedData, loading: playerResetFeedLoading, error: playerResetFeedDataError } = useSubscription(PLAYER_RESET_FEED);
  // auction data for current logged in player
  const { loading, error, data, refetch } = useQuery(
    GET_SINGLE_AUCTION_FOR_PLAYER,
    { variables: { auctionId: params.auctionId } }
  );

  const onClose = () => {
    setOpen(false);
  };

  useEffect(() => {
    console.log("TESRTINF UNALOCATED", moveToUnAllocatedFeedData);
    if (moveToUnAllocatedFeedData && moveToUnAllocatedFeedData.playerMovedToUnallocatedFeed && !moveToUnAllocatedFeedLoading && !moveToUnAllocatedFeedError) {
      refetch();
      setSelectedPlayer(null)
      setCurrentBid(currentAuction?.minimumBid)
    }
  }, [moveToUnAllocatedFeedData, moveToUnAllocatedFeedLoading, moveToUnAllocatedFeedError])
  
  useEffect(() => {
      console.log("SUBSCRIPTION --- buy feed", currentAuction?.minimumBid, buyFeedData);
      if (buyFeedData && !buyFeedLoading, !buyFeedError) {
        if (currentAuction?.auctionId === buyFeedData?.buyFeed?.auctionId) {
          refetch();
          setCurrentBid(currentAuction?.minimumBid)
          setSelectedPlayer(null)
        }
      }
  }, [buyFeedData, buyFeedLoading, buyFeedError])

  // TODO: increase bid feed done
  useEffect(() => {
    console.log("SUBSCRIPTION --- bid feed", bidFeedData);
    if (bidFeedData && bidFeedData.bidFeed && bidFeedData.bidFeed.auctionId && bidFeedData.bidFeed.auctionId === currentAuction.auctionId) {
      console.log("SUBSCRIPTION --- bid feed", bidFeedData.bidFeed);
      refetch();
      setCurrentBid(bidFeedData.bidFeed.bidAmount)
    }
  }, [bidFeedData, bidFeedLoading, bidFeedError])
  const handleDrawerSelectedPlayer = (player) => {
    let selectedPlayer = currentAuction.players.find(
      (p) => p.userId === player.playerId
    );
    console.log("player", selectedPlayer);
    setDrawerSelectedPlayer(selectedPlayer);
    showDrawer();
  };

  const showDrawer = () => {
    console.log("asdnaslkxmaklsmx");
    setOpen(true);
  };

  //TODO: we need subscription for
  // 1. player selected for bidding (done) 
  // 2. player bought, 
  // 3. player reset, 
  // 4. player bid action (done), 
  // 5. player moved to unallocated bucket action

  const setDrawerSelectedPlayerb = (player) => {
    console.log("PLAPLAPLA", player)
    setDrawerSelectedPlayer(player);
    setOpen(true)
  }

  useEffect(() => {
    console.log("DHGVJBNKML", data);
    if (
      !loading &&
      !error &&
      data &&
      data.getAuctionDetailsForCaptain &&
      data.getAuctionDetailsForCaptain.auctionData &&
      data.getAuctionDetailsForCaptain.auctionData.auctionId
    ) {
      console.log("IJSNIJNSXJNXSX", data.getAuctionDetailsForCaptain.auctionData.auctionDetails.auctionTeams)
      const payload = data.getAuctionDetailsForCaptain;
      const auctionData = payload.auctionData;
      setCurrentAuction(auctionData);
      auctionRef.current = auctionData;
      setSoldPlayers(payload.playersBought);
      setAllTeamPlayerData(auctionData?.auctionDetails?.auctionTeams);
      if (payload.selectedPlayer) {
        setSelectedPlayer(
          enrichPlayerFromAuctionPool(payload.selectedPlayer, auctionData)
        );
        setCurrentBid(payload.currentPlayerBid ?? auctionData.minimumBid);
      } else {
        setSelectedPlayer(null);
        setCurrentBid(auctionData.minimumBid);
      }
    }
  }, [data, error, loading]);
  console.log("currewwwntAuction", drawerSelectedPlayer);
  return (
    <div className="auction-dashboard-wrapper">
      {currentAuction && !loading ? (
        <>
          <AuctionPlayerDrawer
            drawerSelectedPlayer={drawerSelectedPlayer}
            showStats={currentAuction?.showPlayerStats}
            onClose={onClose}
            open={open}
          />
          {/* <SideBar /> */}
          <div className="homeContainer">
            {/* <NavBar /> */}
            <div className="widgets" style={{fontSize: 20}}>
              <div className="auction-floor-notice" role="status">
                Bidding is managed by the auctioneer on the live floor. This view updates in real time.
              </div>
              <Grid container spacing={4}>
              <Grid xs={12}>
                  <AuctionDetailsStrip currentAuction={currentAuction} />
                </Grid>
                <Grid xs={12} lg={4}>
                  <h2 style={{display:"flex", justifyContent: "flex-start"}}>Selected Player</h2>
                  <PlayerProfileCard selectedPlayer={selectedPlayer} showStats={currentAuction?.showPlayerStats}/>
                </Grid>
                <Grid xs={12} lg={4}>
                  <h2 style={{display:"flex", justifyContent: "flex-start"}}>Current Auction Details</h2>
                  <CurrentBidDetails
                    currentBid={currentBid}
                    currentAuction={currentAuction}
                    selectedPlayer={selectedPlayer}
                  />
                </Grid>
                <Grid xs={12} lg={4}>
                  <h2 style={{display:"flex", justifyContent: "flex-start"}}>Current Auction Data</h2>
                  
                      <TableTabs
                        playerSoldBucketCount={playerSoldBucketCount}
                        setPlayerSoldBucketCount={setPlayerSoldBucketCount}
                        unallocatedPlayerBucketCount={unallocatedPlayerBucketCount}
                        setUnallocatedPlayerBucket={setUnallocatedPlayerBucket}
                        playerBucketCount={playerBucketCount} 
                        setPlayerBucketCount={setPlayerBucketCount}
                        setDrawerSelectedPlayerb={setDrawerSelectedPlayerb} 
                        currentAuction={currentAuction} 
                        soldPlayers={soldPlayers}
                        allTeamPlayerData={allTeamPlayerData}
                      />
                  
                </Grid>
              </Grid>
            </div>
          </div>
        </>
      ) : (
        <LoadingPage />
      )}
    </div>
  );
};

export default memo(PlayerSingleAuction);
