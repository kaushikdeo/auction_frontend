import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@apollo/client';
import { FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { fantasyListQueryOptions } from './fantasyApollo';

/**
 * Loads fantasy league list (with isAdmin for logged-in user).
 * Redirects unknown /fantasy/:slug URLs to a valid tournament (prefers one you admin).
 */
export function useFantasyLeagueCatalog(slug) {
  const navigate = useNavigate();
  const { data: listData, loading: listLoading } = useQuery(FANTASY_LEAGUES, {
    ...fantasyListQueryOptions,
    fetchPolicy: 'network-only',
  });
  const leagues = listData?.fantasyLeagues ?? [];
  const listLeague = leagues.find((l) => l.slug === slug);
  const catalogReady = Boolean(listData) && !listLoading;
  const slugReady = catalogReady && (leagues.length === 0 || Boolean(listLeague));

  useEffect(() => {
    if (!catalogReady || !leagues.length || listLeague) return;
    const target = leagues.find((l) => l.isAdmin) || leagues[0];
    if (target?.slug && target.slug !== slug) {
      navigate(`/fantasy/${target.slug}`, { replace: true });
    }
  }, [catalogReady, leagues, listLeague, slug, navigate]);

  return {
    leagues,
    listLeague,
    listLoading,
    catalogReady,
    slugReady,
    isAdminForSlug: Boolean(listLeague?.isAdmin),
  };
}