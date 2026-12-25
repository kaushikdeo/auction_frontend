import React, {memo} from "react";
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { Switch } from 'antd';
import './playerwidget.scss'
import PlayerProfileCard from "../../playerProfile/PlayerProfile";
import AuctionCalc from "./AuctionCalc";
import TeamsTable from "../TeamsTable/TeamsTable";

const PlayersWidget = ({ setIsRandomSelection, isRandomSelection, teamCalc, handleRevertBuy, shiftPlayerToUnallocatedTable, minBid, handleConfirmAuctionPlayer, showDrawer, currentAuction, selectPlayer, selectedPlayer, setDrawerSelectedPlayer, setSelectedPlayer, handlePlayerIncreaseBidMutation, setCurrentBid, currentBid }) => {
    // const [isAutoSelection, setIsAutoSelection] = useState(true);

    return (
        <div className="playerDetailsWidget">
            <div className="left">
                <div className="playertoggle">
                    <span className="title">{currentAuction.auctionName}</span>
                    <span className="sliderTextAfter">Auto Selection</span>
                    <Switch
                        checked={isRandomSelection}
                        onChange={(checked, event) => setIsRandomSelection(!isRandomSelection)}
                        checkedChildren={<CheckOutlined />}
                        unCheckedChildren={<CloseOutlined />}
                        defaultChecked
                    />
                </div>
                <div className="featuredLeft">
                    <AuctionCalc teamCalc={teamCalc} shiftPlayerToUnallocatedTable={shiftPlayerToUnallocatedTable} minBid={minBid} handleConfirmAuctionPlayer={handleConfirmAuctionPlayer} currentAuction={currentAuction} selectedPlayer={selectedPlayer} setSelectedPlayer={setSelectedPlayer} handlePlayerIncreaseBidMutation={handlePlayerIncreaseBidMutation} setCurrentBid={setCurrentBid} currentBid={currentBid}/>
                    <span className="sectionTitle">{`Team Details (${currentAuction.teams.length})`}</span>
                    <div className="teamDetailsPanel">
                        <TeamsTable handleRevertBuy={handleRevertBuy} teamCalc={teamCalc} currentBid={currentBid} selectedPlayer={selectedPlayer} currentAuction={currentAuction}/>
                    </div>
                </div>
            </div>
            <div className="right">
                {
                    selectedPlayer ? (<>
                        <span className="title">Current Player</span>
                        <div className="featuredRight">
                            <PlayerProfileCard selectedPlayer={selectedPlayer} showStats={currentAuction?.showPlayerStats}/>
                        </div>
                    </>) : (<div style={{margin: "auto"}} ><h1>SELECT PLAYER TO POPULATE</h1></div>)
                }
            </div>
        </div>
    )
}

export default memo(PlayersWidget)