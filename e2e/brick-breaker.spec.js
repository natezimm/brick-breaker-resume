import { expect, test } from '@playwright/test';

const startGame = async (page, look = 'Glass') => {
  await page.getByRole('button', { name: `Play on ${look}` }).click();
  await expect(page.locator('#startOverlay')).toHaveClass(/hidden/);
  // The engine is loaded on demand once the chosen look has swept across, so
  // the canvas can take a few seconds when several browsers start at once.
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
};

test.describe('brick breaker resume', () => {
  test('loads the start screen with both looks side by side', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Resume Brick Breaker/);
    await expect(
      page.getByRole('heading', { name: 'Resume Brick Breaker' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Play on Paper' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Play on Glass' })
    ).toBeVisible();

    // The same résumé, laid out once per look.
    const paper = page.locator('#brickContainerLight');
    const glass = page.locator('#brickContainerDark');
    await expect(paper).toHaveAttribute('data-layout', 'typeset');
    await expect(glass).toHaveAttribute('data-layout', 'wall');
    await expect(paper.locator('.brick--name').first()).toHaveText('Nathan');
    await expect(glass.locator('.overlay-brick').first()).toHaveText('Nathan');

    await expect(
      page.getByRole('button', { name: 'Show high score' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Open settings' })
    ).toBeVisible();
  });

  test('each side of the start screen starts the game in its look', async ({
    page,
  }) => {
    await page.goto('/');
    await startGame(page, 'Paper');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('#gameBrickContainer')).toHaveAttribute(
      'data-layout',
      'typeset'
    );

    await page.goto('/');
    await startGame(page, 'Glass');

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#gameBrickContainer')).toHaveAttribute(
      'data-layout',
      'wall'
    );
  });

  test('shows lives, score, and best score in the HUD', async ({ page }) => {
    await page.goto('/');
    await startGame(page);

    await expect(page.locator('#hudLives .hud-pip')).toHaveCount(5);
    await expect(page.locator('#hudLives')).toHaveAttribute(
      'aria-label',
      '5 lives left'
    );
    await expect(page.locator('#hudScoreValue')).toHaveText('0');
  });

  test('switches between light and dark from the settings menu', async ({
    page,
  }) => {
    await page.goto('/');
    await startGame(page);

    await page.getByRole('button', { name: 'Open settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Dark/ })).toBeChecked();

    // The radio sits under its card. Click the card as a player would.
    await page.locator('.theme-option', { hasText: 'Light' }).click();
    await expect(page.getByRole('radio', { name: /Light/ })).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('#gameBrickContainer')).toHaveAttribute(
      'data-layout',
      'typeset'
    );

    await page.locator('.theme-option', { hasText: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#gameBrickContainer')).toHaveAttribute(
      'data-layout',
      'wall'
    );
  });

  test('opens game utility modals', async ({ page }) => {
    await page.goto('/');

    await startGame(page);

    await page.getByRole('button', { name: 'Open settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByText('Sound Effects')).toBeVisible();
    await page.getByRole('button', { name: 'Close settings' }).click();
    await expect(
      page.getByRole('heading', { name: 'Settings' })
    ).not.toBeVisible();

    await page.getByRole('button', { name: 'Show high score' }).click();
    await expect(
      page.getByRole('heading', { name: 'High Score' })
    ).toBeVisible();
    await expect(page.locator('#highScoreValue')).toContainText('0');
  });

  test('starts the Phaser canvas and exposes game controls', async ({
    page,
  }) => {
    await page.goto('/');

    await startGame(page);
    await expect(
      page.getByRole('button', { name: /Pause game|Resume game/ })
    ).toBeVisible();
  });

  test('runs collisions and pauses and resumes from the keyboard', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await startGame(page);

    await expect
      .poll(
        async () => Number(await page.locator('#hudScoreValue').textContent()),
        {
          timeout: 20_000,
        }
      )
      .toBeGreaterThan(0);
    await page.keyboard.press('p');
    await expect(
      page.getByRole('button', { name: 'Resume game' })
    ).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('p');
    await expect(
      page.getByRole('button', { name: 'Pause game' })
    ).toHaveAttribute('aria-pressed', 'false');
    expect(errors).toEqual([]);
  });

  test('two quick P presses within one frame pause and resume once each', async ({
    page,
  }) => {
    await page.goto('/');
    await startGame(page);
    await expect(
      page.getByRole('button', { name: 'Pause game' })
    ).toHaveAttribute('aria-pressed', 'false');

    // Both presses land before Phaser's next frame, as on a slow machine.
    await page.evaluate(() => {
      const send = (type) => {
        const event = new KeyboardEvent(type, { key: 'p', code: 'KeyP' });
        Object.defineProperty(event, 'keyCode', { get: () => 80 });
        window.dispatchEvent(event);
      };
      send('keydown');
      send('keyup');
      send('keydown');
      send('keyup');
    });

    await expect(
      page.getByRole('button', { name: 'Pause game' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  test('settings closes with Escape and the game counts back in', async ({
    page,
  }) => {
    await page.goto('/');
    await startGame(page);

    const settingsButton = page.getByRole('button', { name: 'Open settings' });
    await settingsButton.click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('#closeModal')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(settingsButton).toBeFocused();
    await expect(page.locator('.gm-countdown')).toBeVisible();
  });

  test('the settings sliders take the arrow keys, and P waits for the dialog to close', async ({
    page,
  }) => {
    await page.goto('/');
    await startGame(page);

    await page.getByRole('button', { name: 'Open settings' }).click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();

    const speed = page.getByLabel('Ball Speed');
    await speed.focus();
    await page.keyboard.press('ArrowRight');
    await expect(speed).toHaveValue('1.1');

    // P inside the dialog doesn't start play behind it.
    await page.keyboard.press('p');
    await expect(page.locator('#pauseButton')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('.gm-countdown')).toBeVisible();
  });

  test('the HUD draws its icons without any outside stylesheet', async ({
    page,
  }) => {
    const external = [];
    page.on('request', (request) => {
      if (!request.url().startsWith('http://127.0.0.1')) {
        external.push(request.url());
      }
    });
    await page.goto('/');
    await startGame(page);

    const icon = page.locator('#settingsButton svg');
    await expect(icon).toBeVisible();
    expect((await icon.boundingBox()).width).toBeGreaterThan(10);
    expect(external).toEqual([]);
  });

  test('rotating the screen keeps every brick on it', async ({ page }) => {
    const rightmostBrick = () =>
      page.evaluate(() =>
        Math.max(
          ...[
            ...document.querySelectorAll('#gameBrickContainer .overlay-brick'),
          ].map((brick) => brick.getBoundingClientRect().right)
        )
      );

    await page.goto('/');
    await startGame(page);
    await expect(
      page.locator('#gameBrickContainer .overlay-brick').first()
    ).toBeVisible();

    const { width, height } = page.viewportSize();
    // Turn the screen, then turn it back.
    for (const size of [
      { width: height, height: width },
      { width, height },
    ]) {
      await page.setViewportSize(size);
      await expect
        .poll(rightmostBrick, { timeout: 5_000 })
        .toBeLessThanOrEqual(size.width);
      await expect
        .poll(rightmostBrick, { timeout: 5_000 })
        .toBeGreaterThan(size.width * 0.8);
    }
  });

  test('a phone plays the résumé in levels that each fit on screen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await startGame(page);

    const level = page.locator('#hudLevel');
    await expect(level).toBeVisible();
    await expect(level).toHaveAttribute('aria-label', /^Level 1 of \d+$/);

    for (const look of ['Glass', 'Paper']) {
      if (look === 'Paper') {
        await page.getByRole('button', { name: 'Open settings' }).click();
        await page.locator('.theme-option', { hasText: 'Light' }).click();
        await page.keyboard.press('Escape');
        await expect(page.locator('html')).toHaveAttribute(
          'data-theme',
          'light'
        );
      }
      await expect
        .poll(() =>
          page.evaluate(() => {
            const bricks = document.querySelectorAll(
              '#gameBrickContainer .overlay-brick'
            );
            const bottom = Math.max(
              ...[...bricks].map((b) => b.getBoundingClientRect().bottom)
            );
            return bricks.length > 0 && bottom <= window.innerHeight * 0.75;
          })
        )
        .toBe(true);
    }
  });

  test('a five-digit score fits in the HUD on small phones', async ({
    page,
  }) => {
    for (const look of ['Paper', 'Glass']) {
      await page.setViewportSize({ width: 390, height: 780 });
      await page.goto('/');
      await startGame(page, look);
      await expect(page.locator('#hudLevel')).toBeVisible();

      for (const width of [320, 360, 393]) {
        await page.setViewportSize({ width, height: 780 });
        const box = await page.evaluate(() => {
          document.getElementById('hudScoreValue').textContent = '88,888';
          const rect = (id) =>
            document.getElementById(id).getBoundingClientRect();
          return {
            lives: rect('hudLives'),
            controls: rect('controls'),
            score: rect('hudScore'),
            value: rect('hudScoreValue'),
          };
        });
        expect(box.lives.left).toBeGreaterThanOrEqual(0);
        expect(box.lives.right).toBeLessThanOrEqual(box.controls.left);
        expect(box.controls.right).toBeLessThanOrEqual(box.score.left);
        expect(box.value.right).toBeLessThanOrEqual(width);
        expect(box.score.right).toBeLessThanOrEqual(width);
      }
    }
  });

  test('the résumé can be read as a page without playing', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Read résumé' }).click();

    await expect(page).toHaveURL(/resume\.html$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Nathan Zimmerman' })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'WORK HISTORY' })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'GitHub', exact: true })
    ).toHaveAttribute('href', /github\.com\/natezimm$/);
    await expect(
      page.getByRole('button', { name: 'Print or save as PDF' })
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
  });

  test('settings are still there on the next visit', async ({ page }) => {
    await page.goto('/');
    await startGame(page);
    await page.getByRole('button', { name: 'Open settings' }).click();
    const speed = page.getByLabel('Ball Speed');
    await speed.focus();
    await page.keyboard.press('ArrowRight');
    await expect(speed).toHaveValue('1.1');

    await page.reload();
    await startGame(page);
    await page.getByRole('button', { name: 'Open settings' }).click();
    await expect(speed).toHaveValue('1.1');
    await expect(page.locator('#ballSpeedValue')).toHaveText('1.1');
  });

  test('a lost game offers Play again, which starts a fresh game', async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await startGame(page);
    await page.locator('.gm-countdown').waitFor({ state: 'detached' });

    // Park the paddle in a corner so every ball is missed.
    await page.mouse.move(1, 400);
    const playAgain = page.getByRole('button', { name: 'Play again' });
    await expect(playAgain).toBeVisible({ timeout: 150_000 });
    await expect(playAgain).toBeFocused();
    await expect(
      page.getByRole('link', { name: 'Download résumé' }).last()
    ).toHaveAttribute('href', /Resume\.docx$/);

    await playAgain.click();
    await expect(playAgain).not.toBeVisible();
    await expect(page.locator('#hudLives .hud-pip:not(.is-lost)')).toHaveCount(
      5
    );
    await expect(page.locator('#hudScoreValue')).toHaveText('0');
  });
});
