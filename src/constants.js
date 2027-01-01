export const GAME_CONSTANTS = {
  INITIAL_LIVES: 5,
  INITIAL_SCORE: 0,
  PADDLE_WIDTH: 100,
  PADDLE_HEIGHT: 20,
  BALL_SIZE: 20,
  BALL_RADIUS: 10,
  BALL_INITIAL_VELOCITY: { x: 200, y: -200 },
  // Ball speed in px/s at the 1.0x setting, as the length of the initial velocity.
  BALL_SPEED: Math.hypot(200, 200),
  // A launch leaves between these angles from vertical, to either side.
  LAUNCH_MIN_ANGLE: 12,
  LAUNCH_MAX_ANGLE: 35,
  // Where the ball meets the paddle sets its angle. The centre sends it straight up, the edges this far out.
  PADDLE_MAX_BOUNCE_ANGLE: 60,
  // Arrow keys and A/D move the paddle this fast, in px/s.
  PADDLE_KEY_SPEED: 760,
  // Clearance between the paddle and the HUD. Touch screens leave room for a thumb.
  PADDLE_GAP: 6,
  PADDLE_GAP_TOUCH: 30,
  // The ball rests this far above the paddle's centre before a launch.
  BALL_REST_OFFSET: 25,
  HUD_HEIGHT: 44,
  RELAYOUT_DELAY: 150,
  LIFE_LOST_RESTART_DELAY: 2000,
  BRICK_HEIGHT: 24,
  BRICK_PADDING: 4,
  BASE_BRICK_WIDTH: 10,
  // Narrow or short screens, such as a phone held either way, set the wall
  // tighter at the same type size, so more of the résumé fits on each level.
  COMPACT_WALL_WIDTH: 600,
  COMPACT_WALL_HEIGHT: 500,
  COMPACT_BRICK_HEIGHT: 20,
  COMPACT_BRICK_WIDTH: 8,
  MARGIN_TOP: 10,
  COUNTDOWN_START: 3,
  COUNTDOWN_INTERVAL: 1000,
  MAX_BRICK_HEIGHT_RATIO: 0.75,
  // The least room left between the lowest brick and the paddle.
  BRICK_PADDLE_CLEARANCE: 44,
  TRAIL_LENGTH: 7,
  // Each brick broken since the last lost ball adds this share of the set
  // speed, up to the most.
  RALLY_SPEED_STEP: 0.01,
  RALLY_SPEED_MAX: 0.6,
  // Once this share of a level is left, and the ball has hit nothing for the
  // delay, the last bricks break one after another. Times are in ms.
  SWEEP_SHARE: 0.1,
  SWEEP_MIN: 3,
  SWEEP_MAX: 10,
  SWEEP_DELAY: 6000,
  SWEEP_INTERVAL: 160,
  // One power-up falls for this many bricks, at this speed in px/s. The size
  // matches .power-up in styles/base.css.
  POWER_UP_EVERY: 12,
  POWER_UP_SPEED: 170,
  POWER_UP_WIDTH: 64,
  POWER_UP_HEIGHT: 24,
  // How much wider the Wide power-up makes the paddle, up to half the window.
  WIDE_PADDLE_SCALE: 1.6,
};

export const COLORS = {
  BACKGROUND: '#FFFFFF',
  PADDLE: 0xa9a9a9,
  BALL: 0xa9a9a9,
  TEXT: '#000000',
  TEXT_LIGHT: '#A9A9A9',
  GAME_OVER: '#f00',
  BRICK_COLORS: [0xf44336, 0xffc107, 0x4caf50, 0x2196f3],
  INK: 0x16181d,
};

export const THEMES = Object.freeze({
  LIGHT: 'light',
  DARK: 'dark',
});

/**
 * Each theme is a complete look. `dark` is Glass, a justified wall of glowing
 * bricks. `light` is Paper, the résumé typeset as a printed page.
 */
export const THEME_LOOKS = Object.freeze({
  [THEMES.DARK]: Object.freeze({
    layout: 'wall',
    ball: 0xffffff,
    paddle: 0xffffff,
    accent: 0x3b9dff,
  }),
  [THEMES.LIGHT]: Object.freeze({
    layout: 'typeset',
    ball: COLORS.INK,
    paddle: COLORS.INK,
    accent: COLORS.INK,
  }),
});

export const AUDIO_KEYS = {
  BALL_HIT: 'ballHit',
  BRICK_HIT: 'brickHit',
  LOSE_LIFE: 'loseLife',
  WIN_GAME: 'winGame',
  GAME_OVER: 'gameOver',
};

export const TEXTURE_KEYS = {
  PADDLE: 'paddleTexture',
  BALL: 'ballTexture',
};
