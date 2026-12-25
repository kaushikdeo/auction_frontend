import React, { useMemo } from "react";
import { toast } from "react-toastify";
import { listRemainingPoolPlayerCards } from "../../../utils/auctionRulesPreview";
import "./randomselect.scss";

const RandomSelectButton = ({ boughtPlayers, currentAuction, selectPlayer }) => {
  const poolRemaining = useMemo(
    () =>
      listRemainingPoolPlayerCards({
        players: currentAuction?.players ?? [],
        boughtPlayerIds: boughtPlayers ?? [],
        unallocatedPlayers: currentAuction?.unallocatedPlayers ?? [],
      }),
    [boughtPlayers, currentAuction]
  );

  const poolEmpty = poolRemaining.length === 0;

  const selectRandomPlayer = () => {
    if (poolEmpty) {
      toast.info("All pool players are sold or in the unsold bucket.", {
        position: "top-center",
        autoClose: 4000,
      });
      return;
    }
    const random = Math.floor(Math.random() * poolRemaining.length);
    const picked = poolRemaining[random];
    if (!picked?.playerId) {
      toast.error("Could not pick a player. Refresh and try again.", {
        position: "top-center",
      });
      return;
    }
    selectPlayer(picked);
  };

  return (
    <button
      type="button"
      className={`buttonContainer${poolEmpty ? " buttonContainer--disabled" : ""}`}
      disabled={poolEmpty}
      onClick={selectRandomPlayer}
    >
      {poolEmpty
        ? "AUCTION POOL COMPLETE — NO PLAYERS LEFT"
        : "SELECT A RANDOM PLAYER"}
    </button>
  );
};

export default RandomSelectButton;