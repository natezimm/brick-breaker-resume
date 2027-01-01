# Security

The threat model for Brick Breaker Resume. It is short because the game is static files, with no accounts, server code or data about players. To report a problem, see [SECURITY.md](../SECURITY.md).

## What is worth protecting

- **What visitors are served.** Someone who could change the live files could run scripts under Nathan's domain or change the résumé.
- **The deploy key**, which can write to the server that also hosts Nathan's other sites.

## Who can reach what

| Who                   | Can reach                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any visitor           | The built files, all public, including the résumé `.docx`, its JSON and the source maps                                                                       |
| The visitor's browser | Its own theme, settings and high score in localStorage                                                                                                        |
| A pull request        | CI, with no deploy secrets. The build's token is read-only; `security.yml` can also write code scanning results and pull request comments, except from a fork |
| A push to `main`      | The `production` environment, its deploy secrets and the server                                                                                               |
| An npm package        | The build, and the browser if it is bundled                                                                                                                   |

## Defenses

- **Script injection:** the game renders résumé text with `textContent`, the résumé page escapes it at build time and keeps only web and email links, stored values are checked before use, the résumé path is on an allowlist, and the Content Security Policy in `index.html` limits every request to the site itself.
- **Framing and MIME sniffing:** nginx sends the headers a meta tag can't. See [Response headers](../README.md#response-headers).
- **Deploys:** only `main` deploys, after the tests pass. The server's SSH host key is pinned, secrets are passed as environment variables, and each file gets a signed provenance attestation.
- **Dependencies:** Actions are pinned to commit SHAs, and `security.yml` runs CodeQL, dependency review and an audit of the packages in `dependencies`, which today is Phaser.

## Accepted risks

- The Content Security Policy allows inline scripts and styles. One inline script sets the saved look before first paint, and bricks are placed with inline styles. No untrusted text reaches the page, so this is a second line of defense.
- A player can edit their own high score. It is shown only to them.
- An advisory on a package in `devDependencies` doesn't fail the audit. Those are build and test tools, apart from the Newsreader font package, whose font files and CSS do ship. It holds no script.

## Not a concern

Don't add protection for these without a new reason:

- Sign-in, sessions, CSRF, rate limits or server-side validation. There is no server code to protect.
- Hiding the résumé, the source maps or the code. All of it is public on purpose.
- Cheating, or encrypting localStorage.
- A hostile résumé file. The `.docx` is parsed at build time, and only someone who can already change the repository can replace it.

Reconsider this page if the game ever gains a server, accounts, uploads, an outside service or a shared leaderboard.
