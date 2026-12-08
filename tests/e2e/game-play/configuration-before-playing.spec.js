const { test, expect } = require('../../support/test');
const { JUEGOS, prepararJuego, empezar } = require('../../support/juegos');

test.describe('Configuration before playing', () => {
  for (const { clave, nombre } of JUEGOS) {
    test(`Game section opened (${nombre})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, clave, { nivel: null });

      await expect(page.locator(`#${juego.seccion}`)).toBeVisible();
      await expect(page.locator(juego.nivel)).toBeVisible();
      await expect(page.locator(juego.empezar)).toBeVisible();
    });

    test(`Game started (${nombre})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, clave);

      await empezar(page, juego);

      await expect(page.locator(juego.nivel)).toBeHidden();
      await expect(page.locator(juego.tablero)).toBeVisible();
      await expect(page.locator(juego.celdas).first()).toBeVisible();
      for (const [contador, valor] of Object.entries(juego.contadores)) {
        await expect(page.locator(contador)).toHaveText(valor);
      }
    });
  }
});
