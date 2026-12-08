const { test, expect } = require('../../support/test');
const { openWithSession, menu } = require('../../support/page');
const data = require('../../fixtures/data');

test.describe('Game details', () => {
  for (const closing of ['button', 'Escape key']) {
    test(`Details (closed with the ${closing})`, async ({ page, api }) => {
      const game = data.catalog()[2];
      await openWithSession(page, api, 'alumno');
      await menu(page, 'juegos').click();

      await page.locator('#app-juegos .card-juego', { hasText: game.nombre }).getByRole('button', { name: 'Detalles' }).click();

      await expect(page.locator('#modal')).toBeVisible();
      await expect(page.locator('#modalTitle')).toHaveText(game.nombre);
      await expect(page.locator('#modalDesc')).toHaveText(game.descripcion);

      if (closing === 'button') await page.locator('#closeModal').click();
      else await page.keyboard.press('Escape');

      await expect(page.locator('#modal')).toBeHidden();
    });
  }
});
