import React from "react";
import { Routes, Route } from "react-router-dom";
import Register from "../authentication/Register";
import Home from "../Home/Home";
import Login from "../authentication/Login";
import ChangePassword from "../authentication/ChangePassword";
import UserRole from "../User/UserRole";
import AdditonPlayerInfo from "../User/AdditonPlayerInfo";
import AdditionalAuctioneerInfo from "../User/AdditionalAuctioneerInfo";
import PrivateRoutes from "./PrivateRoutes";
import AuctionnerDashboard from "../Dashbaord/AuctionnerDashboard";
import NewAuction from "../Auctions/NewAuction";
import SingleAuction from "../pages/Home/SingleAuction";
import PlayerSingleAuction from "../PlayerComponents/PlayerSingleAuction";
import PlayerDashboard from "../PlayerComponents/PlayerDashboard";
import ViewerAuctionList from "../ViewerComponents/ViewerAuctionList";
import ViewerSingleAuction from "../ViewerComponents/ViewerSingleAuction";
import PlayerConnections from "../Auctions/PlayerConnections";
import FantasyLeagueList from "../Fantasy/FantasyLeagueList";
import FantasyCreateLeague from "../Fantasy/FantasyCreateLeague";
import FantasyLeagueHub from "../Fantasy/FantasyLeagueHub";
import FantasyAdmin from "../Fantasy/FantasyAdmin";
const Navigation = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<PrivateRoutes />}>
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/dashboard" element={<UserRole />} />
        <Route path="/additionalPlayerInfo" element={<AdditonPlayerInfo />} />
        <Route
          path="/additionalAuctioneerInfo"
          element={<AdditionalAuctioneerInfo />}
        />
        <Route path="/auctioneerDashboard" element={<AuctionnerDashboard />} />
        <Route path="/auction/:auctionId" element={<SingleAuction />} />
        <Route path="/playerauction/:auctionId" element={<PlayerSingleAuction />} />
        <Route path="/playerDashboard" element={<PlayerDashboard />} />
        <Route path="/role" element={<UserRole />} />
        <Route path="/newAuction" element={<NewAuction />} />
        <Route path="/connections" element={<PlayerConnections />} />
        <Route path="/viewerAuctionList" element={<ViewerAuctionList />} />
        <Route path="/viewerAuction/:auctionId" element={<ViewerSingleAuction />} />
        <Route path="/fantasy" element={<FantasyLeagueList />} />
        <Route path="/fantasy/new" element={<FantasyCreateLeague />} />
        <Route path="/fantasy/:slug/admin" element={<FantasyAdmin />} />
        <Route path="/fantasy/:slug" element={<FantasyLeagueHub />} />
      </Route>
    </Routes>
  );
};

export default Navigation;
