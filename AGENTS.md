# Brick Breaker Resume agent guide

## Start here

**Write a contract before you change anything.** Put it in your first reply, and in `PROGRESS.md` for work that will span sessions:

- **Goal:** the outcome, in one sentence.
- **Inputs:** the files, issue or data you start from.
- **Output:** what will change: files, behavior, a pull request.
- **Constraints:** the rules below and anything the request rules out.
- **done_when:** the command whose result proves the work, such as a named test that fails now and will pass.

**Prove it; don't predict it.**

1. Write a test that fails on the current code, run it, and show the failure. For docs-only work, done_when is the check that covers the files (`npx prettier --check <files>` and `python3 scripts/check_agent_rules.py`).
2. Make the change.
3. Run the full suite: `npm run quality` (formatting, lint, Jest coverage and Playwright).
4. Report every check you ran and its result. For anything still failing, give the expected result, the actual result and the output, and name any check you did not run.

Stop after three attempts at the same failure, or as soon as an attempt gives the same result as the one before, and report what you tried instead of trying again. Never edit, skip or loosen the test that grades a fix to make it pass; if that test is wrong, stop and say why. "Should pass now" is not done: done_when passing in this session is.

**Where things live**

- Commands: [Commands and runtime caveat](#commands-and-runtime-caveat) below.
- Design: [docs/architecture.md](docs/architecture.md) (diagrams) and [Behavior to preserve](#behavior-to-preserve) below.
- Code: [Where to work](#where-to-work) below maps `main.js`, `src/`, `styles/` and the résumé parser.
- Tests: `tests/` (Jest, with `tests/mockScene.js`) and `e2e/brick-breaker.spec.js` (Playwright).

**Rules a check enforces.** When a rule keeps being broken, add a check (a test, a lint rule, a hook, a CI step) rather than another line of prose.

- Branch names never start with `claude`, nothing is pushed straight to `main`, and nothing is force-pushed (`--force-with-lease` on your own unmerged branch is fine). `.claude/hooks/branch_guard.py` stops those commands in Claude Code, and `agent-rules.yml` fails a pull request from such a branch.
- Docs never name a server: no IP addresses (examples use 192.0.2.0/24, 198.51.100.0/24 or 203.0.113.0/24), home folder paths, SSH user names or private instance names. `scripts/check_agent_rules.py`, run by `agent-rules.yml`, checks every tracked Markdown file, and every tracked file for the terms in the `AGENT_RULES_FORBIDDEN` repository variable. Run it before pushing.
- `.claude/settings.json` keeps Claude Code from reading `.env` files.
- Phaser loads only after Start: ESLint's `no-restricted-imports` in `eslint.config.js` rejects a static `import` of `phaser`; `main.js` loads it with `import('phaser')`.

**`PROGRESS.md`** (git-ignored) carries long work between sessions: the contract, what is done, decisions, dead ends and the next step. Read it first if it exists, and delete it once the work merges.

## Scope and workspace

This is a static Phaser 4 game built with Vite. Resume text becomes breakable bricks; browser storage holds the theme and high score. It is linked from the separately maintained portfolio in `../nathanzimmerman.com` and deployed at `resume.nathanzimmerman.com`.

The portfolio and this repo are independent Git repositories, alongside the other portfolio projects (`../wheelhouse`, `../know-ball`, `../rabbit-ears`). Read each repo's guide before editing it. Check the working tree and preserve unrelated changes. See `docs/architecture.md` for design context; keep this guide aligned with executable configuration.

## Where to work

- `index.html` and `main.js`: browser entry and UI wiring. Phaser is imported and started only after the Start button is clicked.
- `src/game.js`: scene lifecycle and gameplay; `src/state.js`: scene-owned runtime state; `src/config.js` and `src/constants.js`: Phaser configuration and shared constants.
- `src/bricks.js`, `src/brickLayout.js`, and `src/textures.js`: brick creation, layout, and generated textures. The game and start overlay share the layout calculation.
- `src/typeset.js`: the Paper (typeset) layout; `src/brickDom.js`: DOM rendering of bricks, ghosts, and page marks shared by the overlay and the game.
- `src/ui.js`, `src/settings.js`, and `src/overlay.js`: DOM UI, settings, and overlays; `styles/*.css` are linked directly from `index.html` (`style.css` is only a placeholder). `styles/base.css` holds tokens and shared geometry, `styles/themes.css` the surfaces of each look, and `styles/fonts.css` the self-hosted Newsreader import.
- `scripts/generate_resume_json.js`: CommonJS resume parser using Mammoth and JSDOM.
- `public/assets/Nathan Zimmerman Resume.docx`: resume source; `public/assets/resume.json`: generated data. The browser fetches them as `assets/...`, which Vite serves from `public/`.
- `tests/`: Jest units, including `mockScene.js` and `setupTests.js`; `e2e/brick-breaker.spec.js`: real-browser gameplay checks.

## Commands and runtime caveat

Run commands from the repository root. Node 26 LTS everywhere: `.nvmrc` (which CI reads), `engines` in `package.json`, and the Dockerfile's build image. Change them together.

- Install: `npm ci`.
- Develop: `npm run dev` (port **8080**, automatically opens a browser).
- Build: `npm run build` produces `dist/`; `npm start` previews the build.
- Regenerate resume data: `npm run generate:resume`. Both development and build commands invoke this through lifecycle hooks.
- Unit tests: `npm test`; target a file with `npm test -- --runInBand tests/bricks.test.js`.
- Lint/coverage: `npm run lint` and `npm run test:coverage`.
- Browser tests: `npm run test:e2e`; install Chromium with `npx playwright install chromium` if needed.
- Full CI gate: `npm run quality` runs formatting, lint, Jest coverage, and Playwright; Playwright invokes the production build and resume generation.
- Documentation-only checks: `npx prettier --check <files>`.

## Behavior to preserve

- Update resume source or parser logic before regenerating JSON; direct JSON edits are overwritten by the next development/build run. The parser emits an array of `{ tag, text }` entries, with one `li` entry per list item; review the tracked `public/assets/resume.json` diff after regeneration.
- The two themes are complete looks, not recolors. `dark` (the default) is Glass: the justified wall of glowing bricks. `light` is Paper: the résumé typeset as a printed page, one word per brick. `document.documentElement.dataset.theme` selects the layout, and `THEME_LOOKS` in `src/constants.js` holds each look's defaults.
- Every brick carries a `wordIndex`, its word's position in the résumé, which is the same in both layouts. Switching themes mid-game rebuilds the remaining bricks from `state.brokenWords`; keep that index stable when changing either layout. Everything on the Paper page is a brick: the rule under the contact line and the bullet dots are keyed `rule-N` and `dot-N`, and exist only in that layout.
- When the résumé doesn't fit on one screen, `src/levels.js` splits it into levels, sized so each fits in both looks (a theme switch never changes what a level holds). Sections start a level when they can; a long section carries on into the next. `src/bricks.js` plans the levels on first layout and splits again from the current level's first line after a resize, so `wordIndex` keys (counted from the level's first line) stay valid. `state.brokenWords` resets each level; `brokenBefore` keeps the running count. Between levels `finishLevel` shows a card and `startNextLevel` lays out the next one. Narrow or short screens (`COMPACT_WALL_WIDTH`, `COMPACT_WALL_HEIGHT`) set the Glass wall tighter at the same type size, and a phone held sideways may shrink the Paper type a little (`MIN_SCALE_SHORT`), so landscape gets about as many levels as portrait. Bricks stop at `getBrickZoneBottom` in `src/playfield.js`: three quarters down, but never within `BRICK_PADDLE_CLEARANCE` of the paddle.
- The typeset layout measures words with the same font strings the DOM renders (`TYPESET_FAMILIES`). Change a typeface in `src/typeset.js` and `styles/base.css` together. Newsreader ships from `@fontsource-variable/newsreader` so the Content Security Policy can stay on `'self'`.
- The Phaser canvas is transparent; the page paints the backdrop behind it. Ball and paddle glow is drawn by the trail graphics in `src/game.js`.
- The HUD (`#hud`: lives, controls, score) is DOM, styled per look in `styles/components.css`. `state.livesBalls` entries and `state.scoreText` are small adapters over it created in `src/ui.js`, so game logic still pops a life and updates a score label. `src/settings.js` publishes `--ball-color`, `--paddle-color`, and `--paddle-width` on the root for the life pips and the settings preview.
- The start screen renders both looks at once. Each `.look-pane` carries `data-look` (which applies that look's tokens regardless of the page theme) and a `.look-resume[data-mode]` naming its layout; panes are clipped at `--split`. A mouse leans the seam by hovering (CSS); a finger or pen drags it (`enableSeamDrag` in `src/overlay.js`). Choosing a side applies the theme, sweeps `--split` to that edge, and starts Phaser after the sweep.
- Preserve pause/resume and countdown behavior, resize handling, mouse/touch/keyboard controls, scoring, and persisted high scores. Pause, resume and restart live in `src/ui.js` (`pauseGame`, `resumeGame`, `restartGame`): a dialog or a hidden tab pauses the game; closing a dialog counts back in with 3-2-1 unless the player had paused first. The countdown and lost-ball relaunch respect the paused scene clock.
- The settings and high-score dialogs are native `<dialog>` elements opened with `showModal()` through `src/dialogs.js`, so Escape, focus trapping and focus return come from the browser. `src/settings.js` only wires the controls inside the settings dialog.
- Game over and a cleared résumé show a card with Play again (restarts the scene), Download résumé and Portfolio. The paddle aims the ball by where it lands (`src/ballPhysics.js`); positions above the HUD come from `src/playfield.js`, which measures the HUD so touch sizes and the iPhone safe area are respected.
- HUD icons are inline SVG in `index.html`; there is no icon font or other third-party request, so the Content Security Policy stays on `'self'`. Browsers ignore `frame-ancestors` and `X-Content-Type-Options` in a meta tag, so those are nginx response headers (README "Response headers", and the `Dockerfile`).
- Access active scene state through the helpers in `src/state.js`; the exported `gameState` singleton is a fallback, while gameplay attaches its own state to the scene.
- Render resume text with `textContent` and retain validation of stored theme, high score, and asset paths. Other gameplay settings are currently session-only.
- Browser modules use ES imports. The resume parser and ESLint config use CommonJS; Jest transforms application imports with Babel (`jest.config.cjs`, `babel.config.cjs`). Changing package module type affects these boundaries.
- Vite 8's chunk configuration uses `rolldownOptions`; keep Phaser in its lazy chunk so the start screen stays light.

## Verification and delivery

Run checks appropriate to the change, using `npm run quality` for broad application changes. Use `tests/mockScene.js` for logic tests and Playwright for canvas/DOM integration on desktop and mobile. Coverage thresholds live in `jest.config.cjs`. Report failures and unrun checks; format only changed files.

Playwright hardcodes port **4173**, shared with the sibling repos, and reuses an existing server outside CI. Stop unrelated preview servers before testing and run sibling browser suites sequentially to avoid testing the wrong app.

`.github/workflows/ci.yml` runs CI on pull requests and pushes to `main`, then deploys the built `dist/` artifact to GCP only for successful pushes to `main`. The deploy job runs in the `production` environment, one deploy at a time and only for the commit at the tip of `main` (an older run that finishes later skips its deploy), refuses to run without the `GCP_KNOWN_HOSTS` secret, pins the VM's host key and passes its health check only once the live page names the new build's entry script. Pull request runs are cancelled by newer pushes, while every push to `main` is tested; Playwright's report and the traces of failed or retried tests are uploaded as the `playwright-report` artifact. Keep deployment within the requested scope and edit sources rather than generated build/test output. `.github/workflows/security.yml` runs CodeQL (TypeScript/JavaScript and the workflows), GitHub's dependency review on pull requests and an audit of shipped npm packages for high or critical advisories, on pull requests, `main` and every Monday; it is apart from the deploy, so a new advisory never holds one. Actions are pinned to commit SHAs with their version in a comment (`@<sha> # v7`); Dependabot updates both.

`overrides` in `package.json` pins dev-only transitive packages past advisories. `jest-config`'s `deepmerge` is swapped for `@stackline/deepmerge@1.1.2`, a drop-in fork, because `deepmerge` 4.x (4.3.1 is its latest) has an unfixed prototype pollution advisory (CVE-2026-93753). The fork was checked on 2026-12-13: no install scripts, no dependencies, and its `dist/` has no `require`, network or environment access. It only runs under Jest. Keep it pinned to an exact version and the lockfile's integrity hash, and read the new `dist/` before moving it. Drop the override once `deepmerge` ships a fix or Jest stops depending on it.

README images live in `docs/images/`. `docs/architecture.md` holds the Mermaid diagrams, using the classDef palette shared with the portfolio; the README embeds its containers diagram, so change both together.
