const { test, expect } = require('../../support/test');
const { openWithSession, openGame } = require('../../support/page');
const { GAMES } = require('../../support/games');
const data = require('../../fixtures/data');

test.describe('Opening a game', () => {
  for (const game of GAMES) {
    test(`Known game (${game.name})`, async ({ page, api }) => {
      await openWithSession(page, api, 'alumno');

      await openGame(page, game.name);

      const section = page.locator(`#${game.section}`);
      await expect(section).toBeVisible();
      await expect(page.locator('#juegos')).toBeHidden();
      await expect(section).not.toHaveClass(/juego-jugando/);
      await expect(page.locator(game.level)).toBeVisible();
      await expect(page.locator(game.start)).toBeVisible();
      await expect(page.locator(game.board)).toBeHidden();
    });
  }

  test('Game without a section', async ({ page, api }) => {
    const newGame = data.game({ nombre: 'Laberinto' });
    await openWithSession(page, api, 'alumno');
    api.respond('GET', '/juegos', { body: [...data.catalog(), newGame] });
    await page.reload();

    await openGame(page, newGame.nombre);

    await expect(page.locator('#modal')).toBeVisible();
    await expect(page.locator('#modalTitle')).toHaveText(newGame.nombre);
    await expect(page.locator('#modalDesc')).toHaveText('Este juego todavía está en desarrollo.');
    await expect(page.locator('#juegos')).toBeVisible();
  });
});
