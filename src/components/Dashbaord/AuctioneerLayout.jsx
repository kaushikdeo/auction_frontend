import React, { memo, useState } from "react";
import { Layout } from "antd";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../hooks/useAuthContext";
import { clearAuthCredentials } from "../../utils/authStorage";
import "./AuctioneerDashboard.scss";

const { Content } = Layout;

/** @typedef {"auctions"|"newAuction"|"connections"|"profile"|"fantasy"} AuctioneerNavKey */

/** @param {{ activeNav: AuctioneerNavKey, title: string, subtitle?: string, children: import('react').ReactNode }} props */
const AuctioneerLayout = ({ activeNav, title, subtitle, children }) => {
  const navigate = useNavigate();
  const { user, dispatch } = useAuthContext();

  const handleLogout = () => {
    clearAuthCredentials();
    dispatch({ type: "LOGOUT", payload: { user: null } });
    navigate("/");
  };

  const navItemClass = (key) => `nav-item${activeNav === key ? " active" : ""}`;

  const displayName =
    user?.user?.firstName && user?.user?.lastName
      ? `${user.user.firstName} ${user.user.lastName}`
      : "";
  const avatarLetter = user?.user?.firstName
    ? user.user.firstName.charAt(0).toUpperCase()
    : "U";

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <Content className="auctioneer-dashboard">
      {mobileNavOpen ? (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label="Close menu"
          onClick={closeMobileNav}
        />
      ) : null}
      <div className={`dashboard-sidebar${mobileNavOpen ? " is-open" : ""}`}>
        <div className="sidebar-header">
          <h2 className="sidebar-logo">Fantasy Hammer</h2>
        </div>
        <nav className="sidebar-nav">
          <button
            type="button"
            className={navItemClass("auctions")}
            onClick={() => { navigate("/auctioneerDashboard"); closeMobileNav(); }}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Auctions</span>
          </button>
          <button
            type="button"
            className={navItemClass("newAuction")}
            onClick={() => { navigate("/newAuction"); closeMobileNav(); }}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>New Auction</span>
          </button>
          <button
            type="button"
            className={navItemClass("connections")}
            onClick={() => { navigate("/connections"); closeMobileNav(); }}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Connections</span>
          </button>
          <button type="button" className={navItemClass("fantasy")} onClick={() => { navigate("/fantasy"); closeMobileNav(); }}>
            <span>Fantasy League</span>
          </button>
          <button
            type="button"
            className={navItemClass("profile")}
            onClick={() => { navigate("/additionalAuctioneerInfo"); closeMobileNav(); }}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Profile</span>
          </button>
          <button type="button" className="nav-item nav-logout" onClick={handleLogout}>
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </nav>
      </div>

      <div className="dashboard-main">
        <div className="dashboard-header">
          <div className="header-content">
            <button
              type="button"
              className="mobile-nav-toggle"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>
            <div>
              <h1 className="header-title">{title}</h1>
              {subtitle ? <p className="header-subtitle">{subtitle}</p> : null}
            </div>
            <div className="header-user">
              <span className="user-name">{displayName}</span>
              <div className="user-avatar">{avatarLetter}</div>
            </div>
          </div>
        </div>
        <div className="dashboard-content">{children}</div>
      </div>
    </Content>
  );
};

export default memo(AuctioneerLayout);