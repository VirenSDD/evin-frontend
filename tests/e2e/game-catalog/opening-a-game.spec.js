const { test, expect } = require('../../support/test');
const { abrirConSesion, abrirJuego } = require('../../support/pagina');
const { JUEGOS } = require('../../support/juegos');
const datos = require('../../fixtures/datos');

test.describe('Opening a game', () => {
  for (const juego of JUEGOS) {
    test(`Known game (${juego.nombre})`, async ({ page, api }) => {
      await abrirConSesion(page, api, 'alumno');

      await abrirJuego(page, juego.nombre);

      const seccion = page.locator(`#${juego.seccion}`);
      await expect(seccion).toBeVisible();
      await expect(page.locator('#juegos')).toBeHidden();
      await expect(seccion).not.toHaveClass(/juego-jugando/);
      await expect(page.locator(juego.nivel)).toBeVisible();
      await expect(page.locator(juego.empezar)).toBeVisible();
      await expect(page.locator(juego.tablero)).toBeHidden();
    });
  }

  test('Game without a section', async ({ page, api }) => {
    const nuevo = datos.juego({ nombre: 'Laberinto' });
    await abrirConSesion(page, api, 'alumno');
    api.responder('GET', '/juegos', { body: [...datos.catalogo(), nuevo] });
    await page.reload();

    await abrirJuego(page, nuevo.nombre);

    await expect(page.locator('#modal')).toBeVisible();
    await expect(page.locator('#modalTitle')).toHaveText(nuevo.nombre);
    await expect(page.locator('#modalDesc')).toHaveText('Este juego todavía está en desarrollo.');
    await expect(page.locator('#juegos')).toBeVisible();
  });
});
