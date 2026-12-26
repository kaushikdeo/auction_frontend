import React, {memo} from "react";
import './auctionDetails.scss'
import BoughtPlayersTable from "../BucketPlayersTable/BoughtPlayersTable";
import BucketPlayerTable from "../BucketPlayersTable/BucketPlayerTable";
import UnallocatedplayerTable from "../BucketPlayersTable/UnallocatedplayerTable";
const AuctionDetails = ({selectPlayer, isRandomSelection, boughtPlayers, currentAuction, showDrawer, handleDrawerSelectedPlayer, handleRevertBuy}) => {
    return (
        <div className="auctionDetailsWidget">
        <div className="right">
            <div className="featuredRight">
            <BucketPlayerTable selectPlayer={selectPlayer} isRandomSelection={isRandomSelection} currentAuction={currentAuction} boughtPlayers={boughtPlayers} showDrawer={showDrawer} currentPlayers={currentAuction.players} handleDrawerSelectedPlayer={handleDrawerSelectedPlayer}/>
            </div>
            <hr className="bucketDivider" />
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