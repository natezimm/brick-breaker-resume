# Brick Breaker Resume agent guide

## Start here

**Write a contract before you change anything.** Put it in your first reply, and in `PROGRESS.md` for work that will span sessions:

- **Goal:** the outcome, in one sentence.
- **Inputs:** the files, issue or data you start from.
- **Output:** what will change: files, behavior, a pull request.
- **Constraints:** the rules below and anything the request rules out.
- **done_when:** the command whose result proves the work, such as a named test that fails now and will pass.

**Prove the change with a check.**

1. Write a test that fails on the current code, run it, and show the failure. For docs-only work, done_when is the check that covers the files: `npx prettier --check <files>` and `python3 scripts/check_agent_rules.py`.
2. Make the change.
3. Run the full suite with `npm run quality`, which runs formatting, lint, Jest coverage and Playwright.
4. When the change reaches what the player sees or does, play it with the [verify skill](.claude/skills/verify/SKILL.md).
5. Run `/code-review` on the diff, and fix or answer its findings before marking the pull request ready.
6. Report every check you ran and its result. For anything still failing, give the expected result, the actual result and the output, and name any check you did not run.

Stop after three attempts at the same failure, or as soon as an attempt gives the same result as the one before, and report what you tried instead of trying again. Never edit, skip or loosen the test that grades a fix to make it pass. If that test is wrong, stop and say why. "Should pass now" is not done. The work is done when done_when passes in this session.

**Where things live**

