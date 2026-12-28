import React, { memo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useAuthContext } from '../../hooks/useAuthContext';
import { clearAuthCredentials } from '../../utils/authStorage';
import Constants from '../../Constants';
import './fantasy-afl.scss';
import { HUB_TABS } from './fantasyHelpers';
import { fantasyAntTheme } from './fantasyAntTheme';

const HUB_TAB_IDS = new Set(HUB_TABS.map(([id]) => id));

const SHORT_TAB = {
  tournaments: 'Leagues',
  overview: 'Overview',
  season: 'Round 1',
  dugout: 'Dugout',
  matches: 'Matches',
  squads: 'Squads',
  board: 'Board',
  pulse: 'Pulse',
  rules: 'Rules',
  admin: 'Organiser',
};

const LOGO = `${process.env.PUBLIC_URL}/satranji-boys-official-logo.webp`;

const FantasyAppShell = ({
  slug,
  leagues = [],
  tabs = [],
  activeTab,
  onTabChange,
  children,
  loading,
  showOrganiserTab,
}) => {
  const navigate = useNavigate();
  const { user, dispatch } = useAuthContext();
  const [accessOpen, setAccessOpen] = useState(false);
  useEffect(() => {
    const prev = document.body.style.background;
    const prevHtml = document.documentElement.style.background;
    document.body.style.background = '#06121d';
    document.documentElement.style.background = '#06121d';
    return () => {
      document.body.style.background = prev;
      document.documentElement.style.background = prevHtml;
    };
  }, []);

  useEffect(() => {
    if (!accessOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [accessOpen]);

  const displayName =
    user?.user?.firstName && user?.user?.lastName
      ? `${user.user.firstName} ${user.user.lastName}`
      : user?.user?.email || '';

  const handleLogout = () => {
    clearAuthCredentials();
    dispatch({ type: 'LOGOUT', payload: { user: null } });
    navigate('/');
    setAccessOpen(false);
  };

  const onPickLeague = (e) => {
    const v = e.target.value;
    if (!v) navigate('/fantasy');
    else if (v !== slug) navigate(`/fantasy/${v}`);
  };

  const goAuctions = () => {
    const role = user?.currentRole;
    if (role === Constants.Auctioneer) {
      navigate('/auctioneerDashboard');
      return;
    }
    if (role === Constants.Player) {
      navigate('/playerDashboard');
      return;
    }
    if (role === Constants.Viewer) {
      navigate('/viewerAuctionList');
      return;
    }
    navigate('/role');
  };

  const goTab = (id) => {
    if (id === 'admin') {
      if (slug) navigate(`/fantasy/${slug}/admin`);
      else navigate('/fantasy');
      return;
    }
    if (id === 'tournaments') {
      navigate('/fantasy');
      return;
    }
    if (onTabChange) {
      onTabChange(id);
      return;
    }
    if (slug && HUB_TAB_IDS.has(id)) {
      const path = `/fantasy/${slug}`;
      navigate(id === 'overview' ? path : `${path}?tab=${id}`);
    }
  };

  let tabButtons = tabs;
  if (!tabButtons.length) {
    tabButtons = slug ? [] : [['tournaments', 'Tournaments']];
    if (showOrganiserTab) {
      tabButtons = [...tabButtons, ['admin', 'Organiser']];
    }
  }
  if (showOrganiserTab && slug && !tabButtons.some(([id]) => id === 'admin')) {
    tabButtons = [...tabButtons, ['admin', 'Organiser']];
  }

  return (
    <ConfigProvider theme={fantasyAntTheme}>
    <div className="afl-root">
      <header className="top">
        <div className="wrap">
          <div className="topline">
            <div className="brand">
              <img className="logo" src={LOGO} alt="Satranji Boys" />
              <div>
                <strong>
                  ARYAVARTA <span className="lime">FANTASY LEAGUE</span>
                </strong>
                <small>One community. Every cricket league.</small>
              </div>
            </div>
            <div className="right">
              <button type="button" className="btn small" onClick={goAuctions} aria-label="Back to auctions">
                Auctions
              </button>
              <select className="select" aria-label="Choose a tournament" value={slug || ''} onChange={onPickLeague}>
                <option value="">All tournaments</option>
                {leagues.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name} {t.edition || ''}
                  </option>
                ))}
              </select>
              <button type="button" className="btn small" onClick={() => setAccessOpen(true)}>
                Fan access
              </button>
            </div>
          </div>
          <nav className="tabs" aria-label="Main navigation">
            {tabButtons.map(([id, name]) => (
              <button
                key={id}
                type="button"
                className={`tab ${activeTab === id ? 'active' : ''}`}
                onClick={() => goTab(id)}
              >
                <span className="tab-full">{name}</span>
                <span className="tab-short">{SHORT_TAB[id] || name}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="wrap">
        {loading ? <div className="loading">Loading Aryavarta Fantasy League…</div> : children}
      </main>
      <footer className="foot">
        <div className="wrap">
          <div className="footflex">
            <img src={LOGO} alt="Satranji Boys" />
            <div>
              <strong>Organised by Aryavarta Satranji Boys</strong>
              <small>
                A free fan prediction experience · No betting, fees or cash stakes · Results verified from
                CricHeroes
              </small>
            </div>
          </div>
        </div>
      </footer>
      {accessOpen ? (
        <div className="modbg" onClick={() => setAccessOpen(false)} role="presentation">
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="afl-access-title"
          >
            <button type="button" className="x" aria-label="Close" onClick={() => setAccessOpen(false)}>
              ×
            </button>
            <div className="eyebrow">Aryavarta resident access</div>
            <h2 id="afl-access-title">{displayName ? `Welcome back, ${displayName}` : 'Join the Fan League'}</h2>
            <p className="note">
              Use your Fantasy Hammer account to play every published league. Only your display name is shown on
              leaderboards.
            </p>
            <div className="actions">
              {user?.user ? (
                <button type="button" className="btn primary" onClick={() => setAccessOpen(false)}>
                  Continue as {displayName}
                </button>
              ) : (
                <button type="button" className="btn primary" onClick={() => navigate('/login')}>
                  Sign in
                </button>
              )}
              {user?.user ? (
                <button type="button" className="btn tertiary" onClick={handleLogout}>
                  Log out
                </button>
              ) : (
                <button type="button" className="btn" onClick={() => navigate('/register')}>
                  Register
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
    </ConfigProvider>
  );
};

export default memo(FantasyAppShell);