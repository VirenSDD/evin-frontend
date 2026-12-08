const { test, expect } = require('../../support/test');
const { openAnonymous, openWithSession, menu } = require('../../support/page');
const data = require('../../fixtures/data');

test.describe('Catalog listing', () => {
  test('Catalog loaded', async ({ page, api }) => {
    await openWithSession(page, api, 'alumno');
    await menu(page, 'juegos').click();

    const cards = page.locator('#app-juegos .card-juego');
    const games = data.catalog();
    await expect(cards).toHaveCount(games.length);
    for (const [i, game] of games.entries()) {
      const card = cards.nth(i);
      await expect(card.locator('.card-juego-titulo')).toHaveText(game.nombre);
      await expect(card.locator('.card-juego-tag')).toHaveText(game.tipo);
      await expect(card.locator('.card-juego-body p')).toHaveText(game.descripcion);
      await expect(card.getByRole('button', { name: `Jugar ${game.nombre}`, exact: true })).toBeVisible();
      await expect(card.getByRole('button', { name: 'Detalles' })).toBeVisible();
    }
  });

  test('Catalog requested without a session', async ({ page, api }) => {
    await openAnonymous(page, api);

    const calls = api.received('GET', '/juegos');
    expect(calls).toHaveLength(1);
    expect(calls[0].headers).not.toHaveProperty('authorization');
  });

  test('Catalog unavailable', async ({ page, api }) => {
    await openWithSession(page, api, 'alumno');
    api.respond('GET', '/juegos', { status: 500, body: { error: 'Fallo interno' } });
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
