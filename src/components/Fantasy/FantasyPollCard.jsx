import React from 'react';

const FantasyPollCard = ({ title, poll, myPick = '' }) => {
  if (!poll) {
    return (
      <div className="poll season-poll-item">
        <h3>{title}</h3>
        <p className="note">No predictions available.</p>
      </div>
    );
  }
  const mine = poll.visible && myPick ? poll.options?.find((x) => x.candidate === myPick) : null;
  return (
    <div className="poll season-poll-item">
      <h3>
        {title} <span className="sub">· {poll.total ?? 0} votes</span>
      </h3>
      {poll.visible
        ? poll.options?.map((op) => (
            <div key={op.candidate} className={`barrow ${myPick === op.candidate ? 'myvote' : ''}`}>
              <div className="barhead">
                <span>
                  {op.candidate}
                  {myPick === op.candidate ? <small className="mine-label">YOUR PICK</small> : null}
                </span>
                <strong>{op.percent}%</strong>
              </div>
              <div className="track">
                <i style={{ width: `${Math.max(0, Math.min(100, op.percent))}%` }} />
              </div>
            </div>
          ))
        : (
          <div className="note">Percentages become visible once five residents have submitted.</div>
        )}
      {mine ? (
        <div className="personal-pulse">
          Your pick has <b>{mine.percent}%</b> of the votes
          {mine.percent <= 20 ? ' · A bold outsider!' : mine.percent >= 50 ? ' · Fan favourite!' : ''}
        </div>
      ) : null}
    </div>
  );
};

export default FantasyPollCard;