import { GAME_CONSTANTS } from './constants.js';
import { isBallMoving } from './ballPhysics.js';

/*
 * Keeps a level moving. The ball speeds up through a rally, and once only a
 * few words are left and the ball keeps missing them, they break by themselves.
 */

/** Forgets the rally and the wait for the last bricks, as a level starts. */
export function resetPace(state) {
  state.rally = 0;
  state.idleTime = 0;
  state.sweeping = false;
}

/** How few bricks count as the last ones: a tenth of the level, within limits. */
export function sweepLimit(totalBricks) {
  const { SWEEP_SHARE, SWEEP_MIN, SWEEP_MAX } = GAME_CONSTANTS;
  return Math.min(
    SWEEP_MAX,
    Math.max(SWEEP_MIN, Math.ceil(totalBricks * SWEEP_SHARE))
  );
}

/**
 * Runs the clock on the last few bricks. Call it on each frame of play.
 * @returns {boolean} whether to break one of them now
 */
export function sweepIsDue(state, remaining, delta) {
  if (remaining === 0 || remaining > sweepLimit(state.totalBricks)) {
    // A resize can bring bricks back into the level, which calls it off.
    state.idleTime = 0;
    state.sweeping = false;
    return false;
  }
  // A lost ball waiting to launch isn't missing anything.
  if (!state.sweeping && !isBallMoving(state.ball)) return false;

  state.idleTime += delta;
  const wait = state.sweeping
    ? GAME_CONSTANTS.SWEEP_INTERVAL
    : GAME_CONSTANTS.SWEEP_DELAY;
  if (state.idleTime < wait) return false;

  state.sweeping = true;
  state.idleTime = 0;
  return true;
}
