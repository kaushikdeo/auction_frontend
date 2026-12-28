import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import { FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { fantasyListQueryOptions } from './fantasyApollo';
import { useFantasyLiveRefresh } from './useFantasyLive';

/**
 * Loads fantasy league list (with canOrganise for promoted league admins).
 * Redirects unknown /fantasy/:slug URLs to the first visible tournament.
 */
export function useFantasyLeagueCatalog(slug) {
  const navigate = useNavigate();
  const { data: listData, loading: listLoading, refetch } = useQuery(FANTASY_LEAGUES, {
    ...fantasyListQueryOptions,
    fetchPolicy: 'network-only',
  });
  const leagues = useMemo(() => listData?.fantasyLeagues ?? [], [listData]);
  const listLeague = leagues.find((l) => l.slug === slug);
  const awaitingList = listLoading && !listData;
  const catalogReady = Boolean(listData);
  const slugReady = catalogReady && (leagues.length === 0 || Boolean(listLeague));

  useFantasyLiveRefresh(catalogReady, refetch);

  useEffect(() => {
    if (!catalogReady || !leagues.length || listLeague) return;
    const target = leagues[0];
    if (target?.slug && target.slug !== slug) {
      navigate(`/fantasy/${target.slug}`, { replace: true });
    }
  }, [catalogReady, leagues, listLeague, slug, navigate]);

  return {
    leagues,
    listLeague,
    listLoading: awaitingList,
    catalogReady,
    slugReady,
    isAdminForSlug: Boolean(listLeague?.isAdmin),
    canOrganiseForSlug: Boolean(listLeague?.canOrganise),
  };
}