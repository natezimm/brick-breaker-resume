# Design

The principles behind the look and the controls. The rules that code must keep are in [AGENTS.md](../AGENTS.md#behavior-to-preserve), and [product.md](product.md) says who the game is for.

## Principles

1. **Two complete looks, not one design in two colors.** Glass is a justified wall of glowing bricks on a dark backdrop. Paper is the résumé typeset as a printed page. Each has its own layout, type, panels and effects, so a new element is designed for both.
2. **Each look keeps to its material.** Glass glows, with the ball and paddle lit by the last color they broke. Paper uses ink: broken words leave a faint impression, the ball leaves a smear, and there is no glow or confetti. A power-up is a lit capsule in Glass and an inked label on Paper. A piercing ball burns brighter or drags more ink.
3. **The words are the picture.** Bricks are DOM text, so they stay sharp at any size. Nothing covers them during play except a message the player needs.
4. **The page around the game stays quiet.** The HUD is one strip below the paddle with lives, controls and score. Messages are short cards with one main action, which takes focus when the game or a level ends.
5. **Motion has a purpose.** The seam between the looks leans toward the side being chosen, then sweeps across. That sweep must stay smooth, so the engine starts after it. Reduced motion skips it.
6. **Controls suit the hand.** Touch screens get larger controls and more room under the paddle for a thumb, and the HUD clears the iPhone home bar. Everything works from the keyboard.

## Where it lives

| What                                           | Where                                                        |
| ---------------------------------------------- | ------------------------------------------------------------ |
| Tokens for each look, start screen geometry    | `styles/base.css`                                            |
| Backgrounds, panels and bricks of each look    | `styles/themes.css`                                          |
| HUD, dialogs and settings                      | `styles/components.css`                                      |
| Countdown and message cards                    | `styles/messages.css`                                        |
| The plain résumé page, on screen and in print  | `styles/resume.css`                                          |
| Ball, paddle and accent defaults, brick colors | `src/constants.js`                                           |
| Paper's typefaces, measured and drawn the same | `TYPESET_FAMILIES` in `src/typeset.js` and `styles/base.css` |

Use an existing token before adding a value. An element that shows one look whatever the page theme is, such as a start screen pane, takes `data-look`.
