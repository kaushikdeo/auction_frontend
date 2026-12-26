import { gql } from '@apollo/client';

export const CREATE_FANTASY_LEAGUE = gql`
  mutation CreateFantasyLeague($input: CreateFantasyLeagueInput!) {
    createFantasyLeague(input: $input) {
      slug
      name
    }
  }
`;

export const PROMOTE_AUCTION_FANTASY = gql`
  mutation PromoteAuctionFantasy($input: PromoteAuctionFantasyInput!) {
    promoteAuctionToFantasyLeague(input: $input) {
      slug
      name
    }
  }
`;

export const JOIN_FANTASY_LEAGUE = gql`
  mutation JoinFantasyLeague($slug: String!) {
    joinFantasyLeague(slug: $slug)
  }
`;

export const FOLLOW_FANTASY = gql`
  mutation FollowFantasy($slug: String!, $teamId: ID!, $playerId: ID) {
    followFantasy(slug: $slug, teamId: $teamId, playerId: $playerId)
  }
`;

export const SUBMIT_FANTASY_SEASON = gql`
  mutation SubmitFantasySeason($slug: String!, $input: FantasySeasonBallotInput!) {
    submitFantasySeasonBallot(slug: $slug, input: $input)
  }
`;

export const SUBMIT_FANTASY_MATCH = gql`
  mutation SubmitFantasyMatch($slug: String!, $input: FantasyMatchBallotInput!) {
    submitFantasyMatchBallot(slug: $slug, input: $input)
  }
`;

export const IMPORT_FANTASY_ROSTER = gql`
  mutation ImportFantasyRoster($slug: String!, $teams: [FantasyRosterTeamInput!]!) {
    importFantasyRoster(slug: $slug, teams: $teams)
  }
`;

export const RESYNC_FANTASY_ROSTER_FROM_AUCTION = gql`
  mutation ResyncFantasyRosterFromAuction($slug: String!) {
    resyncFantasyRosterFromAuction(slug: $slug)
  }
`;

export const REVEAL_FANTASY_SQUADS = gql`
  mutation RevealFantasySquads($slug: String!) {
    revealFantasySquads(slug: $slug) {
      status
    }
  }
`;

export const LOCK_FANTASY_SEASON = gql`
  mutation LockFantasySeason($slug: String!) {
    lockFantasySeason(slug: $slug) {
      slug
      status
      seasonLockedAt
      seasonOpensAt
      seasonClosesAt
    }
  }
`;

export const OPEN_FANTASY_MATCH = gql`
  mutation OpenFantasyMatch($slug: String!, $teamA: ID!, $teamB: ID!, $isFinal: Boolean) {
    openFantasyMatch(slug: $slug, teamA: $teamA, teamB: $teamB, isFinal: $isFinal) {
      matchId
    }
  }
`;

export const START_FANTASY_MATCH = gql`
  mutation StartFantasyMatch($slug: String!, $matchId: ID!) {
    startFantasyMatch(slug: $slug, matchId: $matchId)
  }
`;

export const PUBLISH_FANTASY_MATCH = gql`
  mutation PublishFantasyMatch($slug: String!, $input: FantasyMatchResultInput!) {
    publishFantasyMatchResult(slug: $slug, input: $input)
  }
`;

export const PUBLISH_FANTASY_SEASON = gql`
  mutation PublishFantasySeason($slug: String!, $input: FantasySeasonResultInput!) {
    publishFantasySeasonResults(slug: $slug, input: $input)
  }
`;

export const ADD_FANTASY_ADMIN = gql`
  mutation AddFantasyAdmin($slug: String!, $userId: ID!) {
    addFantasyAdmin(slug: $slug, userId: $userId) {
      slug
    }
  }
`;

export const UPDATE_FANTASY_SCHEDULE = gql`
  mutation UpdateFantasySchedule($slug: String!, $auctionDate: String!, $kickoffDate: String!) {
    updateFantasySchedule(slug: $slug, auctionDate: $auctionDate, kickoffDate: $kickoffDate) {
      auctionDate
      kickoffDate
      seasonOpensAt
      seasonClosesAt
    }
  }
`;

export const DELETE_FANTASY_LEAGUE = gql`
  mutation DeleteFantasyLeague($slug: String!) {
    deleteFantasyLeague(slug: $slug) {
      ok
      sourceAuctionId
    }
  }
`;

export const DELETE_FANTASY_LEAGUE_FOR_AUCTION = gql`
  mutation DeleteFantasyLeagueForAuction($auctionId: ID!) {
    deleteFantasyLeagueForAuction(auctionId: $auctionId) {
      ok
      sourceAuctionId
    }
  }
`;

export const UPDATE_FANTASY_BRANDING = gql`
  mutation UpdateFantasyBranding($slug: String!, $presentedBy: String, $prizeSummary: String) {
    updateFantasyBranding(slug: $slug, presentedBy: $presentedBy, prizeSummary: $prizeSummary) {
      presentedBy
      prizeSummary
    }
  }
`;