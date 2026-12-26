import {
  FANTASY_LEAGUES,
  FANTASY_LEAGUE_STATE,
  MY_FANTASY_ENTRY,
} from '../../graphql/queries/fantasyQueries';

/** Replace root query results instead of merging stale nested fields. */
export const fantasyCacheTypePolicies = {
  Query: {
    fields: {
      fantasyLeagues: {
        merge(_existing, incoming) {
          return incoming;
        },
      },
      fantasyLeagueState: {
        keyArgs: ['slug'],
        merge(_existing, incoming) {
          return incoming;
        },
      },
      myFantasyEntry: {
        keyArgs: ['slug'],
        merge(_existing, incoming) {
          return incoming;
        },
      },
      fantasyLeagueByAuction: {
        keyArgs: ['auctionId'],
        merge(_existing, incoming) {
          return incoming ?? null;
        },
      },
    },
  },
};

export const fantasyListQueryOptions = {
  fetchPolicy: 'cache-and-network',
  nextFetchPolicy: 'cache-and-network',
  notifyOnNetworkStatusChange: true,
};

export const fantasyStateQueryOptions = {
  fetchPolicy: 'cache-and-network',
  nextFetchPolicy: 'cache-and-network',
  notifyOnNetworkStatusChange: true,
};

export const fantasyEntryQueryOptions = {
  fetchPolicy: 'cache-and-network',
  nextFetchPolicy: 'cache-and-network',
};

export function fantasyRefetchSpecs(slug) {
  return [
    { query: FANTASY_LEAGUES },
    { query: FANTASY_LEAGUE_STATE, variables: { slug } },
    { query: MY_FANTASY_ENTRY, variables: { slug } },
  ];
}

export async function refetchFantasyLeagueData(client, slug) {
  return client.refetchQueries({
    include: fantasyRefetchSpecs(slug),
  });
}

export function evictFantasyLeagueCache(client, slug) {
  client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'fantasyLeagueState', args: { slug } });
  client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'myFantasyEntry', args: { slug } });
  client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'fantasyLeagues' });
  client.cache.gc();
}