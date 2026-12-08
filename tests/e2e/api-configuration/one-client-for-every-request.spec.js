const { test, expect } = require('../../support/test');
const { openAnonymous } = require('../../support/page');
const { prepareGame, forgetSession, startGame, playToTheEnd } = require('../../support/games');

const SESSION_CREATED = { status: 201, body: { id: 1 } };

test.describe('One client for every request', () => {
  test('Token attached', async ({ page, api }) => {
    api.respond('POST', '/sesiones', SESSION_CREATED);
    const { game, token } = await prepareGame(page, api, 'pairs', { role: 'tecnico' });
    await startGame(page, game);
    await playToTheEnd(page, 'pairs');
    await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);

    // Calls made by the page on load (catalog, students, dashboard, accounts) and by the game.
    const paths = api.calls.map((call) => `${call.method} ${call.path}`);
    expect(paths).toEqual(expect.arrayContaining(['GET /juegos', 'GET /alumnos', 'GET /dashboard', 'GET /users', 'POST /sesiones']));
    for (const call of api.calls) {
      expect(call.headers.authorization, `${call.method} ${call.path}`).toBe(`Bearer ${token}`);
      expect(call.headers['content-type'], `${call.method} ${call.path}`).toBe('application/json');
    }
  });

  test('No token', async ({ page, api }) => {
    api.respond('POST', '/sesiones', { status: 401, body: { error: 'Token no proporcionado' } });
    // The catalog request of a visitor, and the recording of a game that ends after the session was removed.
    await openAnonymous(page, api);
    for (const call of api.received('GET', '/juegos')) expect(call.headers).not.toHaveProperty('authorization');

    const { game } = await prepareGame(page, api, 'pairs');
    await startGame(page, game);
    await forgetSession(page);
    await playToTheEnd(page, 'pairs');
    await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);

    const recordings = api.received('POST', '/sesiones');
    expect(recordings).toHaveLength(1);
    expect(recordings[0].headers).not.toHaveProperty('authorization');
  });
});
