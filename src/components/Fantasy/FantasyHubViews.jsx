import React from 'react';
import { Form, Checkbox, InputNumber } from 'antd';
import FantasySelect from './FantasySelect';
import FantasyPollCard from './FantasyPollCard';
import {
  fmtIst,
  teamName,
  playerName,
  parseMatchPulse,
  seasonRoundOpen,
  seasonRoundClosed,
  seasonStatusPill,
  seasonBallotEmptyCopy,
  leagueStatus,
  sectionHead,
  fmtMatchRemaining,
  Motion,
} from './fantasyHelpers';

const MATCH_AWARD_FIELDS = [
  ['batterId', 'Best Batter', 3],
  ['bowlerId', 'Best Bowler', 3],
  ['pomId', 'Player of the Match', 4],
  ['fighterId', 'Fighter of the Match', 2],
];

const Btn = ({ children, primary, small, onClick, type = 'button', htmlType }) => (
  <button
    type={htmlType || type}
    className={`btn${primary ? ' primary' : ''}${small ? ' small' : ''}`}
    onClick={onClick}
  >
    {children}
  </button>
);

const pollFragment = (title, poll, pick) => <FantasyPollCard title={title} poll={poll} myPick={pick} />;

export const FantasyOverviewTab = ({ state, setTab, ensureJoin, me }) => {
  const { league } = state;
  const m = [...state.matches].filter((x) => x.status !== 'void').at(-1);
  const leaders = (state.leaderboard || []).slice(0, 3);
  return (
    <>
      <Motion className="hero">
        <section className="panel feature">
          <Motion className="eyebrow">
            {league.edition || 'Tournament'} · {league.name}
          </Motion>
          <h1>
            Predict the game.
            <br />
            <span>Own the bragging rights.</span>
          </h1>
          <p>
            Meet the squads, seal your season and match predictions, track the fan vote and climb the leaderboard.
          </p>
          <Motion className="pills">
            <span className="pill hot">{league.status.toUpperCase()}</span>
            <span className="pill">{league.eventDates || 'Dates TBA'}</span>
            <span className="pill">Verified CricHeroes results</span>
          </Motion>
          <Motion className="actions">
            <Btn
              primary
              onClick={async () => {
                try {
                  await ensureJoin();
                } catch {
                  /* toast shown in ensureJoin */
                }
                setTab('season');
              }}
            >
              Predict & play
            </Btn>
            <Btn onClick={() => setTab('board')}>View fan leaderboard</Btn>
          </Motion>
        </section>
        <aside className="panel">
          <Motion className="eyebrow">{league.name} · fan stats</Motion>
          <Motion className="stats">
            <Motion className="stat">
              <b>{state.teams.length}</b>
              <span>Teams</span>
            </Motion>
            <Motion className="stat">
              <b>{state.players.length}</b>
              <span>Players</span>
            </Motion>
            <Motion className="stat">
              <b>{state.fanCount}</b>
              <span>Registered fans</span>
            </Motion>
            <Motion className="stat">
              <b>{state.matches.length}</b>
              <span>Fixtures opened</span>
            </Motion>
          </Motion>
          {!me?.joined ? (
            <Motion className="actions" style={{ marginTop: 12 }}>
              <Btn primary onClick={ensureJoin}>Join this league</Btn>
            </Motion>
          ) : null}
        </aside>
      </Motion>
      <Motion className="content">
        <Motion className="card spotlight">
          <Motion className="eyebrow">THE PRE-TOURNAMENT BUZZ</Motion>
          <h3>{state.seasonPulse?.count || 0} fans have made their Round 1 predictions</h3>
          <p>Back your favourites, discover the crowd&apos;s picks and see which players the residents believe in.</p>
          <Motion className="actions">
            <Btn primary onClick={() => setTab('season')}>My picks vs the crowd</Btn>
            <Btn onClick={() => setTab('pulse')}>See Fan Pulse</Btn>
          </Motion>
        </Motion>
        <Motion className="grid2">
          <Motion className="card">
            <Motion className="eyebrow">Round 1: season-long picks</Motion>
            <h3>Start predicting before the first ball</h3>
            <p>An ordered top three, plus Best Batsman, Bowler, Fielder and MVP.</p>
            <Motion className="pillrow">
              <span className="pill">Up to {state.rules?.seasonMax || 75} points</span>
              <span className="pill">Closes {fmtIst(league.seasonClosesAt)}</span>
            </Motion>
            <Motion className="actions">
              <Btn primary onClick={() => setTab('season')}>View Round 1</Btn>
            </Motion>
          </Motion>
          <Motion className="card">
            <Motion className="eyebrow">Match day</Motion>
            <h3>Pick. Submit once. Follow the results.</h3>
            <p>Five CricHeroes match awards and a live scoreboard.</p>
            <Motion className="actions">
              <Btn primary onClick={() => setTab('matches')}>Open match centre</Btn>
            </Motion>
          </Motion>
        </Motion>
        <Motion className="grid2" style={{ marginTop: 15 }}>
          <Motion className="card">
            <h3>Latest match</h3>
            {m ? (
              <>
                <Motion className="versus">
                  <span>{m.teamAName}</span>
                  <span className="vs">VS</span>
                  <span>{m.teamBName}</span>
                </Motion>
                <p>
                  Status: {m.status} · Match {m.seq}
                </p>
              </>
            ) : (
              <p>No matches opened yet.</p>
            )}
          </Motion>
          <Motion className="card">
            <h3>Fan leaderboard leaders</h3>
            {leaders.length
              ? leaders.map((x) => (
                  <Motion className="rule" key={x.id}>
                    <b className="lime">#{x.rank}</b> {x.displayName}{' '}
                    <span style={{ float: 'right' }}>{x.points} pts</span>
                  </Motion>
                ))
              : (
                <p>Fan rankings begin when the first CricHeroes match result is published.</p>
              )}
          </Motion>
        </Motion>
      </Motion>
    </>
  );
};


