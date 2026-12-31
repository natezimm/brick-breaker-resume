import { GAME_CONSTANTS } from '../src/constants.js';
import { rallySpeed } from '../src/ballPhysics.js';
import { resetPace, sweepIsDue, sweepLimit } from '../src/pace.js';

const { BALL_SPEED, RALLY_SPEED_MAX, SWEEP_DELAY, SWEEP_INTERVAL } =
  GAME_CONSTANTS;

const playing = (overrides = {}) => ({
  totalBricks: 80,
  rally: 0,
  idleTime: 0,
  sweeping: false,
  ball: { body: { velocity: { x: 100, y: -100 } } },
  ...overrides,
});

describe('pace', () => {
  test('a rally speeds the ball up to a limit, on top of the set speed', () => {
    expect(rallySpeed(1, playing())).toBe(BALL_SPEED);
    expect(rallySpeed(1, playing({ rally: 10 }))).toBeCloseTo(BALL_SPEED * 1.1);
    expect(rallySpeed(0.5, playing({ rally: 500 }))).toBeCloseTo(
      BALL_SPEED * 0.5 * (1 + RALLY_SPEED_MAX)
    );
  });

  test('the last bricks are a tenth of the level, within limits', () => {
    expect(sweepLimit(5)).toBe(GAME_CONSTANTS.SWEEP_MIN);
    expect(sweepLimit(76)).toBe(8);
    expect(sweepLimit(312)).toBe(GAME_CONSTANTS.SWEEP_MAX);
  });

  test('the last bricks break one after another once the ball keeps missing', () => {
    const state = playing();
    expect(sweepIsDue(state, 8, SWEEP_DELAY - 1)).toBe(false);
    expect(sweepIsDue(state, 8, 1)).toBe(true);
    expect(sweepIsDue(state, 7, SWEEP_INTERVAL - 1)).toBe(false);
    expect(sweepIsDue(state, 7, 1)).toBe(true);
  });

  test('it waits while there are more bricks or the ball is resting', () => {
    const busy = playing();
    expect(sweepIsDue(busy, 9, SWEEP_DELAY * 2)).toBe(false);
    expect(busy.idleTime).toBe(0);

    const resting = playing({ ball: { body: { velocity: { x: 0, y: 0 } } } });
    expect(sweepIsDue(resting, 3, SWEEP_DELAY * 2)).toBe(false);
  });

  test('bricks brought back by a resize, or a new level, call it off', () => {
    const state = playing({ sweeping: true, idleTime: 100 });
    expect(sweepIsDue(state, 40, SWEEP_INTERVAL)).toBe(false);
    expect(state.sweeping).toBe(false);

    Object.assign(state, { rally: 9, sweeping: true, idleTime: 50 });
    resetPace(state);
    expect(state).toMatchObject({ rally: 0, sweeping: false, idleTime: 0 });
  });
});
