import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import FantasyAppShell from './FantasyAppShell';
import { FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { Motion, sectionHead } from './fantasyHelpers';
import { fantasyListQueryOptions } from './fantasyApollo';

const FantasyCreateLeague = () => {
  const navigate = useNavigate();
  const { data: listData, loading } = useQuery(FANTASY_LEAGUES, fantasyListQueryOptions);
  const leagues = listData?.fantasyLeagues || [];
  const organiserLeagues = leagues.filter((l) => l.canOrganise);
  const showOrganiserTab = organiserLeagues.length > 0;

  const organiserSlug = organiserLeagues[0]?.slug;

  useEffect(() => {
    if (loading || !organiserSlug) return;
    navigate(`/fantasy/${organiserSlug}/admin`, { replace: true });
  }, [loading, organiserSlug, navigate]);

  return (
    <FantasyAppShell leagues={leagues} activeTab="tournaments" loading={loading} showOrganiserTab={showOrganiserTab}>
      <Motion className="content">
        {sectionHead('Organiser desk', 'Auction-promoted leagues only')}
        <Motion className="alert">
          Fantasy leagues are created when an auctioneer promotes a finished auction from the auction dashboard.
          Fan accounts cannot create or run organiser tools here.
        </Motion>
        <Motion className="actions">
          <button type="button" className="btn primary" onClick={() => navigate('/auctioneerDashboard')}>
            Go to auctioneer dashboard
          </button>
          <button type="button" className="btn" onClick={() => navigate('/fantasy')}>
            Browse tournaments
          </button>
        </Motion>
      </Motion>
    </FantasyAppShell>
  );
};

export default FantasyCreateLeague;