export const FantasySeasonTab = ({ state, me, onSeasonSubmit }) => {
  const { league } = state;
  const active = seasonRoundOpen(league);
  const roundClosed = !active && leagueStatus(league) !== 'draft';
  const sp = state.seasonPulse || {};
  const pill = seasonStatusPill(league);
  const comparisons = [
    ['Predicted champion', sp.first, me?.season ? teamName(state, me.season.firstId) : ''],
    ['Predicted runner-up', sp.second, me?.season ? teamName(state, me.season.secondId) : ''],
    ['Predicted third place', sp.third, me?.season ? teamName(state, me.season.thirdId) : ''],
    ['Best Batsman', sp.batter, me?.season ? playerName(state, me.season.batterId) : ''],
    ['Best Bowler', sp.bowler, me?.season ? playerName(state, me.season.bowlerId) : ''],
    ['Best Fielder', sp.fielder, me?.season ? playerName(state, me.season.fielderId) : ''],
    ['Tournament MVP', sp.mvp, me?.season ? playerName(state, me.season.mvpId) : ''],
  ];
  const pollsUnlocked = Boolean(me?.season) || roundClosed;
  const players = state.players.filter((p) => p.active);
  const voters = state.seasonVoters || [];
  const shared = state.sharedSeasonPicks || [];

  return (
    <Motion className="content season-layout">
      {sectionHead(
        'Round 1 · Predict the podium',
        'Seven predictions, one sealed ballot. Your choices vs the crowd — from auction day until the night before kickoff.'
      )}
      <Motion className="grid2 season-top">
        <section className="card highlight season-challenge">
          <Motion className="eyebrow">Pre-tournament challenge</Motion>
          <h3>Pick the top THREE teams in order</h3>
          <p className="note season-lead">
            Who finishes 1st, 2nd and 3rd? Then predict the four official CricHeroes tournament awards.
          </p>
          <Motion className="grid2 season-stats">
            <div>
              <Motion className="bigNo">75</Motion>
              <Motion className="note">Maximum season points</Motion>
            </div>
            <div>
              <Motion className="bigNo">{sp.count || 0}</Motion>
              <Motion className="note">Round 1 ballots</Motion>
            </div>
          </Motion>
          <Motion className="break" />
          <span className={`pill${pill.hot ? ' hot' : pill.locked ? ' locked' : ''}`}>{pill.text}</span>
          <p className="note season-schedule">
            Auction: {league.auctionDate || 'TBC'} · First match: {league.kickoffDate || 'TBC'}
            <br />
            <strong>Automatic cutoff:</strong> {fmtIst(league.seasonClosesAt)}
          </p>
        </section>
        <section className="card season-ballot-card">
          <h3>{me?.season ? 'Your sealed Round 1 ballot' : 'Your seven Round 1 predictions'}</h3>
          {me?.season ? (
            <>
              <Motion className="callout">
                <strong>Submitted &amp; locked. No edits allowed.</strong>{' '}
                {me.season.shareAfterLock
                  ? 'You chose to show your picks publicly after closure.'
                  : 'Your named choices stay private.'}
              </Motion>
              {[
                ['1st place', teamName(state, me.season.firstId)],
                ['2nd place', teamName(state, me.season.secondId)],
                ['3rd place', teamName(state, me.season.thirdId)],
                ['Best Batsman', playerName(state, me.season.batterId)],
                ['Best Bowler', playerName(state, me.season.bowlerId)],
                ['Best Fielder', playerName(state, me.season.fielderId)],
                ['MVP', playerName(state, me.season.mvpId)],
              ].map(([a, b]) => (
                <Motion className="rule" key={a}>
                  {a}
                  <strong className="lime" style={{ float: 'right' }}>
                    {b}
                  </strong>
                </Motion>
              ))}
            </>
          ) : active ? (
            <Form layout="vertical" className="fantasy-form season-form" onFinish={onSeasonSubmit}>
              <Motion className="callout">
                <strong>Choose three different teams.</strong> Exact order earns the most points. Correct top-three team
                in a different position earns 2 points.
              </Motion>
              <Form.Item name="firstId" label="1st place · 15 pts" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" options={state.teams.map((t) => ({ value: t.fantasyTeamId, label: t.name }))} />
              </Form.Item>
              <Form.Item name="secondId" label="2nd place · 10 pts" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" options={state.teams.map((t) => ({ value: t.fantasyTeamId, label: t.name }))} />
              </Form.Item>
              <Form.Item name="thirdId" label="3rd place · 5 pts" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" options={state.teams.map((t) => ({ value: t.fantasyTeamId, label: t.name }))} />
              </Form.Item>
              {[
                ['batterId', 'Best Batsman', 10],
                ['bowlerId', 'Best Bowler', 10],
                ['fielderId', 'Best Fielder', 10],
                ['mvpId', 'Player of Tournament (MVP)', 15],
              ].map(([field, label, pts]) => (
                <Form.Item
                  key={field}
                  name={field}
                  label={`${label} · ${pts} pts`}
                  rules={[{ required: true, message: 'Required' }]}
                >
                  <FantasySelect
                    className="control"
                    options={players.map((p) => ({
                      value: p.fantasyPlayerId,
                      label: playerName(state, p.fantasyPlayerId),
                    }))}
                  />
                </Form.Item>
              ))}
              <Form.Item name="shareAfterLock" valuePropName="checked" className="season-checkbox">
                <Checkbox>Optional: show my seven choices with my nickname once Round 1 closes.</Checkbox>
              </Form.Item>
              <Form.Item
                name="confirmed"
                valuePropName="checked"
                rules={[
                  {
                    validator: (_, v) =>
                      v ? Promise.resolve() : Promise.reject(new Error('Confirm this is your final submission')),
                  },
                ]}
                className="season-checkbox"
              >
                <Checkbox>This is my FINAL submission. I cannot change my picks.</Checkbox>
              </Form.Item>
              <Btn primary htmlType="submit">
                Submit &amp; lock all seven predictions
              </Btn>
            </Form>
          ) : (
            <Motion className="empty season-empty">{seasonBallotEmptyCopy(league)}</Motion>
          )}
        </section>
      </Motion>

      <section className="card season-fan-pulse">
        <header className="season-pulse-head">
          <div className="season-pulse-head-main">
            <Motion className="eyebrow">Fan Pulse</Motion>
            <h2>Who is Aryavarta backing?</h2>
          </div>
          <p className="submissions-count">{sp.count || 0} submissions</p>
        </header>
        {pollsUnlocked ? (
          <Motion className="season-poll-grid">
            {comparisons.map(([title, data, pick]) => (
              <FantasyPollCard key={title} title={title} poll={data} myPick={pick} />
            ))}
          </Motion>
        ) : (
          <Motion className="empty season-empty">
            <b>Submit your own picks first to unlock all seven polls.</b>
            <br />
            See how your podium and award choices compare with the crowd.
          </Motion>
        )}
      </section>

      <Motion className="grid2 season-rollcall">
        <Motion className="card">
          <h3>Who&apos;s submitted?</h3>
          <p className="note">
            Everyone can see the participant roll-call. Individual choices stay private unless consented after closure.
          </p>
          {voters.length ? (
            voters.map((n) => (
              <span key={n} className="person">
                {n}
              </span>
            ))
          ) : (
            <p className="note">No predictions submitted yet.</p>
          )}
        </Motion>
        <Motion className="card">
          <h3>Friends sharing their picks</h3>
          {!roundClosed ? (
            <p className="note">After the 23:59 IST cutoff the optional reveal becomes available.</p>
          ) : shared.length ? (
            shared.map((x) => (
              <Motion className="rule" key={x.displayName}>
                <b>{x.displayName}</b>
                <Motion className="note">
                  Podium: {x.first} / {x.second} / {x.third}
                  <br />
                  Best Batsman: {x.batter} · Bowler: {x.bowler}
                  <br />
                  Fielder: {x.fielder} · MVP: {x.mvp}
                </Motion>
              </Motion>
            ))
          ) : (
            <p className="note">No residents have opted in to share their selections.</p>
          )}
        </Motion>
      </Motion>
    </Motion>
  );
};

