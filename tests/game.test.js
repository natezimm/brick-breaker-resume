import { preload, create, update, _setAudioLoaded } from '../src/game.js';
import { AUDIO_KEYS, GAME_CONSTANTS } from '../src/constants.js';
import { attachGameState, gameState, getGameState } from '../src/state.js';
import { settings } from '../src/settings.js';
import { createMockScene } from './mockScene.js';
import { getBallRestY } from '../src/playfield.js';
import { createBricksFromResume, handleBrickCollision } from '../src/bricks.js';
import {
  createLivesDisplay,
  createScoreText,
  startCountdown,
  createCountdownText,
  showGameOver,
  showWinMessage,
  togglePause,
  hasNextLevel,
  finishLevel,
} from '../src/ui.js';

jest.mock('../src/bricks.js', () => ({
  createBricksFromResume: jest.fn(() => Promise.resolve()),
  handleBrickCollision: jest.fn(),
}));

jest.mock('../src/ui.js', () => ({
  createLivesDisplay: jest.fn(),
  createScoreText: jest.fn(),
  startCountdown: jest.fn(),
  createCountdownText: jest.fn(),
  showGameOver: jest.fn(),
  showWinMessage: jest.fn(),
  hasNextLevel: jest.fn(() => false),
  finishLevel: jest.fn(),
  togglePause: jest.fn(),
  hideGameMessage: jest.fn(),
  setupUIButtons: jest.fn(),
  setupWindowResize: jest.fn(),
}));

