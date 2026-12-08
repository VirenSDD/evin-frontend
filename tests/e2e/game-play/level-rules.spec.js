const { test, expect } = require('../../support/test');
const {
  prepareGame,
  startGame,
  advance,
  pairs,
  targetSquares,
  roundBoard,
  solveRound,
  missCell,
  nextRound,
  differences,
  missDifference,
  solveDifferences,
  solvePuzzle,
  closeDialog,
} = require('../../support/games');

const SESSION_CREATED = { status: 201, body: { id: 1 } };

const columnCount = (page, grid) => page.locator(grid).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

test.describe('Level rules', () => {
  for (const [level, cards] of [
    ['facil', 8],
    ['medio', 12],
    ['dificil', 16],
  ]) {
    test(`Encuentra las parejas (${level})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, 'pairs', { level });
      await startGame(page, game);

      await expect(page.locator(game.cells)).toHaveCount(cards);
      const groups = await pairs(page);
      expect(groups).toHaveLength(cards / 2);
      for (const group of groups) expect(group).toHaveLength(2);
    });
  }

  for (const [level, side, targets] of [
    ['facil', 3, 3],
    ['medio', 4, 5],
    ['dificil', 5, 7],
  ]) {
    test(`Recuerda las casillas (${level})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, 'squares', { level });

      await expect(page.locator('#grid-filas')).toHaveValue(String(side));
      await expect(page.locator('#grid-cols')).toHaveValue(String(side));

      await startGame(page, game);

      await expect(page.locator(game.cells)).toHaveCount(side * side);
      expect(await columnCount(page, '#grid-tablero')).toBe(side);
      expect(await targetSquares(page)).toHaveLength(targets);
      await advance(page, 1499);
      expect(await targetSquares(page)).toHaveLength(targets);
      await expect(page.locator('#grid-comprobar')).toBeDisabled();
      await advance(page, 1);
      expect(await targetSquares(page)).toHaveLength(0);
      await expect(page.locator('#grid-comprobar')).toBeEnabled();
    });
  }

  test('Recuerda las casillas with a custom board', async ({ page, api }) => {
    const { game } = await prepareGame(page, api, 'squares', { level: 'medio' });
    for (const selector of ['#grid-filas', '#grid-cols']) {
      await expect(page.locator(`${selector} option`)).toHaveText(['3', '4', '5', '6', '7', '8']);
    }

    await page.locator('#grid-filas').selectOption('5');
    await page.locator('#grid-cols').selectOption('7');
    await startGame(page, game);

    await expect(page.locator(game.cells)).toHaveCount(35);
    expect(await columnCount(page, '#grid-tablero')).toBe(7);
    expect(await targetSquares(page)).toHaveLength(5);
  });

  for (const [level, rounds, rows, columns, targets] of [
    ['facil', 3, 3, 4, 3],
    ['medio', 5, 4, 5, 4],
    ['dificil', 8, 5, 6, 5],
  ]) {
    test(`Exploraciones (${level})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, 'explorations', { level });
      await startGame(page, game);

      await expect(page.locator('#radar-ronda')).toHaveText(`1 / ${rounds}`);
      expect(await roundBoard(page, 'explorations')).toEqual({ rows, columns, targets });
    });
  }

  test('Exploraciones grows by round', async ({ page, api }) => {
    const { game } = await prepareGame(page, api, 'explorations', { level: 'medio' });
    await startGame(page, game);

    const expected = [
      { rows: 4, columns: 5, targets: 4 },
      { rows: 4, columns: 6, targets: 4 },
      { rows: 4, columns: 7, targets: 5 },
      { rows: 4, columns: 8, targets: 5 },
      { rows: 4, columns: 9, targets: 6 },
    ];
    for (const [i, board] of expected.entries()) {
      expect(await roundBoard(page, 'explorations'), `round ${i + 1}`).toEqual(board);
      if (i < expected.length - 1) {
        await solveRound(page, 'explorations');
        await nextRound(page, 'explorations', i + 2, expected.length);
      }
    }
  });

  test('Exploraciones with a custom board', async ({ page, api }) => {
    const { game } = await prepareGame(page, api, 'explorations', { level: 'facil' });
    for (const selector of ['#radar-filas', '#radar-cols']) {
      await expect(page.locator(`${selector} option`)).toHaveText(['3', '4', '5', '6', '7', '8']);
    }

    await page.locator('#radar-filas').selectOption('5');
    await page.locator('#radar-cols').selectOption('3');
    await startGame(page, game);

    await expect(page.locator('#radar-ronda')).toHaveText('1 / 3');
    expect(await roundBoard(page, 'explorations')).toEqual({ rows: 5, columns: 3, targets: 3 });
  });

  for (const [level, rounds, side, targets] of [
    ['facil', 3, 3, 1],
    ['medio', 5, 4, 2],
    ['dificil', 8, 5, 3],
  ]) {
    test(`Cierre visual (${level})`, async ({ page, api }) => {
      const { game } = await prepareGame(page, api, 'closure', { level });
      await startGame(page, game);

      await expect(page.locator('#rasgos-ronda')).toHaveText(`1 / ${rounds}`);
      for (let round = 1; round <= rounds; round++) {
        const columns = side + Math.floor((round - 1) / 2);
        expect(await roundBoard(page, 'closure'), `round ${round}`).toEqual({ rows: side, columns, targets });
        if (round < rounds) {
          await solveRound(page, 'closure');
          await nextRound(page, 'closure', round + 1, rounds);
        }
      }
    });
  }

  for (const [key, name, counter] of [
    ['explorations', 'Exploraciones', '#radar-errores'],
    ['closure', 'Cierre visual', '#rasgos-errores'],
  ]) {
    for (const [level, rounds] of [
      ['facil', 3],
      ['medio', 5],
      ['dificil', 8],
    ]) {
      test(`Allowed errors (${name}, ${level})`, async ({ page, api }) => {
        api.respond('POST', '/sesiones', SESSION_CREATED);
        const { game } = await prepareGame(page, api, key, { level });
        await startGame(page, game);
        const firstRoundTargets = (await roundBoard(page, key)).targets;

        // First mistake, in round 1: the game goes on.
        await missCell(page, key);
        await advance(page, 500);
        await expect(page.locator(counter)).toHaveText('1 / 2');
        await expect(page.locator('#modal')).toBeHidden();
        expect(api.received('POST', '/sesiones')).toHaveLength(0);

        // Second mistake, in round 2: the game ends as failed.
        await solveRound(page, key);
        await nextRound(page, key, 2, rounds);
        await missCell(page, key);
        await advance(page, 500);

        await expect(page.locator('#modalTitle')).toHaveText('💥 Game Over');
        const calls = api.received('POST', '/sesiones');
        expect(calls).toHaveLength(1);
        expect(calls[0].body).toMatchObject({ juego: name, aciertos: firstRoundTargets, intentos: firstRoundTargets + 2 });
      });
    }
  }

  for (const [level, side, count] of [
    ['facil', 3, 3],
    ['medio', 4, 5],
    ['dificil', 5, 7],
  ]) {
    test(`Encuentra las diferencias (${level})`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', SESSION_CREATED);
      const { game } = await prepareGame(page, api, 'differences', { level });
      await startGame(page, game);

      for (const image of ['#diferencias-izq', '#diferencias-der']) {
        await expect(page.locator(`${image} .dif-celda`)).toHaveCount(side * side);
        expect(await columnCount(page, image)).toBe(side);
      }
      await expect(page.locator('#diferencias-total')).toHaveText(String(count));
      expect(await differences(page)).toHaveLength(count);

      // No limit of mistakes: after many misses the game is still open.
      for (let i = 0; i < 6; i++) await missDifference(page);
      await expect(page.locator('#modal')).toBeHidden();
      expect(api.received('POST', '/sesiones')).toHaveLength(0);

      // A single round: finding every difference ends the game.
      await solveDifferences(page);
      await expect(page.locator('#modalTitle')).toHaveText('¡Enhorabuena!');
      expect(api.received('POST', '/sesiones')).toHaveLength(1);
    });
  }

  for (const [level, count] of [
    ['facil', 3],
    ['medio', 5],
    ['dificil', 7],
  ]) {
    test(`Encuentra las diferencias result (${level})`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', SESSION_CREATED);
      const { game } = await prepareGame(page, api, 'differences', { level });
      await startGame(page, game);

      for (let i = 0; i < 4; i++) await missDifference(page);
      await solveDifferences(page);

      await expect(page.locator('#modalTitle')).toHaveText('¡Enhorabuena!');
      const [call] = api.received('POST', '/sesiones');
      expect(call.body).toMatchObject({ aciertos: count, intentos: count });
    });
  }

  for (const [level, rounds] of [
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
    test(`Puzzle (${level})`, async ({ page, api }) => {
      api.respond('POST', '/sesiones', SESSION_CREATED);
      const { game } = await prepareGame(page, api, 'puzzle', { level });
      await startGame(page, game);

      for (const [i, [label, side]] of rounds.entries()) {
        await expect(page.locator('#puzzle-ronda')).toHaveText(`${i + 1} / 3`);
        await expect(page.locator('#puzzle-nivel-actual')).toHaveText(label);
        await expect(page.locator('#puzzle-huecos .puzzle-hueco')).toHaveCount(side * side);
        await expect(page.locator('#puzzle-piezas .puzzle-pieza')).toHaveCount(side * side);
        expect(await columnCount(page, '#puzzle-huecos')).toBe(side);

        await solvePuzzle(page);
        if (i < rounds.length - 1) {
          await advance(page, 400);
          await closeDialog(page);
          await advance(page, 1800);
        }
      }

      await expect(page.locator('#modalTitle')).toHaveText('🏆 ¡Completado!');
      expect(api.received('POST', '/sesiones')).toHaveLength(1);
    });
  }
});
