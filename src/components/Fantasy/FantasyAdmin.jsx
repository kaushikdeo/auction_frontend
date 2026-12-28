import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useLazyQuery, useApolloClient } from '@apollo/client';
import { Input, Form, message, Checkbox, Modal } from 'antd';
import FantasySelect from './FantasySelect';
import FantasyAppShell from './FantasyAppShell';
import { FANTASY_LEAGUES, FANTASY_LEAGUE_STATE, FANTASY_AUDIT } from '../../graphql/queries/fantasyQueries';
import { useFantasyLeagueCatalog } from './useFantasyLeagueCatalog';
import { useFantasyLiveRefresh } from './useFantasyLive';
import {
  fantasyStateQueryOptions,
  refetchFantasyLeagueData,
  evictFantasyLeagueCache,
} from './fantasyApollo';
import {
  HUB_TABS,
  canOpenFantasyMatch,
  listMatchDeskBlockers,
  seasonBallotsOpen,
  seasonRoundOpen,
  seasonRoundClosed,
  leagueStatus,
  fmtIst,
  Motion,
  playerName,
  isSeasonManuallyLocked,
  openMatchSubmitBlockReason,
  scheduleOutOfSyncWithKickoff,
} from './fantasyHelpers';
import {
  IMPORT_FANTASY_ROSTER,
  RESYNC_FANTASY_ROSTER_FROM_AUCTION,
  REVEAL_FANTASY_SQUADS,
  LOCK_FANTASY_SEASON,
  OPEN_FANTASY_MATCH,
  START_FANTASY_MATCH,
  PUBLISH_FANTASY_MATCH,
  PUBLISH_FANTASY_SEASON,
  UPDATE_FANTASY_SCHEDULE,
  UPDATE_FANTASY_BRANDING,
  DELETE_FANTASY_LEAGUE,
} from '../../graphql/mutations/fantasyMutations';

const parseRosterText = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, playersPart] = line.split('|');
      return {
        name: name.trim(),
        players: String(playersPart || '')
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean),
      };
    });

const Btn = ({ primary, danger, small, disabled, type = 'button', htmlType, onClick, children }) => (
  <button
    type={htmlType || type}
    className={`btn${primary ? ' primary' : ''}${danger ? ' red' : ''}${small ? ' small' : ''}`}
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </button>
);

const AdminPanel = ({ title, id, children }) => (
  <section className="admin-panel" id={id}>
    <h3>{title}</h3>
    {children}
  </section>
);

