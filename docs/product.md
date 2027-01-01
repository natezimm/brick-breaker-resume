# Product

Brick Breaker Resume is Nathan Zimmerman's résumé as a game: every word is a brick. This page says who it is for and which principles settle an argument. [design.md](design.md) covers how it looks and [architecture.md](architecture.md) how it works.

## Who it is for

- **Someone reading Nathan's portfolio**, such as a recruiter or an engineer, who arrives from [nathanzimmerman.com](https://nathanzimmerman.com) on a laptop or a phone and may stay for a minute.
- **A developer** who wants to read the code or put their own résumé in it.

## Principles

1. **It is a résumé first.** The words are real, in order and legible in both looks. When a screen is too small, the résumé is split into levels rather than cut. Paper's type may shrink a little first, but only to a set minimum that stays readable.
2. **Nobody has to play.** Read résumé, a plain page that prints or saves as a PDF, and the Word download are on the start screen and on the card that ends a game.
3. **Playing takes one click.** Choosing a look starts the game. The start screen stays light, and the game engine loads only after that choice.
4. **The Word document is the source.** Changing the résumé means replacing the `.docx`. Nobody edits the generated JSON.
5. **Every way of playing counts.** Mouse, touch and keyboard can all play the whole game, on a desktop or a phone held either way.
6. **A level keeps moving.** The ball speeds up through a rally, power-ups break the routine, and the last few words clear themselves when the ball keeps missing them.
7. **The player never loses progress to the interface.** Switching looks, turning the phone, opening a dialog or leaving the tab keeps the score, the lives and the broken words. After a dialog, the game counts back in.

## What it will not do

- No accounts, server, analytics or online leaderboard. The theme, the best score and the settings stay in the player's browser.
- No uploading a résumé on the site. Using another one means running the project with that file, as the [README](../README.md#using-your-own-résumé) explains.
- No third-party requests, including fonts and icons.
