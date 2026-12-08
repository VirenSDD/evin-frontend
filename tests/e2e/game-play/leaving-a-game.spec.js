const { test, expect } = require('../../support/test');
const { JUEGOS, prepararJuego, empezar } = require('../../support/juegos');

test.describe('Leaving a game', () => {
  for (const { clave, nombre } of JUEGOS) {
    test(`Back to the catalog (${nombre})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, clave);
      await empezar(page, juego);

      await page.locator(juego.volver).click();

      await expect(page.locator('#juegos')).toBeVisible();
      await expect(page.locator(`#${juego.seccion}`)).toBeHidden();
      await expect(page.locator(`#${juego.seccion}`)).not.toHaveClass(/juego-jugando/);
    });

    test(`Leaving fullscreen (${nombre})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, clave);
      await empezar(page, juego);

      // El navegador avisa así a la página cuando se sale de pantalla completa.
      await page.evaluate(() => document.dispatchEvent(new Event('fullscreenchange')));

      await expect(page.locator(`#${juego.seccion}`)).not.toHaveClass(/juego-jugando/);
      await expect(page.locator(`#${juego.seccion}`)).toBeVisible();
      await expect(page.locator(juego.nivel)).toBeVisible();
    });
  }
});