const PublishMatchForm = ({ matches, players, teams, onSubmit, deskBlockers }) => {
  const [form] = Form.useForm();
  const matchId = Form.useWatch('matchId', form);
  const match = matches.find((m) => m.matchId === matchId);
  const publishable = matches.filter((m) => m.status !== 'void');

  if (!publishable.length) {
    return (
      <div className="publish-match-empty">
        <Motion className="empty">
          <strong>No fixtures yet.</strong>
          <p className="note">
            Step 4 lists fixtures after you open a two-team window in Step 3 (Select teams &amp; open
            predictions), then optionally tap Start match.
          </p>
        </Motion>
        {deskBlockers.map((b) => (
          <div key={b.headline} className="callout admin-callout">
            <strong>{b.headline}</strong>
            <p className="note">{b.body}</p>
          </div>
        ))}
      </div>
    );
  }

  const fillFromMatch = (mid) => {
    const m = matches.find((x) => x.matchId === mid);
    if (!m) {
      form.setFieldsValue({
        winnerId: undefined,
        batterId: undefined,
        bowlerId: undefined,
        pomId: undefined,
        fighterId: undefined,
        scoreA: undefined,
        scoreB: undefined,
        combinedRuns: undefined,
        cricUrl: undefined,
      });
      return;
    }
    form.setFieldsValue({
      winnerId: m.winnerId ? m.winnerId : m.status === 'published' ? '__tie__' : undefined,
      batterId: m.batterId || undefined,
      bowlerId: m.bowlerId || undefined,
      pomId: m.pomId || undefined,
      fighterId: m.fighterId || undefined,
      scoreA: m.scoreA || undefined,
      scoreB: m.scoreB || undefined,
      combinedRuns: m.combinedRuns ?? undefined,
      cricUrl: m.cricUrl || undefined,
    });
  };

  const squadPlayers = match
    ? players.filter(
        (p) => p.active !== false && [match.teamA, match.teamB].includes(p.fantasyTeamId)
      )
    : [];
  const playerOpts = squadPlayers.map((p) => ({
    value: p.fantasyPlayerId,
    label: playerName({ teams, players }, p.fantasyPlayerId),
  }));
  const winnerOpts = match
    ? [
        { value: '__tie__', label: 'Tie / no result' },
        ...teams
          .filter((t) => [match.teamA, match.teamB].includes(t.fantasyTeamId))
          .map((t) => ({ value: t.fantasyTeamId, label: t.name })),
      ]
    : [];

  const handleFinish = (v) => {
    onSubmit({
      ...v,
      winnerId: v.winnerId === '__tie__' ? null : v.winnerId,
    });
  };

  return (
    <Form
      form={form}
      layout="vertical"
      className="fantasy-form admin-form publish-form"
      onFinish={handleFinish}
    >
      <Form.Item name="matchId" label="Match" rules={[{ required: true, message: 'Required' }]}>
        <FantasySelect
          className="control"
          placeholder="Choose match"
          options={publishable.map((m) => ({
            value: m.matchId,
            label: `Match ${m.seq} · ${m.teamAName} vs ${m.teamBName} · ${m.status}`,
          }))}
          onChange={fillFromMatch}
        />
      </Form.Item>
      {!match ? (
        <p className="note publish-match-hint">Choose a match to reveal the official result fields.</p>
      ) : (
        <>
          <div className="cols" key={matchId}>
            <Form.Item name="winnerId" label="Winning team">
              <FantasySelect className="control" allowClear placeholder="Winning team" options={winnerOpts} />
            </Form.Item>
            <Form.Item name="batterId" label="Best batter">
              <FantasySelect className="control" allowClear placeholder="Player" options={playerOpts} />
            </Form.Item>
            <Form.Item name="bowlerId" label="Best bowler">
              <FantasySelect className="control" allowClear placeholder="Player" options={playerOpts} />
            </Form.Item>
            <Form.Item name="pomId" label="Player of the match">
              <FantasySelect className="control" allowClear placeholder="Player" options={playerOpts} />
            </Form.Item>
            <Form.Item name="fighterId" label="Fighter of the match">
              <FantasySelect className="control" allowClear placeholder="Player" options={playerOpts} />
            </Form.Item>
            <Form.Item name="cricUrl" label="CricHeroes link (optional)">
              <Input className="control" placeholder="https://cricheroes.com/..." />
            </Form.Item>
            <Form.Item name="scoreA" label={`${match.teamAName} score (optional)`}>
              <Input className="control" placeholder="e.g. 86/3" />
            </Form.Item>
            <Form.Item name="scoreB" label={`${match.teamBName} score (optional)`}>
              <Input className="control" placeholder="e.g. 82/5" />
            </Form.Item>
          </div>
          {match.isFinal ? (
            <Form.Item
              name="combinedRuns"
              label="Total combined runs for Grand Final tie-break"
              rules={[{ required: true, message: 'Required for Grand Final' }]}
            >
              <Input className="control" type="number" min={0} max={2000} placeholder="Tie-break total" />
            </Form.Item>
          ) : null}
        </>
      )}
      <Btn htmlType="submit" primary disabled={!match}>
        Publish results &amp; calculate points
      </Btn>
    </Form>
  );
};