describe('game scene', () => {
  beforeAll(() => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type) {
      const ctx = originalGetContext.call(this, type) || {};
      [
        'roundRect',
        'stroke',
        'moveTo',
        'lineTo',
        'beginPath',
        'fill',
        'arc',
        'createRadialGradient',
        'createLinearGradient',
        'addColorStop',
      ].forEach((method) => {
        ctx[method] =
          ctx[method] || jest.fn(() => ({ addColorStop: jest.fn() }));
      });
      return ctx;
    };
  });

  beforeEach(() => {
    jest.clearAllMocks();
    gameState.reset();
    settings.soundEnabled = true;
    _setAudioLoaded(true); // Simulate audio being loaded for tests
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      value: 800,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      value: 600,
    });
  });

  afterEach(() => {
    _setAudioLoaded(false); // Reset audio state after each test
  });

  test('preload is a no-op (audio loads lazily on user interaction)', () => {
    const load = { audio: jest.fn() };
    preload.call({ load });

    expect(load.audio).not.toHaveBeenCalled();
  });

  test('a piercing ball breaks a brick without bouncing off it', () => {
    const scene = createMockScene();
    create.call(scene);
    const state = getGameState(scene);
    const process = scene.processors[1];

    expect(process('ball', {})).toBe(true);
    expect(handleBrickCollision).not.toHaveBeenCalled();

    state.power = { type: 'pierce', left: 1000 };
    expect(process('ball', {})).toBe(false);
    expect(handleBrickCollision).toHaveBeenCalledTimes(1);
    expect(state.rally).toBe(1);

    // A lost ball ends the rally and the power-up.
    state.livesBalls = [];
    scene.physics.world.emit('worldbounds', state.ball.body, false, true);
    expect(state.rally).toBe(0);
    expect(state.power).toBeNull();
  });

  test('the last bricks break by themselves, but not while paused', () => {
    const scene = createMockScene();
    create.call(scene);
    const state = getGameState(scene);
    const last = { active: true, destroyed: false };
    state.bricksGroup.items.push({ active: false, destroyed: true }, last);
    state.bricksCreated = true;
    state.totalBricks = 50;
    state.ball.setVelocity(100, -100);

    state.paused = true;
    update.call(scene, 0, GAME_CONSTANTS.SWEEP_DELAY);
    expect(handleBrickCollision).not.toHaveBeenCalled();

    state.paused = false;
    update.call(scene, 0, GAME_CONSTANTS.SWEEP_DELAY);
    expect(handleBrickCollision).toHaveBeenCalledWith(
      scene,
      state.ball,
      last,
      state
    );
    // It is not the player's hit, so the rally doesn't grow.
    expect(state.rally).toBe(0);
  });

  test('a lost ball calls off the sweep, and never relaunches after a win', () => {
    jest.useFakeTimers();
    const scene = createMockScene();
    create.call(scene);
    const state = getGameState(scene);
    const loseBall = () =>
      scene.physics.world.emit('worldbounds', state.ball.body, false, true);
    state.idleTime = GAME_CONSTANTS.SWEEP_DELAY - 1;
    state.sweeping = true;

    loseBall();
    expect(state).toMatchObject({ idleTime: 0, sweeping: false });

    state.gameEnded = true;
    jest.advanceTimersByTime(GAME_CONSTANTS.LIFE_LOST_RESTART_DELAY);
    expect(state.ball.body.velocity).toEqual({ x: 0, y: 0 });

    const { lives } = state;
    loseBall();
    expect(state.lives).toBe(lives);
    expect(showGameOver).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  test('sounds are MP3s, and download only while sound is on', async () => {
    _setAudioLoaded(false);
    settings.soundEnabled = false;
    const scene = createMockScene();
    create.call(scene);

    scene.input.events['pointermove']({ x: 100 });
    expect(scene.load.audio).not.toHaveBeenCalled();

    settings.soundEnabled = true;
    scene.input.events['pointermove']({ x: 120 });
    expect(scene.load.audio).toHaveBeenCalledTimes(5);
    scene.load.audio.mock.calls.forEach(([, url]) =>
      expect(url).toMatch(/\.mp3$/)
    );

    scene.input.events['pointermove']({ x: 140 });
    expect(scene.load.audio).toHaveBeenCalledTimes(5);
  });

  test('create configures scene, physics, and controls', async () => {
    jest.useFakeTimers();
    const scene = createMockScene();

    create.call(scene);
    await Promise.resolve();
    const state = getGameState(scene);

    expect(createLivesDisplay).toHaveBeenCalledWith(scene, state);
    expect(createScoreText).toHaveBeenCalledWith(scene, state);
    expect(createBricksFromResume).toHaveBeenCalledWith(scene, state);
    expect(createCountdownText).toHaveBeenCalledWith(scene, state);
    expect(startCountdown).toHaveBeenCalledWith(scene, state);
    expect(state.paddle).toBeDefined();
    expect(state.ball).toBeDefined();
    expect(scene.colliders.length).toBe(2);
    expect(scene.physics.world.on).toHaveBeenCalled();

    state.paused = false;
    const moveHandler = scene.input.events['pointermove'];
    moveHandler({ x: 1000 });
    expect(state.paddle.x).toBeLessThanOrEqual(
      window.innerWidth - state.paddle.width / 2
    );

    // A tap moves the paddle too.
    scene.input.events['pointerdown']({ x: 300 });
    expect(state.paddle.x).toBe(300);

    // The 3-2-1, paused by the engine and not the player, still steers.
    state.paused = true;
    moveHandler({ x: 320 });
    expect(state.paddle.x).toBe(320);

    // Paused by the player, behind a level card, or after the game, it doesn't.
    const pausedPosition = state.paddle.x;
    for (const flag of ['userPaused', 'betweenLevels', 'gameEnded']) {
      state[flag] = true;
      moveHandler({ x: 200 });
      expect(state.paddle.x).toBe(pausedPosition);
      state[flag] = false;
    }
    state.paused = false;

    scene.physics.world.emit('worldbounds', state.ball.body, false, false);

    scene.colliders[0]();
    expect(scene.sound.play).toHaveBeenCalledWith(AUDIO_KEYS.BALL_HIT);

    settings.soundEnabled = false;
    scene.sound.play.mockClear();
    scene.colliders[0]();
    expect(scene.sound.play).not.toHaveBeenCalled();
    settings.soundEnabled = true;

    scene.colliders[1]('ball', 'brick');
    expect(handleBrickCollision).toHaveBeenCalledWith(
      scene,
      'ball',
      'brick',
      state
    );
    expect(scene.sound.play).toHaveBeenCalledWith(AUDIO_KEYS.BRICK_HIT);

    const keyboardHandler = scene.input.events['keydown-P'];
    keyboardHandler();
    expect(togglePause).toHaveBeenCalledWith(scene, state);

    // Print shortcuts and keys typed in an open dialog leave the game alone.
    togglePause.mockClear();
    keyboardHandler({ ctrlKey: true });
    keyboardHandler({ metaKey: true });
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.appendChild(dialog);
    keyboardHandler({});
    dialog.remove();
    expect(togglePause).not.toHaveBeenCalled();

    // Phaser can hand over the same press again before the next frame; it
    // toggles once. A held key's repeats leave the game alone.
    const press = {};
    keyboardHandler(press);
    keyboardHandler(press);
    keyboardHandler({ repeat: true });
    expect(togglePause).toHaveBeenCalledTimes(1);
    togglePause.mockClear();

    // A lost ball waits over the paddle, then launches at the set speed.
    const realSetVelocity = state.ball.setVelocity.bind(state.ball);
    state.ball.setPosition = jest.fn();
    state.ball.setVelocity = jest.fn(realSetVelocity);
    state.ball.setRotation = jest.fn();
    state.paddle.x = 260;
    scene.physics.world.emit('worldbounds', state.ball.body, false, true);
    expect(state.ball.setPosition).toHaveBeenCalledWith(
      260,
      expect.any(Number)
    );
    expect(state.ball.setVelocity).toHaveBeenLastCalledWith(0, 0);

    const speed = () =>
      Math.hypot(state.ball.body.velocity.x, state.ball.body.velocity.y);
    jest.advanceTimersByTime(GAME_CONSTANTS.LIFE_LOST_RESTART_DELAY - 1);
    expect(speed()).toBe(0);
    jest.advanceTimersByTime(1);
    expect(speed()).toBeCloseTo(
      GAME_CONSTANTS.BALL_SPEED * settings.ballSpeed,
      5
    );
    expect(state.ball.body.velocity.y).toBeLessThan(0);

    // No relaunch once the last life has gone in the meantime.
    jest.clearAllTimers();
    state.lives = 3;
    scene.physics.world.emit('worldbounds', state.ball.body, false, true);
    state.lives = 0;
    jest.runOnlyPendingTimers();
    expect(speed()).toBe(0);

    state.lives = 1;
    state.ball.destroy = jest.fn();
    scene.sound.play.mockClear();
    scene.physics.world.emit('worldbounds', state.ball.body, false, true);
    expect(showGameOver).toHaveBeenCalledWith(scene, state);
    expect(state.gameEnded).toBe(true);
    expect(state.ball.destroy).toHaveBeenCalled();
    expect(scene.sound.play).toHaveBeenCalledWith(AUDIO_KEYS.GAME_OVER);

    jest.useRealTimers();
  });

  test('the paddle aims the ball by where it lands', () => {
    const scene = createMockScene();
    create.call(scene);
    const state = getGameState(scene);
    state.paddle.x = 400;
    state.paddle.y = 500;
    state.paddle.displayWidth = 100;
    const speed = GAME_CONSTANTS.BALL_SPEED * settings.ballSpeed;

    state.ball.setPosition(400, 480);
    scene.colliders[0]();
    expect(state.ball.body.velocity.x).toBeCloseTo(0, 5);
    expect(state.ball.body.velocity.y).toBeCloseTo(-speed, 5);

    // The right end sends it out at the widest angle to the right.
    state.ball.setPosition(460, 480);
    scene.colliders[0]();
    const angle = GAME_CONSTANTS.PADDLE_MAX_BOUNCE_ANGLE * (Math.PI / 180);
    expect(state.ball.body.velocity.x).toBeCloseTo(speed * Math.sin(angle), 5);
    expect(state.ball.body.velocity.y).toBeCloseTo(-speed * Math.cos(angle), 5);

    // A ball clipping the paddle's side keeps the bounce physics gave it.
    state.ball.setVelocity(120, 80);
    state.ball.setPosition(455, 505);
    scene.colliders[0]();
    expect(state.ball.body.velocity).toEqual({ x: 120, y: 80 });
  });

  test('arrow keys and A/D steer the paddle while playing', () => {
    const scene = createMockScene();
    const keys = {
      LEFT: { isDown: false },
      RIGHT: { isDown: false },
      A: { isDown: false },
      D: { isDown: false },
    };
    scene.input.keyboard.addKeys = jest.fn(() => keys);
    create.call(scene);
    const state = getGameState(scene);
    // Not captured, so the keys still work in the settings dialog's controls.
    expect(scene.input.keyboard.addKeys).toHaveBeenCalledWith(
      'LEFT,RIGHT,A,D',
      false
    );
    state.paused = false;
    state.paddle.x = 400;

    keys.RIGHT.isDown = true;
    update.call(scene, 0, 100);
    expect(state.paddle.x).toBeCloseTo(
      400 + GAME_CONSTANTS.PADDLE_KEY_SPEED * 0.1,
      5
    );

    keys.RIGHT.isDown = false;
    keys.A.isDown = true;
    update.call(scene, 0, 10_000);
    expect(state.paddle.x).toBe(state.paddle.width / 2);

    state.userPaused = true;
    keys.A.isDown = false;
    keys.D.isDown = true;
    update.call(scene, 0, 100);
    expect(state.paddle.x).toBe(state.paddle.width / 2);
  });

  test('a ball waiting to launch rides on the paddle', () => {
    const scene = createMockScene();
    create.call(scene);
    const state = getGameState(scene);
    state.lives = 3;

    // In the 3-2-1, or the wait after a lost ball, the ball follows.
    state.paused = true;
    scene.input.events['pointermove']({ x: 240 });
    update.call(scene, 0, 16);
    expect(state.ball.x).toBe(240);
    expect(state.ball.y).toBe(getBallRestY());

    // Once launched it flies free of the paddle.
    state.ball.setVelocity(0, -200);
    scene.input.events['pointermove']({ x: 400 });
    update.call(scene, 0, 16);
    expect(state.ball.x).toBe(240);

    // Paused by the player, it stays where it was.
    state.ball.setVelocity(0, 0);
    state.userPaused = true;
    state.paddle.x = 500;
    update.call(scene, 0, 16);
    expect(state.ball.x).toBe(240);
  });

  test('a game paused while the résumé loads counts in on resume', async () => {
    const scene = createMockScene();
    create.call(scene);
    const state = getGameState(scene);
    state.userPaused = true;
    await Promise.resolve();
    await Promise.resolve();

    expect(startCountdown).not.toHaveBeenCalled();
    expect(state.wasInCountdown).toBe(true);
  });

  test('update triggers win flow when bricks are cleared', () => {
    const scene = createMockScene();
    attachGameState(scene, gameState);

    update.call(scene);
    expect(showWinMessage).not.toHaveBeenCalled();

    gameState.bricksCreated = true;
    gameState.bricksGroup = { countActive: () => 0 };
    gameState.lives = 2;
    gameState.winText = null;
    gameState.ball = { setVelocity: jest.fn(), setRotation: jest.fn() };
    gameState.bricksByRow = new Map();

    update.call(scene);

    expect(showWinMessage).toHaveBeenCalledWith(scene, gameState);
    expect(gameState.ball.setVelocity).toHaveBeenCalledWith(0, 0);
    expect(scene.sound.play).toHaveBeenCalledWith(AUDIO_KEYS.WIN_GAME);
    expect(gameState.paused).toBe(true);
  });

  test('update moves on to the next level instead of winning', () => {
    const scene = createMockScene();
    attachGameState(scene, gameState);
    gameState.bricksCreated = true;
    gameState.bricksGroup = { countActive: () => 0 };
    gameState.lives = 2;
    gameState.ball = { setVelocity: jest.fn(), setRotation: jest.fn() };
    hasNextLevel.mockReturnValueOnce(true);

    update.call(scene);

    expect(finishLevel).toHaveBeenCalledWith(scene, gameState);
    expect(showWinMessage).not.toHaveBeenCalled();
    expect(scene.sound.play).not.toHaveBeenCalledWith(AUDIO_KEYS.WIN_GAME);
  });

  test('update draws ball and paddle trails while playing', () => {
    const scene = createMockScene();
    attachGameState(scene, gameState);

    gameState.paused = false;
    gameState.ball = scene.physics.add
      .image(100, 200, 'ball')
      .setDisplaySize(20, 20);
    gameState.paddle = scene.physics.add
      .image(300, 545, 'paddle')
      .setDisplaySize(120, 20);

    update.call(scene);

    expect(scene.add.graphics).toHaveBeenCalledTimes(2);
    expect(gameState.ballTrailGraphics.fillCircle).toHaveBeenCalled();
    expect(gameState.paddleTrailGraphics.fillRoundedRect).toHaveBeenCalled();
  });

  describe('trails for each look', () => {
    const play = (scene) => {
      attachGameState(scene, gameState);
      gameState.paused = false;
      gameState.ball = scene.physics.add
        .image(100, 200, 'ball')
        .setDisplaySize(20, 20);
      gameState.paddle = scene.physics.add
        .image(300, 545, 'paddle')
        .setDisplaySize(120, 20);
    };

    afterEach(() => {
      settings.theme = 'dark';
    });

    test('Glass glows in the colour of the last brick broken', () => {
      settings.theme = 'dark';
      const scene = createMockScene();
      play(scene);
      gameState.lastHitColor = 0x4caf50;

      update.call(scene);

      const colors = gameState.ballTrailGraphics.fillStyle.mock.calls.map(
        ([color]) => color
      );
      expect(new Set(colors)).toEqual(new Set([0x4caf50]));
      // One trail point plus the stacked halo and under-paddle glow.
      expect(gameState.ballTrailGraphics.fillCircle).toHaveBeenCalledTimes(6);
      expect(
        gameState.paddleTrailGraphics.fillRoundedRect
      ).toHaveBeenCalledTimes(4);
    });

    test('Paper leaves a plain ink smear with no glow', () => {
      settings.theme = 'light';
      settings.ballColor = 0x16181d;
      const scene = createMockScene();
      play(scene);
      gameState.lastHitColor = 0x4caf50;

      update.call(scene);

      expect(gameState.ballTrailGraphics.fillCircle).toHaveBeenCalledTimes(1);
      expect(gameState.ballTrailGraphics.fillStyle).toHaveBeenCalledWith(
        0x16181d,
        expect.any(Number)
      );
      expect(
        gameState.paddleTrailGraphics.fillRoundedRect
      ).toHaveBeenCalledTimes(1);
    });

    test('trails switch blend mode with the look and survive a bare renderer', () => {
      const scene = createMockScene();
      play(scene);
      const setBlendMode = jest.fn();
      gameState.ballTrailGraphics = {
        clear: jest.fn(),
        fillStyle: jest.fn(),
        fillCircle: jest.fn(),
        setBlendMode,
      };
      gameState.paddleTrailGraphics = {
        clear: jest.fn(),
        fillStyle: jest.fn(),
        fillRect: jest.fn(),
      };

      settings.theme = 'dark';
      update.call(scene);
      expect(setBlendMode).toHaveBeenLastCalledWith(1);
      expect(gameState.paddleTrailGraphics.fillRect).toHaveBeenCalledTimes(1);

      settings.theme = 'light';
      update.call(scene);
      expect(setBlendMode).toHaveBeenLastCalledWith(0);
    });
  });
});
