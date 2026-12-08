const { test, expect } = require('../../support/test');
const { storedSession } = require('../../support/page');
const { GAMES, prepareGame, forgetSession, startGame, playToTheEnd, playABit, placePiece, advance } = require('../../support/games');

const SESSION_CREATED = { status: 201, body: { id: 1 } };

test.describe('Session recording', () => {
  for (const { key, name } of GAMES) {
    test(`Game finished (${name})`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', SESSION_CREATED);
      const { game, user, token } = await prepareGame(page, api, key);
      await startGame(page, game);

      await playToTheEnd(page, key);

      await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
      const calls = api.received('POST', '/sesiones');
      expect(calls).toHaveLength(1);
      expect(calls[0].body).toEqual({
        juego: name,
        alumno: user.nombre,
        alumno_id: user.alumno_id,
        ...game.easyResult,
      });
      expect(calls[0].headers.authorization).toBe(`Bearer ${token}`);
    });

    test(`Game finished (${name}, user without a student record)`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', SESSION_CREATED);
      const { game, user } = await prepareGame(page, api, key, { role: 'padre' });
      await startGame(page, game);

      await playToTheEnd(page, key);

      await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
      const calls = api.received('POST', '/sesiones');
      expect(calls).toHaveLength(1);
      expect(calls[0].body).toMatchObject({ juego: name, alumno: user.nombre, alumno_id: null });
    });

    test(`Result shown (${name})`, async ({ page, api }) => {
      let release;
      const pending = new Promise((resolve) => (release = resolve));
      api.respond('POST', '/sesiones', () => pending);
      const { game } = await prepareGame(page, api, key);
      await startGame(page, game);

      await playToTheEnd(page, key);

      // The request has already gone out and the result is not shown yet.
      await expect.poll(() => api.received('POST', '/sesiones').length).toBe(1);
      await expect(page.locator('#modal')).toBeHidden();

      release(SESSION_CREATED);

      await expect(page.locator('#modal')).toBeVisible();
      await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
    });

    for (const [variant, setup] of [
      ['no connection', (api) => api.fail('POST', '/sesiones')],
      ['server error', (api) => api.respond('POST', '/sesiones', { status: 500, body: { error: 'Fallo interno' } })],
    ]) {
      test(`Recording fails (${name}, ${variant})`, async ({ page, api }) => {
        setup(api);
        const { game } = await prepareGame(page, api, key);
        await startGame(page, game);

        await playToTheEnd(page, key);

        await expect(page.locator('#modal')).toBeVisible();
        await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
        expect(api.received('POST', '/sesiones')).toHaveLength(1);
      });
    }
  }

  test('Puzzle abandoned midway', async ({ page, api }) => {
    api.respond('POST', '/sesiones', SESSION_CREATED);
    const { game } = await prepareGame(page, api, 'puzzle');
    await startGame(page, game);
    await placePiece(page, 0);
    await placePiece(page, 1);
    await placePiece(page, 2, 3);
    await advance(page, 600);

    await page.locator(game.back).click();

    await expect(page.locator('#juegos')).toBeVisible();
    await expect.poll(() => api.received('POST', '/sesiones').length).toBe(1);
    expect(api.received('POST', '/sesiones')[0].body).toMatchObject({ juego: 'Puzzle', aciertos: 2, intentos: 3 });
  });

  test('Puzzle abandoned midway (before placing any piece)', async ({ page, api }) => {
    const { game } = await prepareGame(page, api, 'puzzle');
    await startGame(page, game);

    await page.locator(game.back).click();

    await expect(page.locator('#juegos')).toBeVisible();
    expect(api.received('POST', '/sesiones')).toHaveLength(0);
  });

  for (const { key, name } of GAMES.filter((j) => j.key !== 'puzzle')) {
    test(`Other games abandoned midway (${name})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, key);
      await startGame(page, game);
      await playABit(page, key);

      await page.locator(game.back).click();

      await expect(page.locator('#juegos')).toBeVisible();
      expect(api.received('POST', '/sesiones')).toHaveLength(0);
    });
  }

  for (const { key, name } of GAMES) {
    test(`Session expired during a game (${name})`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', { status: 401, body: { error: 'Token inválido' } });
      const { game } = await prepareGame(page, api, key);
      await startGame(page, game);

      await playToTheEnd(page, key);

      // Same outcome as "Token rejected" in session-and-access, and the game
      // does not put its result on top of the notice.
      await expect(page.locator('#modal')).toBeVisible();
      await expect(page.locator('#modalTitle')).toHaveText('Sesión expirada');
      expect(await storedSession(page)).toEqual({ token: null, user: null });
      await expect(page.locator('#usuario')).toBeVisible();
      await expect(page.locator('#nav-login-btn')).toBeVisible();
      await expect(page.locator('#nav-perfil-btn')).toBeHidden();
      await expect(page.locator(`#${game.section}`)).not.toHaveClass(/juego-jugando/);
      expect(api.received('POST', '/sesiones')).toHaveLength(1);
    });

    test(`No stored token (${name})`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', { status: 401, body: { error: 'Token no proporcionado' } });
      const { game } = await prepareGame(page, api, key);
      await startGame(page, game);
      await forgetSession(page);

      await playToTheEnd(page, key);

      await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
      const calls = api.received('POST', '/sesiones');
      expect(calls).toHaveLength(1);
      expect(calls[0].headers).not.toHaveProperty('authorization');
      expect(calls[0].body).toMatchObject({ juego: name, alumno_id: null });
    });
  }
});
