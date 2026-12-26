import { gql } from '@apollo/client';

export const FANTASY_LEAGUE_BY_AUCTION = gql`
  query FantasyLeagueByAuction($auctionId: ID!) {
    fantasyLeagueByAuction(auctionId: $auctionId) {
      slug
      name
      status
      kickoffDate
      auctionDate
    }
  }
`;

export const FANTASY_LEAGUES = gql`
  query FantasyLeagues {
    fantasyLeagues {
      leagueId
      slug
      name
      edition
      status
      eventDates
      description
      auctionDate
      kickoffDate
      participantCount
      isAdmin
      canOrganise
    }
  }
`;

export const FANTASY_LEAGUE_STATE = gql`
  query FantasyLeagueState($slug: String!) {
    fantasyLeagueState(slug: $slug) {
      isAdmin
      canOrganise
      fanCount
      seasonVoters
      serverTime
      league {
        leagueId
        slug
        name
        edition
        status
        auctionDate
        kickoffDate
        seasonOpensAt
        seasonClosesAt
        seasonLockedAt
        predictionMinutes
        sourceAuctionId
        eventDates
        description
        presentedBy
        prizeSummary
      }
      teams {
        fantasyTeamId
        name
      }
      players {
        fantasyPlayerId
        fantasyTeamId
        name
        active
      }
      matches {
        matchId
        seq
        teamA
        teamB
        teamAName
        teamBName
        isFinal
        status
        closesAt
        winnerId
        batterId
        bowlerId
        pomId
        fighterId
        scoreA
        scoreB
        combinedRuns
        cricUrl
      }
      leaderboard {
        id
        displayName
        rank
        points
        matchPoints
        seasonPoints
      }
      sharedSeasonPicks {
        displayName
        first
        second
        third
        batter
        bowler
        fielder
        mvp
      }
      matchPulseJson
      seasonPulse {
        count
        first {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
        second {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
        third {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
        batter {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
        bowler {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
        fielder {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
        mvp {
          total
          visible
          options {
            candidate
            votes
            percent
          }
        }
      }
      progress {
        checkpointsJson
        historyJson
      }
      rules {
        seasonMax
        matchMax
      }
    }
  }
`;

export const MY_FANTASY_ENTRY = gql`
  query MyFantasyEntry($slug: String!) {
    myFantasyEntry(slug: $slug) {
      joined
      season {
        firstId
        secondId
        thirdId
        batterId
        bowlerId
        fielderId
        mvpId
        shareAfterLock
      }
      matchPredictions {
        matchId
        winnerId
        batterId
        bowlerId
        pomId
        fighterId
        finalGuess
      }
      matchScores {
        matchId
        points
        winHit
        batterHit
        bowlerHit
        pomHit
        fighterHit
      }
      seasonScore {
        points
      }
      follow {
        teamId
        playerId
      }
    }
  }
`;

export const FANTASY_AUDIT = gql`
  query FantasyAudit($slug: String!) {
    fantasyAudit(slug: $slug) {
      occurredAt
      action
      actor
      details
    }
  }
`;