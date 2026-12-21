/**
 * Ad pacing on top of the CrazyGames SDK (the platform enforces its own limits as well).
 * - Midgame: only between levels, after every MIDGAME_EVERY clears and at least
 *   MIDGAME_GAP_MS since the previous midgame.
 * - Rewarded: only when the player asks for it, never within REWARDED_GAP_MS of another ad.
 */
export const MIDGAME_EVERY = 3;
export const MIDGAME_GAP_MS = 180_000;
export const REWARDED_GAP_MS = 45_000;

export const createAdPacer = (now = () => Date.now()) => {
  let clearsSinceMidgame = 0;
  let lastMidgameAt = -Infinity;
  let lastAdAt = -Infinity;
  return {
    noteClear() { clearsSinceMidgame += 1; },
    midgameDue() {
      return clearsSinceMidgame >= MIDGAME_EVERY && now() - lastMidgameAt >= MIDGAME_GAP_MS;
    },
    noteMidgame() {
      clearsSinceMidgame = 0;
      lastMidgameAt = now();
      lastAdAt = now();
    },
    rewardedWaitMs() { return Math.max(0, REWARDED_GAP_MS - (now() - lastAdAt)); },
    noteRewarded() { lastAdAt = now(); },
  };
};
