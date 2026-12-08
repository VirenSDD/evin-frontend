const { test, expect } = require('../../support/test');
const { abrirConSesion, menu } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

test.describe('Game details', () => {
  for (const cierre of ['button', 'Escape key']) {
    test(`Details (closed with the ${cierre})`, async ({ page, api }) => {
      const juego = datos.catalogo()[2];
      await abrirConSesion(page, api, 'alumno');
      await menu(page, 'juegos').click();

      await page.locator('#app-juegos .card-juego', { hasText: juego.nombre }).getByRole('button', { name: 'Detalles' }).click();

      await expect(page.locator('#modal')).toBeVisible();
      await expect(page.locator('#modalTitle')).toHaveText(juego.nombre);
      await expect(page.locator('#modalDesc')).toHaveText(juego.descripcion);

      if (cierre === 'button') await page.locator('#closeModal').click();
      else await page.keyboard.press('Escape');

      await expect(page.locator('#modal')).toBeHidden();
    });
  }
});
