import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useApolloClient } from '@apollo/client';
import { message } from 'antd';
import FantasyAppShell from './FantasyAppShell';
import { FANTASY_LEAGUE_STATE, MY_FANTASY_ENTRY } from '../../graphql/queries/fantasyQueries';
import {
  JOIN_FANTASY_LEAGUE,
  SUBMIT_FANTASY_SEASON,
  SUBMIT_FANTASY_MATCH,
  FOLLOW_FANTASY,
} from '../../graphql/mutations/fantasyMutations';
import { HUB_TABS } from './fantasyHelpers';
import { useFantasyLeagueCatalog } from './useFantasyLeagueCatalog';
import {
  fantasyStateQueryOptions,
  fantasyEntryQueryOptions,
  refetchFantasyLeagueData,
} from './fantasyApollo';
import {
  FantasyOverviewTab,
  FantasySeasonTab,
  FantasySquadsTab,
  FantasyMatchesTab,
  FantasyBoardTab,
  FantasyPulseTab,
  FantasyRulesTab,
  FantasyDugoutTab,
} from './FantasyHubViews';

const HUB_TAB_IDS = new Set(HUB_TABS.map(([id]) => id));
const tabFromSearch = (params) => {
  const t = params.get('tab');
  return t && HUB_TAB_IDS.has(t) ? t : 'overview';
};

const FantasyLeagueHub = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const client = useApolloClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(() => tabFromSearch(searchParams));

  useEffect(() => {
    setTab(tabFromSearch(searchParams));
  }, [searchParams]);

  const onTabChange = useCallback(
    (id) => {
      setTab(id);
      if (id === 'overview') {
        setSearchParams({}, { replace: true });
      } else {
        setSearchParams({ tab: id }, { replace: true });
      }
    },
    [setSearchParams]
  );
  const { leagues, listLoading, catalogReady, slugReady } = useFantasyLeagueCatalog(slug);
  const {
    data,
    loading: stateLoading,
    error: stateError,
    refetch,
  } = useQuery(FANTASY_LEAGUE_STATE, {
    variables: { slug },
    skip: listLoading || !slugReady,
    errorPolicy: 'all',
    ...fantasyStateQueryOptions,
  });
  const { data: meData, refetch: refetchMe } = useQuery(MY_FANTASY_ENTRY, {
    variables: { slug },
    skip: listLoading || !slugReady,
    ...fantasyEntryQueryOptions,
  });

  const state = data?.fantasyLeagueState;

  useEffect(() => {
    if (!slugReady || !slug) return;
    refetch();
    refetchMe();
  }, [slug, slugReady]); // eslint-disable-line react-hooks/exhaustive-deps -- refetch when tournament changes

  useEffect(() => {
    if (listLoading || stateLoading || state) return;
    if (!catalogReady) return;
    const inList = leagues.some((l) => l.slug === slug);
    if (!inList && leagues.length) {
      const target = leagues.find((l) => l.isAdmin) || leagues[0];
      if (target?.slug) navigate(`/fantasy/${target.slug}`, { replace: true });
    }
  }, [catalogReady, listLoading, stateLoading, state, leagues, slug, navigate]);

  useEffect(() => {
    if (listLoading || stateLoading || state) return;
    if (!stateError || !leagues.length) return;
    const inList = leagues.some((l) => l.slug === slug);
    if (!inList) {
      const target = leagues.find((l) => l.isAdmin) || leagues[0];
      if (target?.slug && target.slug !== slug) {
        navigate(`/fantasy/${target.slug}`, { replace: true });
      }
    }
  }, [stateError, listLoading, stateLoading, state, leagues, slug, navigate]);

  const refreshAll = async () => {
    await refetchFantasyLeagueData(client, slug);
  };
  const [joinLeague] = useMutation(JOIN_FANTASY_LEAGUE);
  const [submitSeason] = useMutation(SUBMIT_FANTASY_SEASON);
  const [submitMatch] = useMutation(SUBMIT_FANTASY_MATCH);
  const [followFantasy] = useMutation(FOLLOW_FANTASY);
  const me = meData?.myFantasyEntry;
  const loading = listLoading || (slugReady && stateLoading);

  const ensureJoin = async () => {
    if (!me?.joined) {
      try {
        await joinLeague({ variables: { slug } });
        await refreshAll();
        message.success('Joined league');
      } catch (e) {
        const msg = e.graphQLErrors?.[0]?.message || e.message;
        message.error(msg);
        throw e;
      }
    }
  };

  const onSeasonSubmit = async (values) => {
    try {
      const { confirmed: _confirmed, ...input } = values;
      await ensureJoin();
      await submitSeason({ variables: { slug, input } });
      message.success('Round 1 ballot sealed');
      await refreshAll();
    } catch (e) {
      message.error(e.message);
    }
  };

  const onMatchSubmit = async (matchId, values) => {
    try {
      const { confirmed: _confirmed, ...input } = values;
      await ensureJoin();
      await submitMatch({ variables: { slug, input: { ...input, matchId } } });
      message.success('Match predictions sealed');
      await refreshAll();
    } catch (e) {
      message.error(e.message);
    }
  };

  const onFollow = async (values) => {
    try {
      await ensureJoin();
      await followFantasy({
        variables: { slug, teamId: values.teamId, playerId: values.playerId || null },
      });
      message.success('Dugout saved');
      await refreshAll();
    } catch (e) {
      message.error(e.message);
    }
  };

  const showOrganiser = Boolean(state?.isAdmin);
  const tabs = showOrganiser ? [...HUB_TABS, ['admin', 'Organiser']] : HUB_TABS;

  return (
    <FantasyAppShell
      slug={slug}
      leagues={leagues}
      tabs={tabs}
      activeTab={tab}
      onTabChange={onTabChange}
      loading={loading}
    >
      {catalogReady && !loading && !state && !leagues.length ? (
        <div className="alert">
          No tournaments yet. Promote a finished auction or create a league from the auctioneer dashboard.{' '}
          <button type="button" className="btn small primary" onClick={() => navigate('/fantasy')}>
            Browse tournaments
          </button>
        </div>
      ) : null}
      {catalogReady && !loading && !state && leagues.length && !leagues.some((l) => l.slug === slug) ? (
        <div className="alert">Redirecting to an active tournament…</div>
      ) : null}
      {catalogReady && !loading && !state && leagues.some((l) => l.slug === slug) ? (
        <div className="alert">
          Could not load this tournament.{' '}
          <button type="button" className="btn small primary" onClick={() => refreshAll()}>
            Retry
          </button>
        </div>
      ) : null}
      {state && tab === 'overview' ? (
        <FantasyOverviewTab state={state} me={me} setTab={onTabChange} ensureJoin={ensureJoin} />
      ) : null}
      {state && tab === 'season' ? (
        <FantasySeasonTab state={state} me={me} onSeasonSubmit={onSeasonSubmit} />
      ) : null}
      {state && tab === 'dugout' ? <FantasyDugoutTab state={state} me={me} onFollow={onFollow} /> : null}
      {state && tab === 'matches' ? (
        <FantasyMatchesTab state={state} me={me} onMatchSubmit={onMatchSubmit} refetch={refreshAll} />
      ) : null}
      {state && tab === 'squads' ? <FantasySquadsTab state={state} /> : null}
      {state && tab === 'board' ? <FantasyBoardTab state={state} /> : null}
      {state && tab === 'pulse' ? <FantasyPulseTab state={state} me={me} setTab={onTabChange} /> : null}
      {state && tab === 'rules' ? <FantasyRulesTab state={state} /> : null}
    </FantasyAppShell>
  );
};

export default FantasyLeagueHub;