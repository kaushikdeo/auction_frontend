import React from "react";
import './sidebar.scss'
import SpaceDashboardIcon from '@mui/icons-material/SpaceDashboard';
import HardwareIcon from '@mui/icons-material/Hardware';
import AddIcon from '@mui/icons-material/Add';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import SpokeIcon from '@mui/icons-material/Spoke';
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../../hooks/useAuthContext";
import { clearAuthCredentials } from "../../../utils/authStorage";

const SideBar = () => {
    const navigate = useNavigate();
    const { dispatch } = useAuthContext();

    const handleLogout = () => {
        clearAuthCredentials();
        dispatch({ type: 'LOGOUT', payload: { user: null } });
        navigate("/");
    }

    return (
        <div className="sidebar">
            <div className="top"><span className="sidebar-brand">Fantasy Hammer</span></div>
            <div className="center">
                <div className="menu-group">
                    <span className="title">MAIN</span>
                    <ul>
                        <li onClick={() => navigate("/auctioneerDashboard")}>
                            <SpaceDashboardIcon className="icon"/>
                            <span>Dashboard</span>
                        </li>
                    </ul>
                </div>
                
                <div className="menu-group">
                    <span className="title">AUCTIONS</span>
                    <ul>
                        <li onClick={() => navigate("/auctioneerDashboard")}>
                            <HardwareIcon className="icon"/>
                            <span>Auctions</span>
                        </li>
                        <li onClick={() => navigate("/newAuction")}>
                            <AddIcon className="icon"/>
                            <span>New Auction</span>
                        </li>
                    </ul>
                </div>

                <div className="menu-group">
                    <span className="title">USER</span>
                    <ul>
                        <li onClick={() => navigate("/additionalAuctioneerInfo")}>
                            <AccountCircleIcon className="icon"/>
                            <span>Profile</span>
                        </li>
                        <li onClick={() => navigate("/connections")}>
                            <SpokeIcon className="icon"/>
                            <span>Connections</span>
                        </li>
                        <li onClick={handleLogout}>
                            <LogoutIcon className="icon"/>
                            <span>Logout</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    )
}

export default SideBar