const FantasyAdmin = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const client = useApolloClient();
  const { leagues, listLoading, slugReady } = useFantasyLeagueCatalog(slug);
  const { data, loading: stateLoading, refetch } = useQuery(FANTASY_LEAGUE_STATE, {
    variables: { slug },
    skip: listLoading || !slugReady,
    ...fantasyStateQueryOptions,
  });
  useFantasyLiveRefresh(Boolean(slugReady && slug), refetch);
  const [fetchAudit, { data: auditData, loading: auditLoading }] = useLazyQuery(FANTASY_AUDIT, {
    variables: { slug },
    fetchPolicy: 'network-only',
  });
  const loading = listLoading || (slugReady && stateLoading && !data);
  const adminTabs = [...HUB_TABS, ['admin', 'Organiser']];
  const [importRoster] = useMutation(IMPORT_FANTASY_ROSTER);
  const [resyncRoster] = useMutation(RESYNC_FANTASY_ROSTER_FROM_AUCTION);
  const [reveal] = useMutation(REVEAL_FANTASY_SQUADS);
  const [lockSeason] = useMutation(LOCK_FANTASY_SEASON);
  const [openMatch] = useMutation(OPEN_FANTASY_MATCH);
  const [startMatch] = useMutation(START_FANTASY_MATCH);
  const [publishMatch] = useMutation(PUBLISH_FANTASY_MATCH);
  const [publishSeason] = useMutation(PUBLISH_FANTASY_SEASON);
  const [updateSchedule] = useMutation(UPDATE_FANTASY_SCHEDULE);
  const [updateBranding] = useMutation(UPDATE_FANTASY_BRANDING);
  const [deleteLeague, { loading: deleteLeagueLoading }] = useMutation(DELETE_FANTASY_LEAGUE);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [rosterText, setRosterText] = useState('');
  const [auditOpen, setAuditOpen] = useState(false);

  const state = data?.fantasyLeagueState;
  if (loading || !slugReady) {
    return (
      <FantasyAppShell slug={slug} leagues={leagues} tabs={adminTabs} activeTab="admin" loading>
        <div />
      </FantasyAppShell>
    );
  }
  if (!state) {
    return (
      <FantasyAppShell slug={slug} leagues={leagues} tabs={adminTabs} activeTab="admin">
        <Motion className="content">
          <Motion className="alert">Tournament not found.</Motion>
          <Btn onClick={() => navigate('/fantasy')}>All tournaments</Btn>
        </Motion>
      </FantasyAppShell>
    );
  }
  if (!state.canOrganise) {
    return (
      <FantasyAppShell slug={slug} leagues={leagues} tabs={HUB_TABS} activeTab="overview">
        <Motion className="content">
          <Motion className="alert">
            Organiser tools are only for admins of leagues promoted from an auction you ran.
          </Motion>
          <Btn onClick={() => navigate(`/fantasy/${slug}`)}>Back to league</Btn>
        </Motion>
      </FantasyAppShell>
    );
  }

  const league = state.league;
  const teams = state.teams;
  const players = state.players || [];
  const isDraft = leagueStatus(league) === 'draft';
  const round1ManuallyLocked = isSeasonManuallyLocked(league);
  const round1Open = seasonRoundOpen(league);
  const round1Closed = seasonRoundClosed(league) || round1ManuallyLocked;
  const canLockRound1 = !isDraft && round1Open && !round1ManuallyLocked;
  const matchDeskReady = canOpenFantasyMatch(league);
  const showMatchDeskForm = !isDraft && !seasonBallotsOpen(league);
  const openPredictionWindow = state.matches.find(
    (m) => m.status === 'open' && Date.parse(m.closesAt) > Date.now()
  );
  const canSubmitOpenMatch = matchDeskReady && !openPredictionWindow;
  const openMatchBlockReason = openMatchSubmitBlockReason(league, Boolean(openPredictionWindow));
  const calendarStale = scheduleOutOfSyncWithKickoff(league);
  const ballotCount = state.seasonPulse?.count || 0;
  const scheduleLocked = state.matches.length > 0;

  const run = async (fn, ok = 'Done') => {
    try {
      await fn();
      message.success(ok);
      await refetchFantasyLeagueData(client, slug);
    } catch (e) {
      message.error(e.graphQLErrors?.[0]?.message || e.message);
    }
  };

  const openAudit = async () => {
    setAuditOpen(true);
    await fetchAudit();
  };

  const teamOptions = teams.map((t) => ({ value: t.fantasyTeamId, label: t.name }));
  const playerOptions = players.map((p) => ({ value: p.fantasyPlayerId, label: p.name }));

  const auditLines =
    auditData?.fantasyAudit?.map((a) => {
      const when = a.occurredAt ? new Date(a.occurredAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '';
      return `${when} — ${a.action}${a.details ? ` (${a.details})` : ''}`;
    }) || [];

  return (
    <FantasyAppShell slug={slug} leagues={leagues} tabs={adminTabs} activeTab="admin" showOrganiserTab>
      <Motion className="content admin-organiser">
        <div className="section-head">
          <div>
            <div className="eyebrow">Aryavarta Fantasy League</div>
            <h2>Tournament organiser centre</h2>
            <p>Dedicated controls for the selected tournament.</p>
          </div>
        </div>

        <AdminPanel title={`Tournament access · ${league.name}`}>
          <p className="note">
            You are signed in as a league organiser (auction JWT). Changes apply only to this tournament.
          </p>
          <div className="actions admin-actions">
            <Btn small onClick={() => navigate(`/fantasy/${slug}`)}>Fan view</Btn>
            <Btn small onClick={() => refetch()}>Refresh records</Btn>
            <Btn small onClick={openAudit}>View audit trail</Btn>
          </div>
        </AdminPanel>

        <AdminPanel title="Tournament identity & sponsor rewards">
          <p className="note">
            Partner recognition is configured per tournament. Sponsors do not carry over automatically from other
            events.
          </p>
          <Form
            layout="vertical"
            className="fantasy-form admin-form"
            initialValues={{
              presentedBy: league.presentedBy || '',
              prizeSummary: league.prizeSummary || '',
            }}
            key={`brand-${league.presentedBy}-${league.prizeSummary}`}
            onFinish={(v) =>
              run(
                () =>
                  updateBranding({
                    variables: {
                      slug,
                      presentedBy: v.presentedBy || null,
                      prizeSummary: v.prizeSummary || null,
                    },
                  }),
                'Branding saved'
              )
            }
          >
            <div className="cols">
              <Form.Item name="presentedBy" label="Presented by (optional)">
                <Input className="control" maxLength={100} placeholder="Partner / brand name" />
              </Form.Item>
              <Form.Item name="prizeSummary" label="Rewards (optional)">
                <Input className="control" maxLength={200} placeholder="e.g. Sponsor vouchers for top 3" />
              </Form.Item>
            </div>
            <button type="submit" className="btn primary">Save event branding</button>
          </Form>
        </AdminPanel>

        <AdminPanel title={`Round 1 calendar · ${league.name}`}>
          <div className="pillrow">
            <span className="pill">Auction {league.auctionDate}</span>
            <span className="pill">Kickoff {league.kickoffDate}</span>
            <span className="pill">Closes {fmtIst(league.seasonClosesAt)}</span>
          </div>
          <p className="note">
            Round 1 closes at 11:59:59 PM IST on the day before kickoff. You can fix auction and kickoff until Step
            3 opens the first fixture (even after Round 1 ballots or a manual lock).
          </p>
          {calendarStale ? (
            <div className="callout admin-callout">
              <strong>Calendar not saved</strong>
              <p className="note">
                Kickoff and Round 1 cutoff do not match. Press <strong>Update calendar</strong> so closes-at matches{' '}
                {league.kickoffDate}.
              </p>
            </div>
          ) : null}
          <Form
            layout="vertical"
            className="fantasy-form admin-form"
            initialValues={{ auctionDate: league.auctionDate, kickoffDate: league.kickoffDate }}
            key={`${league.auctionDate}-${league.kickoffDate}`}
            onFinish={(v) =>
              run(
                () =>
                  updateSchedule({
                    variables: { slug, auctionDate: v.auctionDate, kickoffDate: v.kickoffDate },
                  }),
                'Calendar updated'
              )
            }
          >
            <div className="cols">
              <Form.Item name="auctionDate" label="Auction day" rules={[{ required: true }]}>
                <Input className="control" type="date" disabled={scheduleLocked} />
              </Form.Item>
              <Form.Item name="kickoffDate" label="Kickoff day" rules={[{ required: true }]}>
                <Input className="control" type="date" disabled={scheduleLocked} />
              </Form.Item>
            </div>
            <button type="submit" className="btn primary" disabled={scheduleLocked}>
              Update calendar
            </button>
          </Form>
        </AdminPanel>

        <AdminPanel title="Step 1 · Confirm teams & reveal squads" id="admin-step-1">
          <p className="note">
            Import official teams and players once. Promoted auction leagues arrive with squads pre-loaded.
          </p>
          {teams.length > 0 ? (
            <div className="admin-squads-grid">
              {teams.map((t) => {
                const squad = players.filter((p) => p.fantasyTeamId === t.fantasyTeamId);
                return (
                  <Motion className="team" key={t.fantasyTeamId}>
                    <Motion className="eyebrow">Official squad</Motion>
                    <h4>{t.name}</h4>
                    <Motion className="note">{squad.length} players</Motion>
                    <Motion className="roster">
                      {squad.map((p) => (
                        <span key={p.fantasyPlayerId} className="person">
                          {p.name}
                        </span>
                      ))}
                    </Motion>
                  </Motion>
                );
              })}
            </div>
          ) : (
            <div className="empty">No squads yet. Import below or promote from an auction.</div>
          )}
          {!league.sourceAuctionId ? (
            <>
              <label className="field" htmlFor="roster-import">
                Roster import
              </label>
              <p className="note">One line per team: Name | Player 1, Player 2, Player 3</p>
              <Input.TextArea
                id="roster-import"
                className="control roster-import"
                rows={6}
                value={rosterText}
                onChange={(e) => setRosterText(e.target.value)}
                disabled={!isDraft}
              />
              <div className="actions admin-actions">
                <Btn
                  disabled={!isDraft}
                  onClick={() =>
                    run(() => importRoster({ variables: { slug, teams: parseRosterText(rosterText) } }), 'Roster imported')
                  }
                >
                  Import team rosters
                </Btn>
              </div>
            </>
          ) : null}
          {league.sourceAuctionId ? (
            <div className="actions admin-actions">
              <Btn
                onClick={() =>
                  run(async () => {
                    const { data } = await resyncRoster({ variables: { slug } });
                    const n = data?.resyncFantasyRosterFromAuction ?? 0;
                    if (n > 0) message.success(`Added ${n} missing player(s) from auction (e.g. ₹0 captains)`);
                    else message.info('Roster already matches the auction squads.');
                  }, 'Roster checked')
                }
              >
                Re-sync missing players from auction
              </Btn>
              <span className="note">Use if captains sold at ₹0 are missing from ballots.</span>
            </div>
          ) : null}
          <Motion className="actions admin-actions">
            <Btn
              primary
              disabled={!isDraft}
              onClick={() => run(() => reveal({ variables: { slug } }), 'Squads published · Round 1 open')}
            >
              Publish squads &amp; open Round 1
            </Btn>
            {!isDraft ? (
              <span className="pill hot">Published · status {league.status.toUpperCase()}</span>
            ) : (
              <span className="pill">{teams.length} teams · {players.length} players</span>
            )}
          </Motion>
        </AdminPanel>

        <AdminPanel title="Step 2 · Lock Round 1 predictions">
          <p className="note">
            Round 1 runs from auction-day squad reveal until 11:59:59 PM IST on kickoff minus one day. An earlier manual
            lock is permanent.
          </p>
          <div className="pillrow">
            <span className="pill">{ballotCount} ballots</span>
            <span className={`pill${round1Open ? ' hot' : round1Closed ? ' locked' : ''}`}>
              {isDraft
                ? 'Awaiting reveal'
                : round1ManuallyLocked
                  ? 'Locked manually'
                  : round1Closed
                    ? 'Closed'
                    : round1Open
                      ? 'Still open'
                      : 'Opens on auction day'}
            </span>
          </div>
          <div className="actions admin-actions">
            <Btn
              danger
              disabled={!canLockRound1}
              onClick={() => run(() => lockSeason({ variables: { slug } }), 'Round 1 locked')}
            >
              Lock Round 1 now
            </Btn>
            {round1ManuallyLocked ? (
              <span className="note">Round 1 was locked early. No further ballots; match desk follows kickoff rules.</span>
            ) : null}
          </div>
        </AdminPanel>

        <AdminPanel title="Step 3 · Two-team match desk">
          <p className="note">
            There is no fixture-draw management. Pick two teams, open the predictions, tap Start at first ball, and
            enter the official CricHeroes awards after the game.
          </p>
          {openPredictionWindow ? (
            <div className="callout admin-callout">
              <strong>
                Active match {openPredictionWindow.seq}: {openPredictionWindow.teamAName} vs{' '}
                {openPredictionWindow.teamBName}
              </strong>
              <p className="note">
                Predictions close {fmtIst(openPredictionWindow.closesAt)} · {openPredictionWindow.status.toUpperCase()}
              </p>
            </div>
          ) : null}
          {listMatchDeskBlockers(league).map((b) => (
            <div key={b.headline} className="callout admin-callout">
              <strong>{b.headline}</strong>
              <p className="note">{b.body}</p>
            </div>
          ))}
          {showMatchDeskForm ? (
            <>
              <Form
                layout="vertical"
                className="fantasy-form admin-form"
                onFinish={(v) =>
                  run(
                    () =>
                      openMatch({
                        variables: { slug, teamA: v.teamA, teamB: v.teamB, isFinal: !!v.isFinal },
                      }),
                    'Match opened'
                  )
                }
              >
                <Motion className="cols">
                  <Form.Item name="teamA" label="Team A" rules={[{ required: true, message: 'Required' }]}>
                    <FantasySelect className="control" placeholder="Choose team" options={teamOptions} />
                  </Form.Item>
                  <Form.Item name="teamB" label="Team B" rules={[{ required: true, message: 'Required' }]}>
                    <FantasySelect className="control" placeholder="Choose team" options={teamOptions} />
                  </Form.Item>
                </Motion>
                <Form.Item name="isFinal" valuePropName="checked">
                  <Checkbox>This is the Grand Final (enables the run-total tie-break)</Checkbox>
                </Form.Item>
                <Btn primary htmlType="submit" disabled={!canSubmitOpenMatch}>
                  Select teams &amp; open predictions
                </Btn>
                {!canSubmitOpenMatch && openMatchBlockReason ? (
                  <p className="note" style={{ marginTop: 8 }}>
                    <strong>Button inactive:</strong> {openMatchBlockReason}
                  </p>
                ) : null}
              </Form>
              <p className="note" style={{ marginTop: 9 }}>
                The countdown starts immediately. Previous matches may await CricHeroes confirmation while you open the
                next fixture. Only one prediction window can be open at a time.
              </p>
            </>
          ) : null}
        </AdminPanel>

        {state.matches
          .filter((m) => ['open', 'live', 'awaiting'].includes(m.status))
          .map((m) => (
            <AdminPanel key={m.matchId} title={`Match ${m.seq} · ${m.teamAName} vs ${m.teamBName}`}>
              <span className={`status ${m.status === 'open' ? 'live' : ''}`}>{m.status.toUpperCase()}</span>
              {m.status === 'open' ? (
                <div className="actions admin-actions">
                  <Btn primary onClick={() => run(() => startMatch({ variables: { slug, matchId: m.matchId } }), 'Picks locked')}>
                    Start match
                  </Btn>
                </div>
              ) : null}
            </AdminPanel>
          ))}

        <AdminPanel title="Step 4 · Publish CricHeroes results">
          <p className="note">
            Choose the match and enter five official outcomes. If Fighter of the Match was not awarded, leave it blank.
          </p>
          <PublishMatchForm
            matches={state.matches}
            players={players}
            teams={teams}
            deskBlockers={listMatchDeskBlockers(league)}
            onSubmit={(input) =>
              run(
                () => publishMatch({ variables: { slug, input } }),
                'Results published'
              )
            }
          />
          <p className="note">
            Corrections to an already published result recalculate all affected fans&apos; points and leave an
            organiser audit record.
          </p>
        </AdminPanel>

        <AdminPanel title="Step 5 · Publish final tournament results">
          <p className="note">
            Confirm final team placements and four tournament awards from CricHeroes. Seven selections; scoring is
            automatic.
          </p>
          <Form
            layout="vertical"
            className="fantasy-form admin-form publish-form"
            onFinish={(v) =>
              run(
                () =>
                  publishSeason({
                    variables: {
                      slug,
                      input: {
                        firstId: v.firstId,
                        secondId: v.secondId,
                        thirdIds: [v.thirdId],
                        batterIds: [v.batterId],
                        bowlerIds: [v.bowlerId],
                        fielderIds: [v.fielderId],
                        mvpIds: [v.mvpId],
                      },
                    },
                  }),
                'Tournament awards published'
              )
            }
          >
            <div className="cols">
              <Form.Item name="firstId" label="1st — Champion" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" placeholder="Champion" options={teamOptions} />
              </Form.Item>
              <Form.Item name="secondId" label="2nd — Runner-up" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" placeholder="Runner-up" options={teamOptions} />
              </Form.Item>
            </div>
            <Form.Item name="thirdId" label="3rd place" rules={[{ required: true, message: 'Required' }]}>
              <FantasySelect className="control" placeholder="Third place" options={teamOptions} />
            </Form.Item>
            <div className="cols">
              <Form.Item name="batterId" label="Best batsman" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" placeholder="Player" options={playerOptions} />
              </Form.Item>
              <Form.Item name="bowlerId" label="Best bowler" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" placeholder="Player" options={playerOptions} />
              </Form.Item>
              <Form.Item name="fielderId" label="Best fielder" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" placeholder="Player" options={playerOptions} />
              </Form.Item>
              <Form.Item name="mvpId" label="Tournament MVP" rules={[{ required: true, message: 'Required' }]}>
                <FantasySelect className="control" placeholder="Player" options={playerOptions} />
              </Form.Item>
            </div>
            <Btn htmlType="submit" primary>Confirm &amp; publish official tournament awards</Btn>
          </Form>
        </AdminPanel>

        <AdminPanel title="Danger zone · Delete league" id="admin-delete-league">
          <p className="note">
            Permanently removes this tournament, all fan ballots, fixtures, and leaderboard data.{' '}
            {league.sourceAuctionId
              ? 'After deletion, promote the same finished auction again from your auctioneer dashboard (FL button).'
              : 'This cannot be undone.'}
          </p>
          <div className="actions admin-actions">
            <Btn danger disabled={deleteLeagueLoading} onClick={() => setDeleteConfirmOpen(true)}>
              Delete fantasy league
            </Btn>
          </div>
        </AdminPanel>

        <Modal
          title="Delete this fantasy league?"
          open={deleteConfirmOpen}
          onCancel={() => setDeleteConfirmOpen(false)}
          okText="Delete permanently"
          okButtonProps={{ danger: true, loading: deleteLeagueLoading }}
          onOk={async () => {
            try {
              const { data } = await deleteLeague({ variables: { slug } });
              evictFantasyLeagueCache(client, slug);
              await client.refetchQueries({ include: [{ query: FANTASY_LEAGUES }] });
              message.success('Fantasy league deleted');
              setDeleteConfirmOpen(false);
              if (data?.deleteFantasyLeague?.sourceAuctionId) {
                navigate('/auctioneerDashboard');
              } else {
                navigate('/fantasy');
              }
            } catch (e) {
              message.error(e.graphQLErrors?.[0]?.message || e.message);
            }
          }}
        >
          <p className="note">
            <strong>{league.name}</strong> ({slug}) and all related data will be removed.
          </p>
        </Modal>

        <Modal
          title="Recent organiser actions"
          open={auditOpen}
          onCancel={() => setAuditOpen(false)}
          footer={null}
          className="fantasy-audit-modal"
        >
          {auditLoading ? <p>Loading…</p> : null}
          {!auditLoading && auditLines.length === 0 ? <p className="note">No audit entries yet.</p> : null}
          <pre className="audit-log">{auditLines.join('\n')}</pre>
        </Modal>
      </Motion>
    </FantasyAppShell>
  );
};

export default FantasyAdmin;