export const FantasySquadsTab = ({ state }) => (
  <Motion className="content">
    {sectionHead('Teams & players', 'Official squad lists')}
    <Motion className="grid3">
      {state.teams.map((t) => (
        <Motion className="team" key={t.fantasyTeamId}>
          <Motion className="eyebrow">Official squad</Motion>
          <h3>{t.name}</h3>
          <Motion className="note">
            {state.players.filter((p) => p.fantasyTeamId === t.fantasyTeamId).length} players
          </Motion>
          <Motion className="roster">
            {state.players
              .filter((p) => p.fantasyTeamId === t.fantasyTeamId)
              .map((p) => (
                <span key={p.fantasyPlayerId} className="person">
                  {p.name}
                </span>
              ))}
          </Motion>
        </Motion>
      ))}
    </Motion>
    {!state.teams.length ? <Motion className="empty">Squads will appear when revealed.</Motion> : null}
  </Motion>
);

export const FantasyMatchesTab = ({ state, me, onMatchSubmit, refetch }) => {
  const ms = [...state.matches].reverse();
  const matchPulse = parseMatchPulse(state.matchPulseJson);

  return (
    <Motion className="content match-centre-layout">
      {sectionHead(
        'Match centre',
        'The organiser opens whichever two teams play next; no fixed draw is required.',
        <Btn small onClick={refetch}>
          Refresh results
        </Btn>
      )}
      {!ms.length ? (
        <Motion className="empty match-centre-empty">
          Fixtures appear here as organisers select teams and open match predictions.
        </Motion>
      ) : (
        <Motion className="grid2 match-centre-grid">
          {ms.map((m) => {
            const mine = me?.matchPredictions?.find((x) => x.matchId === m.matchId);
            const open = m.status === 'open' && new Date(m.closesAt) > new Date();
            const pulse = matchPulse[m.matchId];
            const pickCount = pulse?.count || 0;
            const matchPlayers = state.players.filter(
              (p) => [m.teamA, m.teamB].includes(p.fantasyTeamId) && p.active
            );
            const playerOpts = matchPlayers.map((p) => ({
              value: p.fantasyPlayerId,
              label: playerName(state, p.fantasyPlayerId),
            }));
            const statusLabel = open
              ? 'PREDICTIONS OPEN'
              : m.status === 'open'
                ? 'PICKS LOCKED'
                : m.status.toUpperCase();
            const scoreRow = me?.matchScores?.find((s) => s.matchId === m.matchId);

            return (
              <article key={m.matchId} className={`match ${open ? 'highlight' : ''}`}>
                <div className="matchmeta">
                  <span className="pill">
                    Match {m.seq}
                    {m.isFinal ? ' · GRAND FINAL' : ''}
                  </span>
                  <span
                    className={`status${open ? ' live' : m.status === 'published' ? ' locked' : ''}`}
                  >
                    {statusLabel}
                  </span>
                </div>
                <div className="versus">
                  <span>{m.teamAName}</span>
                  <span className="vs">VS</span>
                  <span>{m.teamBName}</span>
                </div>
                <div className="timeline">
                  <span className="note">
                    {m.status === 'published'
                      ? `Official winner: ${m.winnerId ? teamName(state, m.winnerId) : 'Tie / no result'}`
                      : `Deadline: ${open ? fmtMatchRemaining(m.closesAt) : 'Closed'}`}
                  </span>
                  <span className="note">{pickCount} picks</span>
                </div>
                {m.status === 'published' ? (
                  <>
                    <Motion className="break" />
                    <p className="note">
                      Best Batter: {playerName(state, m.batterId)} · Best Bowler:{' '}
                      {playerName(state, m.bowlerId)}
                      <br />
                      Player of Match: {playerName(state, m.pomId)} · Fighter:{' '}
                      {playerName(state, m.fighterId)}
                    </p>
                    {m.cricUrl ? (
                      <a href={m.cricUrl} target="_blank" rel="noreferrer">
                        Open official CricHeroes scorecard
                      </a>
                    ) : null}
                  </>
                ) : null}
                {mine ? (
                  <Motion className="callout">
                    <strong>Your predictions are sealed.</strong>
                    <p className="note">
                      Winner: {teamName(state, mine.winnerId)} · Best Batter:{' '}
                      {playerName(state, mine.batterId)} · Best Bowler: {playerName(state, mine.bowlerId)}
                      <br />
                      PoM: {playerName(state, mine.pomId)} · Fighter: {playerName(state, mine.fighterId)}
                    </p>
                  </Motion>
                ) : open ? (
                  <Form
                    layout="vertical"
                    className="fantasy-form match-form"
                    onFinish={(v) => onMatchSubmit(m.matchId, v)}
                  >
                    <Form.Item name="winnerId" label="Match winner · 5 pts" rules={[{ required: true }]}>
                      <FantasySelect
                        className="control"
                        options={[
                          { value: m.teamA, label: m.teamAName },
                          { value: m.teamB, label: m.teamBName },
                        ]}
                      />
                    </Form.Item>
                    {MATCH_AWARD_FIELDS.map(([field, label, pts]) => (
                      <Form.Item
                        key={field}
                        name={field}
                        label={`${label} · ${pts} pts`}
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <FantasySelect className="control" options={playerOpts} />
                      </Form.Item>
                    ))}
                    {m.isFinal ? (
                      <Form.Item
                        name="finalGuess"
                        label="Combined match runs · tie-break only"
                        rules={[{ required: true, message: 'Required' }]}
                      >
                        <InputNumber className="control" min={0} max={2000} style={{ width: '100%' }} />
                      </Form.Item>
                    ) : null}
                    <Form.Item
                      name="confirmed"
                      valuePropName="checked"
                      rules={[
                        {
                          validator: (_, v) =>
                            v ? Promise.resolve() : Promise.reject(new Error('Confirm your submission')),
                        },
                      ]}
                    >
                      <Checkbox>Submit once. I cannot change these five predictions.</Checkbox>
                    </Form.Item>
                    <Btn primary htmlType="submit">
                      Submit &amp; lock predictions
                    </Btn>
                  </Form>
                ) : (
                  <p className="note match-closed-note">
                    {m.status === 'void'
                      ? 'This match was cancelled.'
                      : 'No further submissions accepted.'}
                  </p>
                )}
                {scoreRow ? (
                  <div className="score-recap">
                    <strong>
                      You earned {scoreRow.points}/17 points in Match {m.seq}
                    </strong>
                    <div className="recap-chips">
                      {[
                        ['Winner', scoreRow.winHit, 5],
                        ['Best Batter', scoreRow.batterHit, 3],
                        ['Best Bowler', scoreRow.bowlerHit, 3],
                        ['Player of Match', scoreRow.pomHit, 4],
                        ['Fighter', scoreRow.fighterHit, 2],
                      ].map(([label, hit, pts]) => (
                        <span key={label} className={`recap-chip ${hit ? 'hit' : 'miss'}`}>
                          {hit ? '✓' : '×'} {label} {hit ? `+${pts}` : '0'}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </Motion>
      )}
    </Motion>
  );
};

export const FantasyBoardTab = ({ state }) => {
  const rows = state.leaderboard || [];
  return (
    <Motion className="content">
      {sectionHead(
        'Fan standings · Your bragging rights',
        'Fans who sealed a Round 1 ballot. Points update after each verified result.'
      )}
      {!rows.length ? (
        <Motion className="card highlight">
          <Motion className="eyebrow">Waiting for the first official match result</Motion>
          <h3>Round 1 starts the rivalry</h3>
        </Motion>
      ) : (
        <Motion className="tablewrap">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Position</th>
                <th>Resident</th>
                <th>Points</th>
                <th>Match pts</th>
                <th>Season pts</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="rank">{r.rank}</span>
                  </td>
                  <td>{r.displayName}</td>
                  <td>
                    <strong className="lime">{r.points}</strong>
                  </td>
                  <td>{r.matchPoints}</td>
                  <td>{r.seasonPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Motion>
      )}
    </Motion>
  );
};

export const FantasyPulseTab = ({ state, me, setTab }) => {
  const sp = state.seasonPulse || {};
  const seasonViewable = !!me?.season || !seasonRoundOpen(state.league);
  const my = me?.season;
  const matchPulse = parseMatchPulse(state.matchPulseJson);
  return (
    <Motion className="content">
      {sectionHead('Fan Pulse · The crowd has spoken', 'Live percentages and boldest fan favourites.')}
      {seasonViewable ? (
        <Motion className="grid2">
          {[
            ['1st place', sp.first, my ? teamName(state, my.firstId) : ''],
            ['2nd place', sp.second, my ? teamName(state, my.secondId) : ''],
            ['3rd place', sp.third, my ? teamName(state, my.thirdId) : ''],
            ['Best Batsman', sp.batter, my ? playerName(state, my.batterId) : ''],
            ['Best Bowler', sp.bowler, my ? playerName(state, my.bowlerId) : ''],
            ['Best Fielder', sp.fielder, my ? playerName(state, my.fielderId) : ''],
            ['Tournament MVP', sp.mvp, my ? playerName(state, my.mvpId) : ''],
          ].map(([title, p, pick]) => (
            <div key={title}>{pollFragment(title, p, pick)}</div>
          ))}
        </Motion>
      ) : (
        <Motion className="empty">
          <b>Seal your own Round 1 ballot to unlock the crowd&apos;s predictions.</b>
          <Motion className="actions" style={{ justifyContent: 'center' }}>
            <Btn primary onClick={() => setTab('season')}>
              Make my predictions
            </Btn>
          </Motion>
        </Motion>
      )}
      <h2 style={{ marginTop: 23 }}>Match-by-match fan pulse</h2>
      <Motion className="grid2">
        {state.matches.map((m) => {
          const p = matchPulse[m.matchId];
          return (
            <Motion className="card" key={m.matchId}>
              <Motion className="eyebrow">Match {m.seq}</Motion>
              <h3>
                {m.teamAName} vs {m.teamBName}
              </h3>
              {pollFragment('Predicted winner', p?.winner, '')}
            </Motion>
          );
        })}
      </Motion>
      <Motion className="grid2" style={{ marginTop: 15 }}>
        <Motion className="card">
          <h3>Round 1 submission roll-call</h3>
          {(state.seasonVoters || []).map((n) => (
            <span key={n} className="person">
              {n}
            </span>
          ))}
        </Motion>
        <Motion className="card">
          <h3>Publicly revealed picks</h3>
          {(state.sharedSeasonPicks || []).map((x) => (
            <Motion className="rule" key={x.displayName}>
              <b>{x.displayName}</b>
              <Motion className="note">
                Podium: {x.first} / {x.second} / {x.third}
              </Motion>
            </Motion>
          ))}
        </Motion>
      </Motion>
    </Motion>
  );
};

export const FantasyRulesTab = ({ state }) => {
  const t = state.league;
  const rules = [
    ['Correct champion in 1st', 15],
    ['Correct runner-up in 2nd', 10],
    ['Correct 3rd-placed team', 5],
    ['Correct podium team in another position', 2],
    ['Best Batsman of tournament', 10],
    ['Best Bowler of tournament', 10],
    ['Best Fielder of tournament', 10],
    ['Tournament MVP', 15],
  ];
  const matchRules = [
    ['Correct winning team', 5],
    ['CricHeroes Best Batter', 3],
    ['CricHeroes Best Bowler', 3],
    ['Player of the Match', 4],
    ['Fighter of the Match', 2],
  ];
  return (
    <Motion className="content">
      {sectionHead('How points work')}
      <Motion className="grid2">
        <Motion className="card">
          <Motion className="eyebrow">Round 1 · Auction day to kickoff minus one day</Motion>
          <h3>Up to {state.rules?.seasonMax || 75} points</h3>
          {rules.map(([a, b]) => (
            <Motion className="rule" key={a}>
              {a}
              <strong className="lime" style={{ float: 'right' }}>
                {b}
              </strong>
            </Motion>
          ))}
          <p className="note">Opens {t.auctionDate} · closes {fmtIst(t.seasonClosesAt)}.</p>
        </Motion>
        <Motion className="card">
          <Motion className="eyebrow">Round 2 · Each match</Motion>
          <h3>Up to {state.rules?.matchMax || 17} points per match</h3>
          {matchRules.map(([a, b]) => (
            <Motion className="rule" key={a}>
              {a}
              <strong className="lime" style={{ float: 'right' }}>
                {b}
              </strong>
            </Motion>
          ))}
        </Motion>
      </Motion>
      <Motion className="callout">
        Free entry. One irreversible ballot per round or fixture. Rankings update when CricHeroes awards are verified.
      </Motion>
    </Motion>
  );
};

const DUGOUT_AWARD_KEYS = [
  ['Best Batter', 'batterId'],
  ['Best Bowler', 'bowlerId'],
  ['Player of Match', 'pomId'],
  ['Fighter of Match', 'fighterId'],
];

export const FantasyDugoutTab = ({ state, me, onFollow }) => {
  const [form] = Form.useForm();
  const follow = me?.follow;
  const teamId = follow?.teamId;
  const playerId = follow?.playerId;
  const selectedTeamId = Form.useWatch('teamId', form);
  const fanPlayer = playerId ? state.players.find((p) => p.fantasyPlayerId === playerId) : null;
  const squadPlayers = state.players.filter(
    (p) => p.active && p.fantasyTeamId === selectedTeamId
  );
  const playerOptions = squadPlayers.map((p) => ({
    value: p.fantasyPlayerId,
    label: playerName(state, p.fantasyPlayerId),
  }));

  const teamInMatch = (m, tid) => tid && (m.teamA === tid || m.teamB === tid);
  const played = state.matches.filter((m) => m.status === 'published' && teamInMatch(m, teamId));
  const upcoming = state.matches.filter(
    (m) => ['open', 'live', 'awaiting'].includes(m.status) && teamInMatch(m, teamId)
  );
  const awardCounts = fanPlayer
    ? DUGOUT_AWARD_KEYS.map(([label, key]) => ({
        label,
        count: played.filter((m) => m[key] === playerId).length,
      }))
    : [];
  const mvpPulse = state.seasonPulse?.mvp;
  const heroShare =
    fanPlayer && mvpPulse?.visible
      ? mvpPulse.options?.find((x) => x.candidate === fanPlayer.name)
      : null;

  return (
    <Motion className="content dugout-layout">
      {sectionHead(
        'My Dugout · Personalise your Fan League',
        'Follow a family member, a friend or your favourite team. This does not affect any prediction points.'
      )}
      <Motion className="grid2 dugout-top">
        <Motion className="card highlight">
          <Motion className="eyebrow">YOUR SUPPORT CORNER</Motion>
          <h3>{follow ? teamName(state, teamId) : 'Pick your team to cheer'}</h3>
          {follow ? (
            <>
              <Motion className="bigNo" style={{ fontSize: 27 }}>
                {fanPlayer ? fanPlayer.name : 'Whole team'}
              </Motion>
              <p className="note">
                {played.length} completed match{played.length === 1 ? '' : 'es'} for your team in this
                competition.
              </p>
              <p className="note">
                {heroShare
                  ? `${heroShare.percent}% of the fan vote backed ${fanPlayer.name} as Player of the Tournament.`
                  : 'Follow official award results as they are announced from CricHeroes.'}
              </p>
            </>
          ) : (
            <p className="note">
              Pick the team or player you care about. We will bring their next fixture and award highlights
              into one place.
            </p>
          )}
          {upcoming.length ? (
            <Motion className="callout">
              Upcoming:{' '}
              {upcoming
                .map((m) => `${m.teamAName} vs ${m.teamBName}`)
                .join(' · ')}
            </Motion>
          ) : null}
        </Motion>
        <Motion className="card">
          <h3>My team &amp; player</h3>
          <Form
            form={form}
            layout="vertical"
            className="fantasy-form"
            onFinish={onFollow}
            initialValues={{ teamId, playerId: playerId || undefined }}
          >
            <Form.Item name="teamId" label="Which team are you supporting?" rules={[{ required: true }]}>
              <FantasySelect
                className="control"
                options={state.teams.map((t) => ({ value: t.fantasyTeamId, label: t.name }))}
                onChange={() => form.setFieldsValue({ playerId: undefined })}
              />
            </Form.Item>
            <Form.Item name="playerId" label="Who is your player to watch? (optional)">
              <FantasySelect
                className="control"
                allowClear
                disabled={!selectedTeamId}
                placeholder={selectedTeamId ? 'Follow the whole team' : 'Select a team first'}
                options={playerOptions}
              />
            </Form.Item>
            <p className="note">
              You can update who you follow at any time. Your prediction ballots remain locked as usual.
            </p>
            <Btn primary htmlType="submit">
              Save my Dugout
            </Btn>
          </Form>
        </Motion>
      </Motion>
      {follow ? (
        <Motion className="card dugout-awards">
          <h3>
            {fanPlayer
              ? `Official CricHeroes awards for ${fanPlayer.name}`
              : `Your team has played ${played.length} match${played.length === 1 ? '' : 'es'}`}
          </h3>
          {fanPlayer ? (
            <div className="grid4 dugout-award-stats">
              {awardCounts.map((a) => (
                <div key={a.label} className="stat">
                  <b>{a.count}</b>
                  <span>{a.label}</span>
                </div>
              ))}
            </div>
          ) : null}
          <p className="note dugout-awards-note">
            Only the official CricHeroes named match awards recorded by organisers are counted here; no
            batting averages or wicket statistics are inferred.
          </p>
        </Motion>
      ) : null}
    </Motion>
  );
};