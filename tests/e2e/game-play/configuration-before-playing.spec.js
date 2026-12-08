const { test, expect } = require('../../support/test');
const { GAMES, prepareGame, startGame } = require('../../support/games');

test.describe('Configuration before playing', () => {
  for (const { key, name } of GAMES) {
    test(`Game section opened (${name})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, key, { level: null });

      await expect(page.locator(`#${game.section}`)).toBeVisible();
      await expect(page.locator(game.level)).toBeVisible();
      await expect(page.locator(game.start)).toBeVisible();
    });

    test(`Game started (${name})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, key);

      await startGame(page, game);

      await expect(page.locator(game.level)).toBeHidden();
      await expect(page.locator(game.board)).toBeVisible();
      await expect(page.locator(game.cells).first()).toBeVisible();
      for (const [counter, value] of Object.entries(game.counters)) {
        await expect(page.locator(counter)).toHaveText(value);
      }
    });
  }
});
