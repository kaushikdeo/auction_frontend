import React from 'react';
import { useQuery } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { Spin, message } from 'antd';
import FantasyAppShell from './FantasyAppShell';
import { FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { sectionHead, Motion } from './fantasyHelpers';
import { fantasyListQueryOptions } from './fantasyApollo';

const FantasyLeagueList = () => {
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useQuery(FANTASY_LEAGUES, fantasyListQueryOptions);

  if (error) message.error(error.message);

  const leagues = data?.fantasyLeagues || [];

  return (
    <FantasyAppShell activeTab="tournaments" loading={loading} leagues={leagues}>
      <Motion className="content">
        {sectionHead('Choose your tournament', 'One platform, independent competitions and leaderboards.')}
        <Motion className="actions" style={{ marginBottom: 16 }}>
          <button type="button" className="btn primary" onClick={() => navigate('/fantasy/new')}>
            Create league
          </button>
          <button type="button" className="btn" onClick={() => refetch()}>
            Refresh
          </button>
        </Motion>
        {loading ? <Spin /> : null}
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
              <p>Promote from auction or create a standalone fantasy league.</p>
            </div>
            <Motion className="actions">
              <button type="button" className="btn" onClick={() => navigate('/fantasy/new')}>
                Organiser centre
              </button>
            </Motion>
          </Motion>
        </Motion>
        {!loading && !leagues.length ? (
          <Motion className="empty">No tournaments yet. Create one or promote a finished auction.</Motion>
        ) : null}
      </Motion>
    </FantasyAppShell>
  );
};

export default FantasyLeagueList;