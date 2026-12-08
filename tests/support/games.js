// Helpers to play the six games the way a person would: reading the board
// on screen and clicking on it.
const { expect } = require('@playwright/test');
const { openWithSession, openGame } = require('./page');

const GAMES = [
  {
    key: 'pairs',
    name: 'Encuentra las parejas',
    section: 'juego-memoria',
    level: '#memoria-nivel',
    start: '#memoria-reiniciar',
    back: '#memoria-volver',
    board: '#memoria-grid',
    cells: '#memoria-grid .memoria-card',
    counters: { '#memoria-intentos': '0', '#memoria-tiempo': '0' },
    endTitle: '¡Enhorabuena!',
    easyResult: { aciertos: 4, intentos: 4 },
  },
  {
    key: 'squares',
    name: 'Recuerda las casillas',
    section: 'juego-grid',
    level: '#grid-nivel',
    start: '#grid-empezar',
    back: '#grid-volver',
    board: '#grid-tablero',
    cells: '#grid-tablero .grid-celda',
    counters: { '#grid-ronda': '1', '#grid-aciertos': '0', '#grid-errores': '0' },
    endTitle: 'Resultado de la ronda',
    easyResult: { aciertos: 3, intentos: 3 },
  },
  {
    key: 'explorations',
    name: 'Exploraciones',
    section: 'juego-radar',
    level: '#radar-nivel',
    start: '#radar-empezar',
    back: '#radar-volver',
    board: '#radar-grid',
    cells: '#radar-grid .radar-cell',
    counters: { '#radar-ronda': '1 / 3', '#radar-aciertos': '0', '#radar-errores': '0 / 2', '#radar-tiempo': '0' },
    endTitle: '🏆 ¡Completado!',
    easyResult: { aciertos: 10, intentos: 10 },
  },
  {
    key: 'differences',
    name: 'Encuentra las diferencias',
    section: 'juego-diferencias',
    level: '#diferencias-nivel',
    start: '#diferencias-empezar',
    back: '#diferencias-volver',
    board: '#diferencias-der',
    cells: '#diferencias-der .dif-celda',
    counters: { '#diferencias-contador': '0', '#diferencias-total': '3', '#diferencias-tiempo': '0' },
    endTitle: '¡Enhorabuena!',
    easyResult: { aciertos: 3, intentos: 3 },
  },
  {
    key: 'closure',
    name: 'Cierre visual',
    section: 'juego-rasgos',
    level: '#rasgos-nivel',
    start: '#rasgos-empezar',
    back: '#rasgos-volver',
    board: '#rasgos-grid',
    cells: '#rasgos-grid .rasgos-cell',
    counters: { '#rasgos-ronda': '1 / 3', '#rasgos-aciertos': '0', '#rasgos-errores': '0 / 2', '#rasgos-tiempo': '0' },
    endTitle: '🏆 ¡Completado!',
    easyResult: { aciertos: 3, intentos: 3 },
  },
  {
    key: 'puzzle',
    name: 'Puzzle',
    section: 'juego-puzzle',
    level: '#puzzle-nivel',
    start: '#puzzle-empezar',
    back: '#puzzle-volver',
    board: '#puzzle-huecos',
    cells: '#puzzle-huecos .puzzle-hueco',
    counters: { '#puzzle-ronda': '1 / 3', '#puzzle-aciertos': '0', '#puzzle-errores': '0', '#puzzle-tiempo': '0' },
    endTitle: '🏆 ¡Completado!',
    easyResult: { aciertos: 50, intentos: 50 },
  },
];

const gameByKey = (key) => GAMES.find((j) => j.key === key);

/**
 * Opens the section of a game with a stored session and the page clock
 * paused: the game's timers only move forward with `advance`.
 *
 * The fullscreen request is replaced with one that does nothing, because in
 * a headless browser it resizes the page at an unpredictable moment and
 * several games rebuild the board when the size changes.
 */
