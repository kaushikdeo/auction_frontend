import React, { useEffect } from 'react';
import { useQuery } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { Spin, message } from 'antd';
import FantasyAppShell from './FantasyAppShell';
import { FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { sectionHead, Motion } from './fantasyHelpers';
import { fantasyListQueryOptions } from './fantasyApollo';
import { useFantasyLiveRefresh } from './useFantasyLive';

const FantasyLeagueList = () => {
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useQuery(FANTASY_LEAGUES, fantasyListQueryOptions);
  useFantasyLiveRefresh(Boolean(data), refetch);

  useEffect(() => {
    if (error) message.error(error.message);
  }, [error]);

  const leagues = data?.fantasyLeagues || [];
  const organiserLeagues = leagues.filter((l) => l.canOrganise);
  const showOrganiserTab = organiserLeagues.length > 0;

  return (
    <FantasyAppShell
      activeTab="tournaments"
      loading={loading && !data}
      leagues={leagues}
      showOrganiserTab={showOrganiserTab}
    >
      <Motion className="content">
        {sectionHead('Choose your tournament', 'One platform, independent competitions and leaderboards.')}
        <Motion className="actions" style={{ marginBottom: 16 }}>
          {showOrganiserTab ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => navigate(`/fantasy/${organiserLeagues[0].slug}/admin`)}
            >
              Organiser centre
            </button>
          ) : null}
          <button type="button" className="btn" onClick={() => refetch()}>
            Refresh
          </button>
        </Motion>
        {loading && !leagues.length ? <Spin /> : null}
        <Motion className="grid3">
          {leagues.map((t) => (
            <Motion className="card tour-card" key={t.leagueId}>
              <div>
                <Motion className="tour-ed">{t.edition || 'Cricket league'}</Motion>
                <Motion className="tour-title">{t.name}</Motion>
                <p>{t.description || 'Aryavarta cricket fan predictions'}</p>
                <Motion className="pillrow">
                  <span className="pill">{t.status.toUpperCase()}</span>
                  <span className="pill">{t.eventDates || 'Dates TBA'}</span>
                </Motion>
              </div>
              <Motion className="actions">
                <button type="button" className="btn primary" onClick={() => navigate(`/fantasy/${t.slug}`)}>
                  Explore tournament
                </button>
              </Motion>
            </Motion>
          ))}
          <Motion className="card tour-card">
            <div>
              <Motion className="eyebrow">Future leagues</Motion>
              <h3>One home for every Aryavarta cricket competition</h3>
              <p>Join when an organiser publishes a tournament from a promoted auction.</p>
            </div>
          </Motion>
        </Motion>
        {!loading && !leagues.length ? (
          <Motion className="empty">No published tournaments yet. Check back when an organiser opens a league.</Motion>
        ) : null}
      </Motion>
    </FantasyAppShell>
  );
};

export default FantasyLeagueList;