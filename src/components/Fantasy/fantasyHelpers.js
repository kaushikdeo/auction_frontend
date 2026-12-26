import React from 'react';

/** Plain div wrapper (AFL demo used arbitrary tags; must be PascalCase for React). */
export function Motion({ className, children, style, ...rest }) {
  return (
    <div className={className} style={style} {...rest}>
      {children}
    </div>
  );
}

export const istCalendarDate = (at = Date.now()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(at));

export const fmtIst = (d) => {
  if (!d) return 'TBA';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return String(d);
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(x)} IST`;
};

export const teamName = (state, id) => state?.teams?.find((t) => t.fantasyTeamId === id)?.name || 'TBA';

export const playerName = (state, id) => {
  const p = state?.players?.find((x) => x.fantasyPlayerId === id);
  if (!p) return 'Not awarded';
  const dup = state.players.filter((x) => x.name.toLowerCase() === p.name.toLowerCase());
  return dup.length > 1 ? `${p.name} (${teamName(state, p.fantasyTeamId)})` : p.name;
};

export const parseMatchPulse = (json) => {
  try {
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
};

export const isSeasonManuallyLocked = (league) => Boolean(league?.seasonLockedAt);

export const seasonBallotsOpen = (league) =>
  leagueStatus(league) === 'open' &&
  !isSeasonManuallyLocked(league) &&
  Date.parse(league.seasonOpensAt) <= Date.now() &&
  Date.parse(league.seasonClosesAt) >= Date.now();

export const seasonRoundOpen = (league) =>
  ['open', 'live'].includes(leagueStatus(league)) &&
  !isSeasonManuallyLocked(league) &&
  Date.parse(league.seasonOpensAt) <= Date.now() &&
  Date.parse(league.seasonClosesAt) >= Date.now();

export const seasonRoundPending = (league) =>
  ['open', 'live'].includes(leagueStatus(league)) &&
  !isSeasonManuallyLocked(league) &&
  Date.parse(league.seasonOpensAt) > Date.now();

export const seasonRoundClosed = (league) => {
  if (leagueStatus(league) === 'draft') return false;
  if (seasonRoundOpen(league) || seasonRoundPending(league)) return false;
  return true;
};

export const seasonStatusPill = (league) => {
  if (seasonRoundOpen(league)) return { text: 'ROUND 1 OPEN', hot: true };
  if (leagueStatus(league) === 'draft' || seasonRoundPending(league))
    return { text: 'AWAITING AUCTION', locked: true };
  return { text: 'ROUND 1 CLOSED', locked: true };
};

export const seasonBallotEmptyCopy = (league) => {
  if (leagueStatus(league) === 'draft') return 'Team lists will be revealed on auction day.';
  if (seasonRoundPending(league))
    return 'Round 1 opens on auction day. Seal your seven predictions once the window opens.';
  if (seasonRoundClosed(league)) return 'Round 1 has closed. New submissions are not possible.';
  return 'Round 1 has closed. New submissions are not possible.';
};

export const kickoffDayReached = (league) =>
  Boolean(league?.kickoffDate) &&
  Date.now() >= Date.parse(`${league.kickoffDate}T00:00:00+05:30`);

export const leagueStatus = (league) => (league?.status || '').toLowerCase();

export const canOpenFantasyMatch = (league) =>
  ['open', 'live'].includes(leagueStatus(league)) &&
  !seasonBallotsOpen(league) &&
  kickoffDayReached(league);

export const listMatchDeskBlockers = (league) => {
  const blockers = [];
  if (leagueStatus(league) === 'draft') {
    blockers.push({
      headline: 'Complete Step 1 first',
      body: 'Use Reveal & open Round 1 in the Step 1 panel above. Match desk needs status OPEN.',
    });
    return blockers;
  }
  if (seasonBallotsOpen(league)) {
    blockers.push({
      headline: 'Lock Round 1 first',
      body: 'Step 2: lock Round 1 (or wait for the automatic IST cutoff) before opening a fixture.',
    });
  }
  if (!kickoffDayReached(league)) {
    blockers.push({
      headline: 'Kickoff day not reached',
      body: `Today (IST): ${istCalendarDate()}. Step 3 opens at midnight IST on kickoff day (${league.kickoffDate}). Round 1 cutoff: ${fmtIst(league.seasonClosesAt)}.`,
    });
  }
  return blockers;
};

export const matchDeskBlockReason = (league) => listMatchDeskBlockers(league)[0] || null;

export const openMatchSubmitBlockReason = (league, hasOpenPredictionWindow) => {
  if (hasOpenPredictionWindow) return 'Close or start the current open prediction window first.';
  if (leagueStatus(league) === 'draft') return 'Complete Step 1: reveal squads and open Round 1.';
  if (seasonBallotsOpen(league)) return 'Lock Round 1 (Step 2) before opening match-day predictions.';
  if (!kickoffDayReached(league))
    return `Opens at 12:00 AM IST on ${league.kickoffDate} (today IST: ${istCalendarDate()}).`;
  return null;
};

export const scheduleOutOfSyncWithKickoff = (league) => {
  if (!league?.kickoffDate || !league?.seasonClosesAt) return false;
  const derived = new Date(Date.parse(`${league.kickoffDate}T00:00:00+05:30`) - 1).toISOString();
  return derived !== league.seasonClosesAt;
};

export const HUB_TABS = [
  ['overview', 'Overview'],
  ['season', 'Round 1'],
  ['dugout', 'My Dugout'],
  ['matches', 'Match centre'],
  ['squads', 'Squads'],
  ['board', 'Leaderboard'],
  ['pulse', 'Fan Pulse'],
  ['rules', 'Rules'],
];

export const sectionHead = (title, sub = '', action = null) => (
  <div className="section-head hub-section-head">
    <div className="section-head-main">
      <div className="eyebrow">Aryavarta Fantasy League</div>
      <h2>{title}</h2>
      {sub && action ? <p className="section-head-sub note">{sub}</p> : null}
    </div>
    {action ? (
      <div className="section-head-aside">{action}</div>
    ) : sub ? (
      <p className="section-head-aside-text">{sub}</p>
    ) : null}
  </div>
);

export const fmtMatchRemaining = (closesAt) => {
  const ms = new Date(closesAt).getTime() - Date.now();
  if (ms <= 0) return 'Closed';
  const min = Math.ceil(ms / 60000);
  if (min < 60) return `${min} min left`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return `${h}h ${r}m left`;
};