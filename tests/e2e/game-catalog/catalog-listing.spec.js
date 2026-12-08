const { test, expect } = require('../../support/test');
const { abrirAnonimo, abrirConSesion, menu } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

test.describe('Catalog listing', () => {
  test('Catalog loaded', async ({ page, api }) => {
    await abrirConSesion(page, api, 'alumno');
    await menu(page, 'juegos').click();

    const tarjetas = page.locator('#app-juegos .card-juego');
    const juegos = datos.catalogo();
    await expect(tarjetas).toHaveCount(juegos.length);
    for (const [i, juego] of juegos.entries()) {
      const tarjeta = tarjetas.nth(i);
      await expect(tarjeta.locator('.card-juego-titulo')).toHaveText(juego.nombre);
      await expect(tarjeta.locator('.card-juego-tag')).toHaveText(juego.tipo);
      await expect(tarjeta.locator('.card-juego-body p')).toHaveText(juego.descripcion);
      await expect(tarjeta.getByRole('button', { name: `Jugar ${juego.nombre}`, exact: true })).toBeVisible();
      await expect(tarjeta.getByRole('button', { name: 'Detalles' })).toBeVisible();
    }
  });

  test('Catalog requested without a session', async ({ page, api }) => {
    await abrirAnonimo(page, api);

    const llamadas = api.recibidas('GET', '/juegos');
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].cabeceras).not.toHaveProperty('authorization');
  });

  test('Catalog unavailable', async ({ page, api }) => {
    await abrirConSesion(page, api, 'alumno');
    api.responder('GET', '/juegos', { status: 500, body: { error: 'Fallo interno' } });
    await page.reload();
    await expect(page.locator('#inicio')).toBeVisible();

    await menu(page, 'juegos').click();
    await expect(page.locator('#juegos')).toBeVisible();
    await expect(page.locator('#app-juegos .skeleton-card-juego')).toHaveCount(0);
    await expect(page.locator('#app-juegos .card-juego')).toHaveCount(0);

    await menu(page, 'faqs').click();
    await expect(page.locator('#faqs')).toBeVisible();
  });
});