async function prepareGame(page, api, key, { role = 'alumno', level = 'facil' } = {}) {
  const game = gameByKey(key);
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.resolve();
  });
  await page.clock.install({ time: new Date('2026-12-08T10:00:00') });
  const session = await openWithSession(page, api, role);
  await page.clock.pauseAt(new Date('2026-12-08T10:05:00'));
  await openGame(page, game.name);
  if (level) await page.locator(game.level).selectOption(level);
  return { game, ...session };
}

/**
 * Removes the stored session without telling the page, as a logout in another
 * tab does. A visitor without a session cannot open a game, so this is how a
 * game ends with no token stored.
 */
function forgetSession(page) {
  return page.evaluate(() => {
    localStorage.removeItem('evin_token');
    localStorage.removeItem('evin_user');
  });
}

const advance = (page, ms) => page.clock.runFor(ms);

async function startGame(page, game) {
  await page.locator(game.start).click();
  await expect(page.locator(`#${game.section}`)).toHaveClass(/juego-jugando/);
}

async function closeDialog(page) {
  await expect(page.locator('#modal')).toBeVisible();
  await page.locator('#closeModal').click();
  await expect(page.locator('#modal')).toBeHidden();
}

// ── Encuentra las parejas ────────────────────────────────────────────────

async function pairs(page) {
  const symbols = await page.locator('#memoria-grid .memoria-card').evaluateAll((els) => els.map((e) => e.dataset.simbolo));
  const bySymbol = new Map();
  symbols.forEach((s, i) => bySymbol.set(s, [...(bySymbol.get(s) || []), i]));
  return [...bySymbol.values()];
}

async function missPair(page) {
  const [[a], [b]] = await pairs(page);
  const cards = page.locator('#memoria-grid .memoria-card');
  await cards.nth(a).click();
  await cards.nth(b).click();
  await advance(page, 800);
}

async function solvePairs(page) {
  const cards = page.locator('#memoria-grid .memoria-card');
  for (const [a, b] of await pairs(page)) {
    await cards.nth(a).click();
    await cards.nth(b).click();
  }
}

// ── Recuerda las casillas ────────────────────────────────────────────────

/** Indexes of the squares the round asks to remember (while they are shown). */
function targetSquares(page) {
  return page
    .locator('#grid-tablero .grid-celda')
    .evaluateAll((els) => els.filter((e) => e.classList.contains('grid-celda-objetivo')).map((e) => Number(e.dataset.index)));
}

async function solveSquares(page, { mistakes = 0 } = {}) {
  const target = await targetSquares(page);
  await advance(page, 1500);
  const cells = page.locator('#grid-tablero .grid-celda');
  for (const i of target) await cells.nth(i).click();
  const total = await cells.count();
  const others = [...Array(total).keys()].filter((i) => !target.includes(i)).slice(0, mistakes);
  for (const i of others) await cells.nth(i).click();
  await page.locator('#grid-comprobar').click();
  return target;
}

// ── Exploraciones and Cierre visual ───────────────────────────────────────

const ROUND_GAMES = {
  explorations: { cell: '#radar-grid .radar-cell:not(.radar-cell-referencia)', round: '#radar-ronda' },
  closure: { cell: '#rasgos-grid .rasgos-cell', round: '#rasgos-ronda' },
};

/** Board size and number of targets of the round on screen. */
async function roundBoard(page, key) {
  const grid = key === 'explorations' ? '#radar-grid' : '#rasgos-grid';
  const columns = await page.locator(grid).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  const total = await page.locator(`${grid} > *`).count();
  const targets = await page.locator(`${ROUND_GAMES[key].cell}[data-es-objetivo="1"]`).count();
  return { rows: total / columns, columns, targets };
}

async function solveRound(page, key) {
  const targets = page.locator(`${ROUND_GAMES[key].cell}[data-es-objetivo="1"]:not([data-procesada])`);
  while ((await targets.count()) > 0) await targets.first().click();
}

async function missCell(page, key) {
  await page.locator(`${ROUND_GAMES[key].cell}[data-es-objetivo="0"]:not([data-procesada])`).first().click();
}

/** After solving a round that is not the last one: closes the dialog and waits for the next. */
async function nextRound(page, key, next, rounds) {
  await advance(page, 400);
  await closeDialog(page);
  await advance(page, 1800);
  await expect(page.locator(ROUND_GAMES[key].round)).toHaveText(`${next} / ${rounds}`);
}

