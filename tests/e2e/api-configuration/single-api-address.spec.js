const { test, expect } = require('../../support/test');
const { prepareGame, startGame, playToTheEnd } = require('../../support/games');

const SESSION_CREATED = { status: 201, body: { id: 1 } };

/** Loads the page as a teacher and plays a game to its end, so that both the page and a game call the API. */
async function useThePage(page, api) {
  api.respond('POST', '/sesiones', SESSION_CREATED);
  const { game } = await prepareGame(page, api, 'pairs', { role: 'profesor' });
  await startGame(page, game);
  await playToTheEnd(page, 'pairs');
  await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
}

const origins = (api) => [...new Set(api.calls.map((call) => call.origin))];

test.describe('Single API address', () => {
  test('Default address', async ({ page, api, baseURL }) => {
    await useThePage(page, api);

    expect(api.received('GET', '/juegos')).toHaveLength(1);
    expect(api.received('POST', '/sesiones')).toHaveLength(1);
    expect(origins(api)).toEqual([new URL(baseURL).origin]);
  });

  test('Configured address', async ({ page, api }) => {
    await page.route('**/js/config.js', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: "window.EVIN_CONFIG = { apiBaseUrl: 'https://api.example.test/api/v1' };",
      }),
    );

    await useThePage(page, api);

    expect(api.received('GET', '/juegos')).toHaveLength(1);
    expect(api.received('POST', '/sesiones')).toHaveLength(1);
    expect(origins(api)).toEqual(['https://api.example.test']);
  });

  test('Configuration missing', async ({ page, api, baseURL }) => {
    await page.route('**/js/config.js', (route) => route.fulfill({ status: 404, body: 'Not found' }));

    await useThePage(page, api);

    expect(api.received('POST', '/sesiones')).toHaveLength(1);
    expect(origins(api)).toEqual([new URL(baseURL).origin]);
  });
});
