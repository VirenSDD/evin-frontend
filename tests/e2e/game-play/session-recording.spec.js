const { test, expect } = require('../../support/test');
const { JUEGOS, prepararJuego, empezar, jugarHastaElFinal, jugarUnPoco, colocarPieza, avanzar } = require('../../support/juegos');

const SESION_CREADA = { status: 201, body: { id: 1 } };

test.describe('Session recording', () => {
  for (const { clave, nombre } of JUEGOS) {
    test(`Game finished (${nombre})`, async ({ page, api }) => {
      api.responder('POST', '/sesiones', SESION_CREADA);
      const { juego, user, token } = await prepararJuego(page, api, clave);
      await empezar(page, juego);

      await jugarHastaElFinal(page, clave);

      await expect(page.locator('#modalTitle')).toHaveText(juego.tituloFinal);
      const llamadas = api.recibidas('POST', '/sesiones');
      expect(llamadas).toHaveLength(1);
      expect(llamadas[0].cuerpo).toEqual({
        juego: nombre,
        alumno: user.nombre,
        alumno_id: user.alumno_id,
        ...juego.resultadoFacil,
      });
      expect(llamadas[0].cabeceras.authorization).toBe(`Bearer ${token}`);
    });

    test(`Game finished (${nombre}, user without a student record)`, async ({ page, api }) => {
      api.responder('POST', '/sesiones', SESION_CREADA);
      const { juego, user } = await prepararJuego(page, api, clave, { rol: 'padre' });
      await empezar(page, juego);

      await jugarHastaElFinal(page, clave);

      await expect(page.locator('#modalTitle')).toHaveText(juego.tituloFinal);
      const llamadas = api.recibidas('POST', '/sesiones');
      expect(llamadas).toHaveLength(1);
      expect(llamadas[0].cuerpo).toMatchObject({ juego: nombre, alumno: user.nombre, alumno_id: null });
    });

    test(`Result shown (${nombre})`, async ({ page, api }) => {
      let responder;
      const pendiente = new Promise((resolve) => (responder = resolve));
      api.responder('POST', '/sesiones', () => pendiente);
      const { juego } = await prepararJuego(page, api, clave);
      await empezar(page, juego);

      await jugarHastaElFinal(page, clave);

      // La petición ya ha salido y el resultado todavía no se ha mostrado.
      await expect.poll(() => api.recibidas('POST', '/sesiones').length).toBe(1);
      await expect(page.locator('#modal')).toBeHidden();

      responder(SESION_CREADA);

      await expect(page.locator('#modal')).toBeVisible();
      await expect(page.locator('#modalTitle')).toHaveText(juego.tituloFinal);
    });

    for (const [caso, preparar] of [
      ['no connection', (api) => api.fallar('POST', '/sesiones')],
      ['server error', (api) => api.responder('POST', '/sesiones', { status: 500, body: { error: 'Fallo interno' } })],
    ]) {
      test(`Recording fails (${nombre}, ${caso})`, async ({ page, api }) => {
        preparar(api);
        const { juego } = await prepararJuego(page, api, clave);
        await empezar(page, juego);

        await jugarHastaElFinal(page, clave);

        await expect(page.locator('#modal')).toBeVisible();
        await expect(page.locator('#modalTitle')).toHaveText(juego.tituloFinal);
        expect(api.recibidas('POST', '/sesiones')).toHaveLength(1);
      });
    }
  }

  test('Puzzle abandoned midway', async ({ page, api }) => {
    api.responder('POST', '/sesiones', SESION_CREADA);
    const { juego } = await prepararJuego(page, api, 'puzzle');
    await empezar(page, juego);
    await colocarPieza(page, 0);
    await colocarPieza(page, 1);
    await colocarPieza(page, 2, 3);
    await avanzar(page, 600);

    await page.locator(juego.volver).click();

    await expect(page.locator('#juegos')).toBeVisible();
    await expect.poll(() => api.recibidas('POST', '/sesiones').length).toBe(1);
    expect(api.recibidas('POST', '/sesiones')[0].cuerpo).toMatchObject({ juego: 'Puzzle', aciertos: 2, intentos: 3 });
  });

  test('Puzzle abandoned midway (before placing any piece)', async ({ page, api }) => {
    const { juego } = await prepararJuego(page, api, 'puzzle');
    await empezar(page, juego);

    await page.locator(juego.volver).click();

    await expect(page.locator('#juegos')).toBeVisible();
    expect(api.recibidas('POST', '/sesiones')).toHaveLength(0);
  });

  for (const { clave, nombre } of JUEGOS.filter((j) => j.clave !== 'puzzle')) {
    test(`Other games abandoned midway (${nombre})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, clave);
      await empezar(page, juego);
      await jugarUnPoco(page, clave);

      await page.locator(juego.volver).click();

      await expect(page.locator('#juegos')).toBeVisible();
      expect(api.recibidas('POST', '/sesiones')).toHaveLength(0);
    });
  }

  // Los dos escenarios siguientes describen el comportamiento tras el cambio
  // del grupo 7 de tasks.md (los juegos registran la sesión con el cliente
  // común). Hoy cada juego llama a la API por su cuenta: un 401 no cierra la
  // sesión y sin token se envía la cabecera Authorization vacía.
  test.fixme('Session expired during a game', () => {});
  test.fixme('No stored token', () => {});
});
