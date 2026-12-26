import React, { memo } from "react";
import Box from "@mui/material/Box";
import "./playerProfile.scss";
import { Image } from "antd";

const bowlingImage =
  "https://res.cloudinary.com/dfrmnqtwi/image/upload/v1707063350/auctions/xdlivgwq8udlncjnpv3p.png";
const battingImage =
  "https://res.cloudinary.com/dfrmnqtwi/image/upload/v1707063349/auctions/lrq4gchrvldhl2827o4d.png";

const defaultBatting = { innings: 0, runs: 0, strikeRate: 0 };
const defaultBowling = { overs: 0, wickets: 0, economy: 0 };

function normalizeStats(stats) {
  if (!stats) return null;
  const bat = stats.battingStats || {};
  const bowl = stats.bowlingStats || {};
  return {
    battingStats: {
      innings: bat.innings ?? 0,
      runs: bat.runs ?? 0,
      strikeRate: bat.strikeRate ?? 0,
    },
    bowlingStats: {
      overs: bowl.overs ?? 0,
      wickets: bowl.wickets ?? 0,
      economy: bowl.economy ?? 0,
    },
  };
}

function hasAnyStats(stats) {
  const n = normalizeStats(stats);
  if (!n) return false;
  const b = n.battingStats;
  const w = n.bowlingStats;
  return (
    b.innings || b.runs || b.strikeRate ||
    w.overs || w.wickets || w.economy
  );
}

const WaitingPlaceholder = () => (
  <Box
    sx={{
      display: "flex",
      margin: "auto",
      alignSelf: "center",
      justifyContent: "center",
    }}
  >
    <div className="profile-card profile-card--waiting">
      <h4>Waiting For Auctioneer</h4>
      <p>To Select A New Player</p>
    </div>
  </Box>
);

const PlayerProfileCard = ({ selectedPlayer, showStats = true }) => {
  if (!selectedPlayer) {
    return <WaitingPlaceholder />;
  }

  const stats = showStats ? normalizeStats(selectedPlayer.stats) : null;
  const showStatBlocks = showStats && stats;

  return (
    <div className="cardwrapper">
      <div className="profile-card js-profile-card">
        <div className="profile-card__img">
          <div className="profileInitials">
            <Image
              src={
                selectedPlayer?.imageUrl
                  ? selectedPlayer.imageUrl
                  : selectedPlayer.playerType === "Batsman"
                    ? battingImage
                    : bowlingImage
              }
              alt=""
              width={100}
              height={100}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>
        <div className="profile-card__cnt js-profile-cnt">
          <div className="profile-card__name">{`${selectedPlayer.firstName || ""} ${selectedPlayer.lastName || ""}`.trim()}</div>
          <div className="profile-card-loc">
            <span className="profile-card-loc__txt">
              {selectedPlayer.playerType || "—"}
            </span>
          </div>
          {showStatBlocks && hasAnyStats(selectedPlayer.stats) ? (
            <>
              <h3>Batting Stats</h3>
              <p>{` ${selectedPlayer.battingHand || "—"} Hand - Bat`}</p>
              <div className="profile-card-inf">
                <div className="profile-card-inf__item">
                  <div className="profile-card-inf__title">{stats.battingStats.innings}</div>
                  <div className="profile-card-inf__txt">Innings</div>
                </div>
                <div className="profile-card-inf__item">
                  <div className="profile-card-inf__title">{stats.battingStats.runs}</div>
                  <div className="profile-card-inf__txt">Runs</div>
                </div>
                <div className="profile-card-inf__item">
                  <div className="profile-card-inf__title">
                    {Math.round(Number(stats.battingStats.strikeRate))}
                  </div>
                  <div className="profile-card-inf__txt">Strike Rate</div>
                </div>
              </div>
              <h3>Bowling Stats</h3>
              <p>{` ${selectedPlayer.bowlingHand || "—"} Hand - Bowl`}</p>
              <div className="profile-card-inf">
                <div className="profile-card-inf__item">
                  <div className="profile-card-inf__title">{stats.bowlingStats.overs}</div>
                  <div className="profile-card-inf__txt">Overs</div>
                </div>
                <div className="profile-card-inf__item">
                  <div className="profile-card-inf__title">{stats.bowlingStats.wickets}</div>
                  <div className="profile-card-inf__txt">Wickets</div>
                </div>
                <div className="profile-card-inf__item">
                  <div className="profile-card-inf__title">
                    {Number(stats.bowlingStats.economy).toFixed(2)}
                  </div>
                  <div className="profile-card-inf__txt">Economy</div>
                </div>
              </div>
            </>
          ) : showStats ? (
            <p className="profile-card__no-stats">No stats on file for this player.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default memo(PlayerProfileCard);