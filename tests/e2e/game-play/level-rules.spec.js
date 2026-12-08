const { test, expect } = require('../../support/test');
const {
  prepararJuego,
  empezar,
  avanzar,
  parejas,
  casillasObjetivo,
  tableroDeRonda,
  acertarRonda,
  fallarCelda,
  pasarDeRonda,
  diferencias,
  fallarDiferencia,
  resolverDiferencias,
  resolverPuzzle,
  cerrarDialogo,
} = require('../../support/juegos');

const SESION_CREADA = { status: 201, body: { id: 1 } };

const columnasDe = (page, rejilla) => page.locator(rejilla).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

test.describe('Level rules', () => {
  for (const [nivel, cartas] of [
    ['facil', 8],
    ['medio', 12],
    ['dificil', 16],
  ]) {
    test(`Encuentra las parejas (${nivel})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, 'parejas', { nivel });
      await empezar(page, juego);

      await expect(page.locator(juego.celdas)).toHaveCount(cartas);
      const grupos = await parejas(page);
      expect(grupos).toHaveLength(cartas / 2);
      for (const grupo of grupos) expect(grupo).toHaveLength(2);
    });
  }

  for (const [nivel, lado, objetivos] of [
    ['facil', 3, 3],
    ['medio', 4, 5],
    ['dificil', 5, 7],
  ]) {
    test(`Recuerda las casillas (${nivel})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, 'casillas', { nivel });

      await expect(page.locator('#grid-filas')).toHaveValue(String(lado));
      await expect(page.locator('#grid-cols')).toHaveValue(String(lado));

      await empezar(page, juego);

      await expect(page.locator(juego.celdas)).toHaveCount(lado * lado);
      expect(await columnasDe(page, '#grid-tablero')).toBe(lado);
      expect(await casillasObjetivo(page)).toHaveLength(objetivos);
      await avanzar(page, 1499);
      expect(await casillasObjetivo(page)).toHaveLength(objetivos);
      await expect(page.locator('#grid-comprobar')).toBeDisabled();
      await avanzar(page, 1);
      expect(await casillasObjetivo(page)).toHaveLength(0);
      await expect(page.locator('#grid-comprobar')).toBeEnabled();
    });
  }

  test('Recuerda las casillas with a custom board', async ({ page, api }) => {
    const { juego } = await prepararJuego(page, api, 'casillas', { nivel: 'medio' });
    for (const selector of ['#grid-filas', '#grid-cols']) {
      await expect(page.locator(`${selector} option`)).toHaveText(['3', '4', '5', '6', '7', '8']);
    }

    await page.locator('#grid-filas').selectOption('5');
    await page.locator('#grid-cols').selectOption('7');
    await empezar(page, juego);

    await expect(page.locator(juego.celdas)).toHaveCount(35);
    expect(await columnasDe(page, '#grid-tablero')).toBe(7);
    expect(await casillasObjetivo(page)).toHaveLength(5);
  });

  for (const [nivel, rondas, filas, columnas, objetivos] of [
    ['facil', 3, 3, 4, 3],
    ['medio', 5, 4, 5, 4],
    ['dificil', 8, 5, 6, 5],
  ]) {
    test(`Exploraciones (${nivel})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, 'exploraciones', { nivel });
      await empezar(page, juego);

      await expect(page.locator('#radar-ronda')).toHaveText(`1 / ${rondas}`);
      expect(await tableroDeRonda(page, 'exploraciones')).toEqual({ filas, columnas, objetivos });
    });
  }

  test('Exploraciones grows by round', async ({ page, api }) => {
    const { juego } = await prepararJuego(page, api, 'exploraciones', { nivel: 'medio' });
    await empezar(page, juego);

    const esperado = [
      { filas: 4, columnas: 5, objetivos: 4 },
      { filas: 4, columnas: 6, objetivos: 4 },
      { filas: 4, columnas: 7, objetivos: 5 },
      { filas: 4, columnas: 8, objetivos: 5 },
      { filas: 4, columnas: 9, objetivos: 6 },
    ];
    for (const [i, tablero] of esperado.entries()) {
      expect(await tableroDeRonda(page, 'exploraciones'), `ronda ${i + 1}`).toEqual(tablero);
      if (i < esperado.length - 1) {
        await acertarRonda(page, 'exploraciones');
        await pasarDeRonda(page, 'exploraciones', i + 2, esperado.length);
      }
    }
  });

  test('Exploraciones with a custom board', async ({ page, api }) => {
    const { juego } = await prepararJuego(page, api, 'exploraciones', { nivel: 'facil' });
    for (const selector of ['#radar-filas', '#radar-cols']) {
      await expect(page.locator(`${selector} option`)).toHaveText(['3', '4', '5', '6', '7', '8']);
    }

    await page.locator('#radar-filas').selectOption('5');
    await page.locator('#radar-cols').selectOption('3');
    await empezar(page, juego);

    await expect(page.locator('#radar-ronda')).toHaveText('1 / 3');
    expect(await tableroDeRonda(page, 'exploraciones')).toEqual({ filas: 5, columnas: 3, objetivos: 3 });
  });

  for (const [nivel, rondas, lado, objetivos] of [
    ['facil', 3, 3, 1],
    ['medio', 5, 4, 2],
    ['dificil', 8, 5, 3],
  ]) {
    test(`Cierre visual (${nivel})`, async ({ page, api }) => {
      const { juego } = await prepararJuego(page, api, 'cierre', { nivel });
      await empezar(page, juego);

      await expect(page.locator('#rasgos-ronda')).toHaveText(`1 / ${rondas}`);
      for (let ronda = 1; ronda <= rondas; ronda++) {
        const columnas = lado + Math.floor((ronda - 1) / 2);
        expect(await tableroDeRonda(page, 'cierre'), `ronda ${ronda}`).toEqual({ filas: lado, columnas, objetivos });
        if (ronda < rondas) {
          await acertarRonda(page, 'cierre');
          await pasarDeRonda(page, 'cierre', ronda + 1, rondas);
        }
      }
    });
  }

  for (const [clave, nombre, contador] of [
    ['exploraciones', 'Exploraciones', '#radar-errores'],
    ['cierre', 'Cierre visual', '#rasgos-errores'],
  ]) {
    for (const [nivel, rondas] of [
      ['facil', 3],
      ['medio', 5],
      ['dificil', 8],
    ]) {
      test(`Allowed errors (${nombre}, ${nivel})`, async ({ page, api }) => {
        api.responder('POST', '/sesiones', SESION_CREADA);
        const { juego } = await prepararJuego(page, api, clave, { nivel });
        await empezar(page, juego);
        const objetivosRonda1 = (await tableroDeRonda(page, clave)).objetivos;

        // Primer error, en la ronda 1: la partida sigue.
        await fallarCelda(page, clave);
        await avanzar(page, 500);
        await expect(page.locator(contador)).toHaveText('1 / 2');
        await expect(page.locator('#modal')).toBeHidden();
        expect(api.recibidas('POST', '/sesiones')).toHaveLength(0);

        // Segundo error, en la ronda 2: la partida termina como fallida.
        await acertarRonda(page, clave);
        await pasarDeRonda(page, clave, 2, rondas);
        await fallarCelda(page, clave);
        await avanzar(page, 500);

        await expect(page.locator('#modalTitle')).toHaveText('💥 Game Over');
        const llamadas = api.recibidas('POST', '/sesiones');
        expect(llamadas).toHaveLength(1);
        expect(llamadas[0].cuerpo).toMatchObject({ juego: nombre, aciertos: objetivosRonda1, intentos: objetivosRonda1 + 2 });
      });
    }
  }

  for (const [nivel, lado, cantidad] of [
    ['facil', 3, 3],
    ['medio', 4, 5],
    ['dificil', 5, 7],
  ]) {
    test(`Encuentra las diferencias (${nivel})`, async ({ page, api }) => {
      api.responder('POST', '/sesiones', SESION_CREADA);
      const { juego } = await prepararJuego(page, api, 'diferencias', { nivel });
      await empezar(page, juego);

      for (const imagen of ['#diferencias-izq', '#diferencias-der']) {
        await expect(page.locator(`${imagen} .dif-celda`)).toHaveCount(lado * lado);
        expect(await columnasDe(page, imagen)).toBe(lado);
      }
      await expect(page.locator('#diferencias-total')).toHaveText(String(cantidad));
      expect(await diferencias(page)).toHaveLength(cantidad);

      // Sin límite de errores: tras muchos fallos la partida sigue abierta.
      for (let i = 0; i < 6; i++) await fallarDiferencia(page);
      await expect(page.locator('#modal')).toBeHidden();
      expect(api.recibidas('POST', '/sesiones')).toHaveLength(0);

      // Una sola ronda: encontrar todas las diferencias termina la partida.
      await resolverDiferencias(page);
      await expect(page.locator('#modalTitle')).toHaveText('¡Enhorabuena!');
      expect(api.recibidas('POST', '/sesiones')).toHaveLength(1);
    });
  }

  for (const [nivel, cantidad] of [
    ['facil', 3],
    ['medio', 5],
    ['dificil', 7],
  ]) {
    test(`Encuentra las diferencias result (${nivel})`, async ({ page, api }) => {
      api.responder('POST', '/sesiones', SESION_CREADA);
      const { juego } = await prepararJuego(page, api, 'diferencias', { nivel });
      await empezar(page, juego);

      for (let i = 0; i < 4; i++) await fallarDiferencia(page);
      await resolverDiferencias(page);

      await expect(page.locator('#modalTitle')).toHaveText('¡Enhorabuena!');
      const [llamada] = api.recibidas('POST', '/sesiones');
      expect(llamada.cuerpo).toMatchObject({ aciertos: cantidad, intentos: cantidad });
    });
  }

  for (const [nivel, rondas] of [
    [
      'facil',
      [
        ['Fácil', 3],
        ['Medio', 4],
        ['Difícil', 5],
      ],
    ],
    [
      'medio',
      [
        ['Medio', 4],
        ['Difícil', 5],
        ['Difícil', 5],
      ],
    ],
    [
      'dificil',
      [
        ['Difícil', 5],
        ['Difícil', 5],
        ['Difícil', 5],
      ],
    ],
  ]) {
    test(`Puzzle (${nivel})`, async ({ page, api }) => {
      api.responder('POST', '/sesiones', SESION_CREADA);
      const { juego } = await prepararJuego(page, api, 'puzzle', { nivel });
      await empezar(page, juego);

      for (const [i, [etiqueta, lado]] of rondas.entries()) {
        await expect(page.locator('#puzzle-ronda')).toHaveText(`${i + 1} / 3`);
        await expect(page.locator('#puzzle-nivel-actual')).toHaveText(etiqueta);
        await expect(page.locator('#puzzle-huecos .puzzle-hueco')).toHaveCount(lado * lado);
        await expect(page.locator('#puzzle-piezas .puzzle-pieza')).toHaveCount(lado * lado);
        expect(await columnasDe(page, '#puzzle-huecos')).toBe(lado);

        await resolverPuzzle(page);
        if (i < rondas.length - 1) {
          await avanzar(page, 400);
          await cerrarDialogo(page);
          await avanzar(page, 1800);
        }
      }

      await expect(page.locator('#modalTitle')).toHaveText('🏆 ¡Completado!');
      expect(api.recibidas('POST', '/sesiones')).toHaveLength(1);
    });
  }
});
