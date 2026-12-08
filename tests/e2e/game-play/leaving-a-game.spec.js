const { test, expect } = require('../../support/test');
const { GAMES, prepareGame, startGame } = require('../../support/games');

test.describe('Leaving a game', () => {
  for (const { key, name } of GAMES) {
    test(`Back to the catalog (${name})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, key);
      await startGame(page, game);

      await page.locator(game.back).click();

      await expect(page.locator('#juegos')).toBeVisible();
      await expect(page.locator(`#${game.section}`)).toBeHidden();
      await expect(page.locator(`#${game.section}`)).not.toHaveClass(/juego-jugando/);
    });

    test(`Leaving fullscreen (${name})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, key);
      await startGame(page, game);

      // This is how the browser tells the page that fullscreen has been left.
      await page.evaluate(() => document.dispatchEvent(new Event('fullscreenchange')));

      await expect(page.locator(`#${game.section}`)).not.toHaveClass(/juego-jugando/);
      await expect(page.locator(`#${game.section}`)).toBeVisible();
      await expect(page.locator(game.level)).toBeVisible();
    });
  }
});