- Commands: [Commands and runtime caveat](#commands-and-runtime-caveat) below.
- Design: the diagrams in [docs/architecture.md](docs/architecture.md), and [Behavior to preserve](#behavior-to-preserve) below.
- Principles: [docs/product.md](docs/product.md) (who it is for, what it will not do), [docs/design.md](docs/design.md) (the two looks) and [docs/security.md](docs/security.md) (threat model, including what is not a concern). A change that alters one of them updates it in the same pull request.
- Code: [Where to work](#where-to-work) below maps `main.js`, `src/`, `styles/` and the résumé parser.
- Tests: Jest units in `tests/`, with `tests/mockScene.js`, and Playwright tests in `e2e/brick-breaker.spec.js`.

**Rules a check enforces.** When a rule keeps being broken, add a check, such as a test, a lint rule, a hook or a CI step, rather than another line of prose.

- Branch names never start with `claude`, nothing is pushed straight to `main`, and nothing is force-pushed. `--force-with-lease` on your own unmerged branch is fine. `.claude/hooks/branch_guard.py` stops those commands in Claude Code, and `agent-rules.yml` fails a pull request from such a branch.
- Docs never name a server. That rules out IP addresses, home folder paths, SSH user names and private instance names. Example addresses come from 192.0.2.0/24, 198.51.100.0/24 or 203.0.113.0/24. `scripts/check_agent_rules.py`, run by `agent-rules.yml`, checks every tracked Markdown file, and every tracked file for the terms in the `AGENT_RULES_FORBIDDEN` repository variable. Run it before pushing.
- `.claude/settings.json` keeps Claude Code from reading `.env` files.
- Commits and pull requests carry no AI attribution: no `Co-Authored-By` or session-link lines and no "Generated with" footers. `.claude/settings.json` (`attribution`) and `.codex/config.toml` (`commit_attribution`) turn them off; Gemini CLI has no such setting, so `.gemini/settings.json` points it at this file and this rule.
- Phaser loads only after Start. ESLint's `no-restricted-imports` rule in `eslint.config.js` rejects a static `import` of `phaser`, and `main.js` loads it with `import('phaser')`.

**`PROGRESS.md`** is git-ignored and carries long work between sessions: the contract, what is done, decisions, dead ends and the next step. Read it first if it exists, and delete it once the work merges.

## Scope and workspace

This is a static Phaser 4 game built with Vite. Résumé text becomes breakable bricks, and browser storage holds the theme and high score. The separately maintained portfolio in `../nathanzimmerman.com` links to it, and it is deployed at `resume.nathanzimmerman.com`.

The portfolio and this repo are independent Git repositories, next to the other portfolio projects: `../wheelhouse`, `../know-ball` and `../rabbit-ears`. Read each repo's guide before editing it. Check the working tree and preserve unrelated changes. See `docs/architecture.md` for design context. Keep this guide in line with the executable configuration.

## Where to work

- `index.html` and `main.js`: browser entry and UI wiring. `main.js` imports and starts Phaser only after the player clicks Start.
- `src/game.js`: scene lifecycle and gameplay. `src/state.js`: scene-owned runtime state. `src/config.js` and `src/constants.js`: Phaser configuration and shared constants.
- `src/bricks.js`, `src/brickLayout.js` and `src/textures.js`: brick creation, layout and generated textures. The game and the start overlay share the layout calculation.
- `src/typeset.js`: the Paper layout, also called typeset. `src/brickDom.js`: DOM rendering of bricks, ghosts and page marks, shared by the overlay and the game.
- `src/ui.js`, `src/settings.js` and `src/overlay.js`: DOM UI, settings and overlays. `index.html` links `styles/*.css` directly, and `style.css` is only a placeholder. `styles/base.css` holds tokens and shared geometry, `styles/themes.css` the backgrounds and panels of each look, and `styles/fonts.css` the self-hosted Newsreader import.
- `scripts/generate_resume_json.js`: CommonJS résumé parser using Mammoth and JSDOM.
- `public/assets/Nathan Zimmerman Resume.docx`: résumé source. `public/assets/resume.json`: generated data. The browser fetches them as `assets/...`, which Vite serves from `public/`.
- `resume.html`: the résumé as a plain page to read, print or save as a PDF. `vite.config.js` fills it in at build time with `src/resumePage.js`. `styles/resume.css` styles it, apart from the game's styles.
- `src/pace.js` and `src/powerUps.js`: the rally's speed, the last few bricks, and the power-ups.
- `tests/`: Jest units, including `mockScene.js` and `setupTests.js`. `e2e/brick-breaker.spec.js`: gameplay checks in a real browser.

## Commands and runtime caveat

Run commands from the repository root. Every runtime uses Node 26 LTS: `.nvmrc`, which CI reads, `engines` in `package.json`, and the Dockerfile's build image. Change them together.

- Install: `npm ci`.
- Develop: `npm run dev` serves on port **8080** and opens a browser.
- Build: `npm run build` produces `dist/`, and `npm start` previews the build.
- Regenerate résumé data: `npm run generate:resume`. The development and build commands run it through lifecycle hooks.
- Unit tests: `npm test`. Target a file with `npm test -- --runInBand tests/bricks.test.js`.
- Lint and coverage: `npm run lint` and `npm run test:coverage`.
- Browser tests: `npm run test:e2e`. Install Chromium with `npx playwright install chromium` if needed.
- Full CI gate: `npm run quality` runs formatting, lint, Jest coverage and Playwright. Playwright runs the production build, which regenerates the résumé data.
- Documentation-only checks: `npx prettier --check <files>`.

## Behavior to preserve

- Update the résumé source or the parser before regenerating JSON. The next development or build run overwrites direct JSON edits. The parser emits an array of `{ tag, text }` entries, with one `li` entry per list item. An entry also has `links`, a list of `{ text, href }`, when the document links from it to a web or email address. Review the diff of the tracked `public/assets/resume.json` after regeneration.
- The two themes are complete looks, not recolors. `dark`, the default, is Glass, the justified wall of glowing bricks. `light` is Paper, the résumé typeset as a printed page with one word per brick. `document.documentElement.dataset.theme` selects the layout, and `THEME_LOOKS` in `src/constants.js` holds each look's defaults.
- Every brick carries a `wordIndex`, its word's position in the résumé, which is the same in both layouts. Switching themes mid-game rebuilds the remaining bricks from `state.brokenWords`, so keep that index stable when changing either layout. Everything on the Paper page is a brick. The rule under the contact line and the bullet dots are keyed `rule-N` and `dot-N`, and exist only in that layout.
- When the résumé doesn't fit on one screen, `src/levels.js` splits it into levels sized to fit in both looks, so a theme switch never changes what a level holds. Sections start a level when they can, and a long section carries on into the next. `src/bricks.js` plans the levels on first layout and splits again from the current level's first line after a resize. That keeps the `wordIndex` keys valid, because they count from the level's first line. `state.brokenWords` resets each level, and `brokenBefore` keeps the running count. Between levels, `finishLevel` shows a card and `startNextLevel` lays out the next one. Narrow or short screens, set by `COMPACT_WALL_WIDTH` and `COMPACT_WALL_HEIGHT`, pack the Glass wall tighter at the same type size. A phone held sideways may shrink the Paper type down to `MIN_SCALE_SHORT`. Together these give landscape about as many levels as portrait. Bricks stop at `getBrickZoneBottom` in `src/playfield.js`, three quarters of the way down but never within `BRICK_PADDLE_CLEARANCE` of the paddle.
- The typeset layout measures words with the same font strings the DOM renders, `TYPESET_FAMILIES`. Change a typeface in `src/typeset.js` and `styles/base.css` together. Newsreader ships from `@fontsource-variable/newsreader` so the Content Security Policy can stay on `'self'`.
- The Phaser canvas is transparent, and the page paints the backdrop behind it. The trail graphics in `src/game.js` draw the ball and paddle glow.
- The HUD, `#hud`, holds the lives, controls and score. It is DOM, styled per look in `styles/components.css`. `src/ui.js` creates `state.livesBalls` entries and `state.scoreText` as small adapters over it, so game logic still pops a life and updates a score label. `src/settings.js` sets `--ball-color`, `--paddle-color` and `--paddle-width` on the root for the life pips and the settings preview.
- The start screen renders both looks at once. Each `.look-pane` carries `data-look`, which applies that look's tokens whatever the page theme is, and a `.look-resume[data-mode]` naming its layout. The panes are clipped at `--split`. Hovering a mouse leans the seam with CSS, and a finger or pen drags it with `enableSeamDrag` in `src/overlay.js`. Choosing a side applies the theme, sweeps `--split` to that edge and starts Phaser after the sweep.
- Preserve pause, resume and countdown behavior, resize handling, mouse, touch and keyboard controls, scoring and persisted high scores. `pauseGame`, `resumeGame` and `restartGame` in `src/ui.js` handle pause, resume and restart. A dialog or a hidden tab pauses the game. Closing a dialog counts back in with 3-2-1 unless the player had paused first. The countdown and the lost-ball relaunch respect the paused scene clock.
- The settings and high-score dialogs are native `<dialog>` elements opened with `showModal()` through `src/dialogs.js`, so the browser handles Escape, focus trapping and focus return. `src/settings.js` only wires the controls inside the settings dialog.
- Game over and a cleared résumé show a card with Play again, which restarts the scene, Read résumé, Download résumé and Portfolio. `src/ballPhysics.js` aims the ball by where it lands on the paddle. Positions above the HUD come from `src/playfield.js`, which measures the HUD so that touch sizes and the iPhone safe area are respected.
- HUD icons are inline SVG in `index.html`. There is no icon font or other third-party request, so the Content Security Policy stays on `'self'`. Browsers ignore `frame-ancestors` and `X-Content-Type-Options` in a meta tag, so nginx sends them as response headers. See "Response headers" in the README and the `Dockerfile`.
- Read active scene state through the helpers in `src/state.js`. The exported `gameState` singleton is a fallback, and gameplay attaches its own state to the scene.
- Render résumé text with `textContent`, and keep the validation of the stored theme, high score, settings and asset paths. `src/settings.js` saves the sound, ball speed, paddle width and custom colors under `brickBreakerSettings`, only when the player changes them. A paddle trimmed to fit a phone is not saved.
- `rallySpeed` in `src/ballPhysics.js` is the ball's speed in play: the player's setting, plus a little for each brick broken since the last lost ball. Every twelfth brick drops a power-up, a DOM word that falls to the paddle, one at a time. Pierce breaks bricks in the collider's process callback, which skips the bounce. Wide resizes the paddle through `currentPaddleWidth` and never changes the player's setting. Once a tenth of a level is left and the ball has hit nothing for six seconds, the last bricks break one after another and still score. The numbers are in `GAME_CONSTANTS`. A lost ball, a cleared level or a new game clears the rally and any power-up.
- Browser modules use ES imports. The résumé parser and the ESLint config use CommonJS. Jest transforms application imports with Babel, configured in `jest.config.cjs` and `babel.config.cjs`. Changing the package module type affects these boundaries.
- Vite 8's chunk configuration uses `rolldownOptions`. Keep Phaser in its lazy chunk so the start screen stays small.

## Verification and delivery

Run the checks that fit the change, and `npm run quality` for broad application changes. Use `tests/mockScene.js` for logic tests and Playwright for canvas and DOM integration on desktop and mobile. Coverage thresholds live in `jest.config.cjs`. Report failures and unrun checks. Format only changed files.

Playwright hardcodes port **4173**, which the sibling repos also use, and reuses an existing server outside CI. Stop unrelated preview servers before testing, and run sibling browser suites one after another so you don't test the wrong app.

`.github/workflows/ci.yml` runs CI on pull requests and pushes to `main`, then deploys the built `dist/` artifact to GCP only for successful pushes to `main`. The deploy job runs in the `production` environment, one deploy at a time, and only for the commit at the tip of `main`. An older run that finishes later skips its deploy. The job refuses to run without the `GCP_KNOWN_HOSTS` secret, pins the VM's host key, and passes its health check only once the live page names the new build's entry script. Newer pushes cancel pull request runs, while every push to `main` is tested. CI uploads Playwright's report and the traces of failed or retried tests as the `playwright-report` artifact. Keep deployment within the requested scope, and edit sources rather than generated build or test output.

`.github/workflows/security.yml` runs on pull requests, on `main` and every Monday. It runs CodeQL on the JavaScript and the workflows, GitHub's dependency review on pull requests, and an audit of shipped npm packages for high or critical advisories. It is separate from the deploy, so a new advisory never holds one up. Actions are pinned to commit SHAs with their version in a comment, as in `@<sha> # v7`, and Dependabot updates both.

`overrides` in `package.json` moves dev-only transitive packages past advisories. Give them caret ranges, not exact versions, so a later fix can land without editing the override. An exact pin is what once made Dependabot's security updates fail. `parse5` 8 ships only as ES modules, so `jest.config.cjs` transforms it. `jest-config`'s `deepmerge` is swapped for `@stackline/deepmerge@1.1.2`, a drop-in fork, because `deepmerge` 4.x has an unfixed prototype pollution advisory, CVE-2026-93753. Its latest release is 4.3.1. The fork was checked on 2026-12-13. It has no install scripts and no dependencies, and its `dist/` has no `require`, network or environment access. It only runs under Jest. Keep it pinned to an exact version and the lockfile's integrity hash, and read the new `dist/` before moving it. Drop the override once `deepmerge` ships a fix or Jest stops depending on it.

README images live in `docs/images/`. `docs/architecture.md` holds the Mermaid diagrams, which use the classDef palette shared with the portfolio. The README embeds its containers diagram, so change both together.
