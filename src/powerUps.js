import { GAME_CONSTANTS } from './constants.js';
import { refreshPaddleTexture } from './textures.js';
import { settings } from './settings.js';

/*
 * Now and then a broken brick drops a power-up, a word that falls toward the
 * paddle. Catching it switches it on for a few seconds. The falling word is
 * DOM, like the bricks, and each look styles it in styles/themes.css.
 */

export const POWER_UPS = Object.freeze({
  // The ball goes through bricks instead of bouncing off them.
  pierce: { label: 'Pierce', duration: 5000 },
  wide: { label: 'Wide', duration: 10000 },
});
const ORDER = Object.keys(POWER_UPS);

export function hasPower(state, type) {
  return state?.power?.type === type;
}

function place(drop) {
  drop.element.style.left = `${drop.x}px`;
  drop.element.style.top = `${drop.y}px`;
}

function removeDrop(state) {
  state.drop?.element.remove();
  state.drop = null;
}

/**
 * Counts a brick the ball broke, and drops a power-up from every
 * POWER_UP_EVERY-th. The count waits while one is falling or switched on.
 */
export function chargePowerUp(state, brick) {
  if (state.drop || state.power) return;
  state.powerCharge += 1;
  if (state.powerCharge < GAME_CONSTANTS.POWER_UP_EVERY) return;

  state.powerCharge = 0;
  const type = ORDER[state.powerUpsDropped % ORDER.length];
  state.powerUpsDropped += 1;

  const element = document.createElement('div');
  element.className = 'power-up';
  element.dataset.power = type;
  element.setAttribute('aria-hidden', 'true');
  element.textContent = POWER_UPS[type].label;
  (document.getElementById('app') ?? document.body).appendChild(element);

  state.drop = {
    type,
    element,
    x: brick.x + (brick.width ?? 0) / 2,
    y: brick.y + (brick.height ?? 0) / 2,
  };
  place(state.drop);
}

function setPower(scene, state, power) {
  const widthChanges =
    hasPower(state, 'wide') || (power !== null && power.type === 'wide');
  state.power = power;
  if (!widthChanges || !state.paddle) return;

  refreshPaddleTexture(scene, state, settings);
  // A paddle that grew at the edge of the screen stays on it.
  const half = (state.paddle.displayWidth || state.paddle.width) / 2;
  state.paddle.x = Math.max(
    half,
    Math.min(state.paddle.x, window.innerWidth - half)
  );
}

function isCaught(drop, paddle) {
  const reach =
    (paddle.displayWidth || paddle.width) / 2 +
    GAME_CONSTANTS.POWER_UP_WIDTH / 2;
  const depth =
    (GAME_CONSTANTS.PADDLE_HEIGHT + GAME_CONSTANTS.POWER_UP_HEIGHT) / 2;
  return (
    Math.abs(drop.x - paddle.x) <= reach && Math.abs(drop.y - paddle.y) <= depth
  );
}

/** Moves a falling power-up and runs down the one in use, on each frame of play. */
export function updatePowerUps(scene, state, delta) {
  if (state.power) {
    state.power.left -= delta;
    if (state.power.left <= 0) setPower(scene, state, null);
  }

  const { drop } = state;
  if (!drop) return;

  const half = GAME_CONSTANTS.POWER_UP_WIDTH / 2;
  drop.y += (GAME_CONSTANTS.POWER_UP_SPEED * delta) / 1000;
  // Kept on a screen that has been turned or narrowed while it fell.
  drop.x = Math.max(half, Math.min(drop.x, window.innerWidth - half));
  place(drop);

  if (state.paddle && isCaught(drop, state.paddle)) {
    const { type } = drop;
    removeDrop(state);
    setPower(scene, state, { type, left: POWER_UPS[type].duration });
  } else if (drop.y > window.innerHeight) {
    removeDrop(state);
  }
}

/** Ends whatever is falling or switched on: a lost ball, a cleared level, a new game. */
export function clearPowerUps(scene, state) {
  removeDrop(state);
  if (state.power) setPower(scene, state, null);
  state.powerCharge = 0;
}
