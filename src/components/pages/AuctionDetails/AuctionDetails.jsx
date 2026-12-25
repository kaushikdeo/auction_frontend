import React, {memo} from "react";
import './auctionDetails.scss'
import BoughtPlayersTable from "../BucketPlayersTable/BoughtPlayersTable";
import BucketPlayerTable from "../BucketPlayersTable/BucketPlayerTable";
import UnallocatedplayerTable from "../BucketPlayersTable/UnallocatedplayerTable";
import { Divider } from "antd";
import { UserDeleteOutlined } from "@ant-design/icons"

const AuctionDetails = ({selectPlayer, isRandomSelection, boughtPlayers, currentAuction, showDrawer, handleDrawerSelectedPlayer, handleRevertBuy}) => {
    console.log("askjxnakjsnxkjasx", currentAuction.teams.length);
    return (
        <div className="auctionDetailsWidget">
        <div className="right">
            <div className="featuredRight">
            <BucketPlayerTable selectPlayer={selectPlayer} isRandomSelection={isRandomSelection} currentAuction={currentAuction} boughtPlayers={boughtPlayers} showDrawer={showDrawer} currentPlayers={currentAuction.players} handleDrawerSelectedPlayer={handleDrawerSelectedPlayer}/>
            </div>
            <Divider variant="dashed" style={{ borderColor: '#059669', color: '#a1a1aa' }} dashed><UserDeleteOutlined /></Divider>
            <div className="featuredRight">
            <UnallocatedplayerTable selectPlayer={selectPlayer} isRandomSelection={isRandomSelection} currentAuction={currentAuction} boughtPlayers={boughtPlayers} showDrawer={showDrawer} currentPlayers={currentAuction.players} handleDrawerSelectedPlayer={handleDrawerSelectedPlayer}/>
            </div>
        </div>
        <div className="right">
            <div className="featuredRight soldPlayersPanel">
                <BoughtPlayersTable currentAuction={currentAuction} handleRevertBuy={handleRevertBuy} />
            </div>
        </div>
    </div>
    )
}

export default memo(AuctionDetails)