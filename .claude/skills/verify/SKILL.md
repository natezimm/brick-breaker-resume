---
name: verify
description: 'Check a change to Brick Breaker Resume by playing the built game in a browser and trying to break it. Use before shipping any change to what the game does or how it looks, but not for docs or tests alone.'
user-invocable: true
---

Run everything from the repository root.

1. Build and serve: `npm run build && npm run preview -- --host 127.0.0.1 --port 4180 --strictPort --no-open`, in the background. It is up when http://127.0.0.1:4180 answers. Port 4173 belongs to the test suites.
2. Play it with Playwright at 1280×900 and as a Pixel 5, starting once from Play on Paper and once from Play on Glass. Score a point, take screenshots and look at them. Collect page errors and any request that leaves the site; there should be none.
3. Try to break your change. Pick what it could affect:
   - Switch theme in settings mid-game: broken words stay broken, and the score and lives hold.
   - Turn the phone on its side and back: every brick stays on screen and above the paddle.
   - Press P during the 3-2-1, P twice quickly, and Escape in settings: one countdown, then play.
   - Miss every ball, then Play again: five lives, score 0, and the best score still there after a reload.
   - Put junk in `brickBreakerTheme` and `brickBreakerHighScore` in localStorage: Glass, and a best of 0.
4. Stop the server you started. Say what you ran and what it showed, with the screenshots. If it didn't build or start, give the error.

This adds to `npm run quality`; it doesn't replace it.
