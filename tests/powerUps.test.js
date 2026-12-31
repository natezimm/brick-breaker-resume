import { GAME_CONSTANTS } from '../src/constants.js';
import { createGameState } from '../src/state.js';
import {
  POWER_UPS,
  chargePowerUp,
  clearPowerUps,
  hasPower,
  updatePowerUps,
} from '../src/powerUps.js';
import { createMockScene, MockPhysicsImage } from './mockScene.js';

const { POWER_UP_EVERY, POWER_UP_SPEED } = GAME_CONSTANTS;
const brick = { x: 180, y: 100, width: 40, height: 24 };

describe('power-ups', () => {
  let scene;
  let state;

  const drop = () => {
    for (let i = 0; i < POWER_UP_EVERY; i++) chargePowerUp(state, brick);
  };
  const shown = () => document.querySelectorAll('.power-up');
  const fallTo = (y) =>
    updatePowerUps(scene, state, ((y - state.drop.y) / POWER_UP_SPEED) * 1000);

  beforeEach(() => {
    document.body.innerHTML = '<main id="app"></main>';
    window.innerWidth = 800;
    window.innerHeight = 600;
    scene = createMockScene();
    state = createGameState();
    state.paddle = new MockPhysicsImage(200, 540, 'paddle');
  });

  test('one falls from every so many bricks, and only one at a time', () => {
    for (let i = 1; i < POWER_UP_EVERY; i++) chargePowerUp(state, brick);
    expect(shown()).toHaveLength(0);

    chargePowerUp(state, brick);
    expect(shown()).toHaveLength(1);
    expect(shown()[0].textContent).toBe('Pierce');
    expect(state.drop).toMatchObject({ x: 200, y: 112 });

    drop();
    expect(shown()).toHaveLength(1);
  });

  test('the paddle catches it, and it runs out', () => {
    drop();
    fallTo(state.paddle.y);
    expect(shown()).toHaveLength(0);
    expect(hasPower(state, 'pierce')).toBe(true);

    updatePowerUps(scene, state, POWER_UPS.pierce.duration - 1);
    expect(hasPower(state, 'pierce')).toBe(true);
    updatePowerUps(scene, state, 1);
    expect(state.power).toBeNull();
  });

  test('a missed one falls off the screen', () => {
    state.paddle.x = 600;
    drop();
    fallTo(state.paddle.y);
    expect(state.power).toBeNull();
    fallTo(window.innerHeight + 1);
    expect(state.drop).toBeNull();
    expect(shown()).toHaveLength(0);
  });

  test('Wide grows the paddle, keeps it on screen, then puts it back', () => {
    state.powerUpsDropped = 1;
    state.paddle.x = 50;
    state.power = null;
    drop();
    expect(shown()[0].textContent).toBe('Wide');
    state.drop.x = 50;
    fallTo(state.paddle.y);
    expect(state.paddle.displayWidth).toBe(160);
    expect(state.paddle.x).toBe(80);

    updatePowerUps(scene, state, POWER_UPS.wide.duration);
    expect(state.paddle.displayWidth).toBe(100);
  });

  test('Wide never covers more than half of a phone', () => {
    window.innerWidth = 300;
    state.powerUpsDropped = 1;
    drop();
    fallTo(state.paddle.y);
    expect(state.paddle.displayWidth).toBe(150);
  });

  test('clearing removes the falling one and the one in use', () => {
    drop();
    clearPowerUps(scene, state);
    expect(shown()).toHaveLength(0);

    state.power = { type: 'wide', left: 5000 };
    clearPowerUps(scene, state);
    expect(state.power).toBeNull();
    expect(state.paddle.displayWidth).toBe(100);
  });
});
