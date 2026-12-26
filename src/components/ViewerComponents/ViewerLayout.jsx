import React, { memo, useState } from "react";
import { Layout } from "antd";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../hooks/useAuthContext";
import { clearAuthCredentials } from "../../utils/authStorage";
import "./ViewerDashboard.scss";

const { Content } = Layout;

const ViewerLayout = ({ activeNav = "auctions", title, subtitle, children }) => {
  const navigate = useNavigate();
  const { user, dispatch } = useAuthContext();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = () => setMobileNavOpen(false);

  const handleLogout = () => {
    clearAuthCredentials();
    dispatch({ type: "LOGOUT", payload: { user: null } });
    navigate("/");
  };

  const navClass = (key) => `nav-item${activeNav === key ? " active" : ""}`;

  const displayName =
    user?.user?.firstName && user?.user?.lastName
      ? `${user.user.firstName} ${user.user.lastName}`
      : "";
  const avatarLetter = user?.user?.firstName
    ? user.user.firstName.charAt(0).toUpperCase()
    : "V";

  return (
    <Content className="viewer-dashboard">
      {mobileNavOpen ? (
        <button type="button" className="mobile-nav-backdrop" aria-label="Close menu" onClick={closeMobileNav} />
      ) : null}
      <div className={`dashboard-sidebar${mobileNavOpen ? " is-open" : ""}`}>
        <div className="sidebar-header">
          <h2 className="sidebar-logo">Fantasy Hammer</h2>
        </div>
        <nav className="sidebar-nav">
          <button
            type="button"
            className={navClass("auctions")}
            onClick={() => { navigate("/viewerAuctionList"); closeMobileNav(); }}
          >
            <svg className="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Auctions</span>
          </button>
          <button type="button" className={navClass("fantasy")} onClick={() => { navigate("/fantasy"); closeMobileNav(); }}>
            <span>Fantasy League</span>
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

export default memo(ViewerLayout);