async function solveRounds(page, key, rounds) {
  for (let round = 1; round <= rounds; round++) {
    await solveRound(page, key);
    if (round < rounds) await nextRound(page, key, round + 1, rounds);
  }
}

// ── Encuentra las diferencias ────────────────────────────────────────────

/** Indexes of the cells that differ between the two images. */
async function differences(page) {
  const read = (id) =>
    page.locator(`${id} .dif-celda`).evaluateAll((els) =>
      els.map((e) => {
        const shape = e.querySelector('svg > :not(defs)');
        return `${shape.tagName}|${shape.getAttribute('points') || ''}|${shape.getAttribute('fill')}`;
      }),
    );
  const [left, right] = [await read('#diferencias-izq'), await read('#diferencias-der')];
  return left.map((c, i) => (c === right[i] ? -1 : i)).filter((i) => i >= 0);
}

async function missDifference(page) {
  const different = await differences(page);
  const cells = page.locator('#diferencias-der .dif-celda');
  const total = await cells.count();
  const same = [...Array(total).keys()].find((i) => !different.includes(i));
  await cells.nth(same).click();
  await advance(page, 600);
}

async function solveDifferences(page) {
  const cells = page.locator('#diferencias-der .dif-celda');
  for (const i of await differences(page)) await cells.nth(i).click();
}

// ── Puzzle ───────────────────────────────────────────────────────────────

async function placePiece(page, id, slot = id) {
  await page.locator(`#puzzle-piezas .puzzle-pieza[data-id="${id}"]`).click();
  await page.locator(`#puzzle-huecos .puzzle-hueco[data-pos="${slot}"]`).click();
}

async function solvePuzzle(page) {
  const total = await page.locator('#puzzle-huecos .puzzle-hueco').count();
  for (let id = 0; id < total; id++) await placePiece(page, id);
}

async function solvePuzzles(page, rounds = 3) {
  for (let round = 1; round <= rounds; round++) {
    await solvePuzzle(page);
    if (round < rounds) {
      await advance(page, 400);
      await closeDialog(page);
      await advance(page, 1800);
      await expect(page.locator('#puzzle-ronda')).toHaveText(`${round + 1} / ${rounds}`);
    }
  }
}

// ── Whole game ───────────────────────────────────────────────────────────

/** Plays a whole game without mistakes, at the easy level, from the moment start is pressed. */
async function playToTheEnd(page, key) {
  if (key === 'pairs') return solvePairs(page);
  if (key === 'squares') return solveSquares(page);
  if (key === 'explorations') return solveRounds(page, 'explorations', 3);
  if (key === 'differences') return solveDifferences(page);
  if (key === 'closure') return solveRounds(page, 'closure', 3);
  return solvePuzzles(page);
}

/** Makes a valid move without finishing the game. */
async function playABit(page, key) {
  if (key === 'pairs') {
    const [[a, b]] = await pairs(page);
    await page.locator('#memoria-grid .memoria-card').nth(a).click();
    await page.locator('#memoria-grid .memoria-card').nth(b).click();
  } else if (key === 'squares') {
    const [first] = await targetSquares(page);
    await advance(page, 1500);
    await page.locator('#grid-tablero .grid-celda').nth(first).click();
  } else if (key === 'explorations' || key === 'closure') {
    await page.locator(`${ROUND_GAMES[key].cell}[data-es-objetivo="1"]`).first().click();
  } else if (key === 'differences') {
    const [first] = await differences(page);
    await page.locator('#diferencias-der .dif-celda').nth(first).click();
  } else {
    await placePiece(page, 0);
  }
}

module.exports = {
  GAMES,
  gameByKey,
  prepareGame,
  forgetSession,
  advance,
  startGame,
  closeDialog,
  pairs,
  missPair,
  solvePairs,
  targetSquares,
  solveSquares,
  roundBoard,
  solveRound,
  missCell,
  nextRound,
  solveRounds,
  differences,
  missDifference,
  solveDifferences,
  placePiece,
  solvePuzzle,
  solvePuzzles,
  playToTheEnd,
  playABit,
};
