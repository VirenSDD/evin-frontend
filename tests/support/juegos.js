// Ayudas para jugar a los seis juegos como lo haría una persona: leyendo
// el tablero que hay en pantalla y pulsando sobre él.
const { expect } = require('@playwright/test');
const { abrirConSesion, abrirJuego } = require('./pagina');

const JUEGOS = [
  {
    clave: 'parejas',
    nombre: 'Encuentra las parejas',
    seccion: 'juego-memoria',
    nivel: '#memoria-nivel',
    empezar: '#memoria-reiniciar',
    volver: '#memoria-volver',
    tablero: '#memoria-grid',
    celdas: '#memoria-grid .memoria-card',
    contadores: { '#memoria-intentos': '0', '#memoria-tiempo': '0' },
    tituloFinal: '¡Enhorabuena!',
    resultadoFacil: { aciertos: 4, intentos: 4 },
  },
  {
    clave: 'casillas',
    nombre: 'Recuerda las casillas',
    seccion: 'juego-grid',
    nivel: '#grid-nivel',
    empezar: '#grid-empezar',
    volver: '#grid-volver',
    tablero: '#grid-tablero',
    celdas: '#grid-tablero .grid-celda',
    contadores: { '#grid-ronda': '1', '#grid-aciertos': '0', '#grid-errores': '0' },
    tituloFinal: 'Resultado de la ronda',
    resultadoFacil: { aciertos: 3, intentos: 3 },
  },
  {
    clave: 'exploraciones',
    nombre: 'Exploraciones',
    seccion: 'juego-radar',
    nivel: '#radar-nivel',
    empezar: '#radar-empezar',
    volver: '#radar-volver',
    tablero: '#radar-grid',
    celdas: '#radar-grid .radar-cell',
    contadores: { '#radar-ronda': '1 / 3', '#radar-aciertos': '0', '#radar-errores': '0 / 2', '#radar-tiempo': '0' },
    tituloFinal: '🏆 ¡Completado!',
    resultadoFacil: { aciertos: 10, intentos: 10 },
  },
  {
    clave: 'diferencias',
    nombre: 'Encuentra las diferencias',
    seccion: 'juego-diferencias',
    nivel: '#diferencias-nivel',
    empezar: '#diferencias-empezar',
    volver: '#diferencias-volver',
    tablero: '#diferencias-der',
    celdas: '#diferencias-der .dif-celda',
    contadores: { '#diferencias-contador': '0', '#diferencias-total': '3', '#diferencias-tiempo': '0' },
    tituloFinal: '¡Enhorabuena!',
    resultadoFacil: { aciertos: 3, intentos: 3 },
  },
  {
    clave: 'cierre',
    nombre: 'Cierre visual',
    seccion: 'juego-rasgos',
    nivel: '#rasgos-nivel',
    empezar: '#rasgos-empezar',
    volver: '#rasgos-volver',
    tablero: '#rasgos-grid',
    celdas: '#rasgos-grid .rasgos-cell',
    contadores: { '#rasgos-ronda': '1 / 3', '#rasgos-aciertos': '0', '#rasgos-errores': '0 / 2', '#rasgos-tiempo': '0' },
    tituloFinal: '🏆 ¡Completado!',
    resultadoFacil: { aciertos: 3, intentos: 3 },
  },
  {
    clave: 'puzzle',
    nombre: 'Puzzle',
    seccion: 'juego-puzzle',
    nivel: '#puzzle-nivel',
    empezar: '#puzzle-empezar',
    volver: '#puzzle-volver',
    tablero: '#puzzle-huecos',
    celdas: '#puzzle-huecos .puzzle-hueco',
    contadores: { '#puzzle-ronda': '1 / 3', '#puzzle-aciertos': '0', '#puzzle-errores': '0', '#puzzle-tiempo': '0' },
    tituloFinal: '🏆 ¡Completado!',
    resultadoFacil: { aciertos: 50, intentos: 50 },
  },
];

const juegoPorClave = (clave) => JUEGOS.find((j) => j.clave === clave);

/**
 * Abre la sección de un juego con una sesión guardada y el reloj de la
 * página detenido: las esperas del juego solo avanzan con `avanzar`.
 *
 * La petición de pantalla completa se sustituye por una que no hace nada,
 * porque en un navegador sin ventana cambia el tamaño de la página en un
 * momento impredecible y varios juegos rehacen el tablero al cambiar de tamaño.
 */
async function prepararJuego(page, api, clave, { rol = 'alumno', nivel = 'facil' } = {}) {
  const juego = juegoPorClave(clave);
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.resolve();
  });
  await page.clock.install({ time: new Date('2026-12-08T10:00:00') });
  const sesion = await abrirConSesion(page, api, rol);
  await page.clock.pauseAt(new Date('2026-12-08T10:05:00'));
  await abrirJuego(page, juego.nombre);
  if (nivel) await page.locator(juego.nivel).selectOption(nivel);
  return { juego, ...sesion };
}

const avanzar = (page, ms) => page.clock.runFor(ms);

async function empezar(page, juego) {
  await page.locator(juego.empezar).click();
  await expect(page.locator(`#${juego.seccion}`)).toHaveClass(/juego-jugando/);
}

async function cerrarDialogo(page) {
  await expect(page.locator('#modal')).toBeVisible();
  await page.locator('#closeModal').click();
  await expect(page.locator('#modal')).toBeHidden();
}

// ── Encuentra las parejas ────────────────────────────────────────────────

async function parejas(page) {
  const simbolos = await page.locator('#memoria-grid .memoria-card').evaluateAll((els) => els.map((e) => e.dataset.simbolo));
  const porSimbolo = new Map();
  simbolos.forEach((s, i) => porSimbolo.set(s, [...(porSimbolo.get(s) || []), i]));
  return [...porSimbolo.values()];
}

async function fallarPareja(page) {
  const [[a], [b]] = await parejas(page);
  const cartas = page.locator('#memoria-grid .memoria-card');
  await cartas.nth(a).click();
  await cartas.nth(b).click();
  await avanzar(page, 800);
}

async function resolverParejas(page) {
  const cartas = page.locator('#memoria-grid .memoria-card');
  for (const [a, b] of await parejas(page)) {
    await cartas.nth(a).click();
    await cartas.nth(b).click();
  }
}

// ── Recuerda las casillas ────────────────────────────────────────────────

/** Índices de las casillas que la ronda pide recordar (mientras se muestran). */
function casillasObjetivo(page) {
  return page
    .locator('#grid-tablero .grid-celda')
    .evaluateAll((els) => els.filter((e) => e.classList.contains('grid-celda-objetivo')).map((e) => Number(e.dataset.index)));
}

async function resolverCasillas(page, { errores = 0 } = {}) {
  const objetivo = await casillasObjetivo(page);
  await avanzar(page, 1500);
  const celdas = page.locator('#grid-tablero .grid-celda');
  for (const i of objetivo) await celdas.nth(i).click();
  const total = await celdas.count();
  const otras = [...Array(total).keys()].filter((i) => !objetivo.includes(i)).slice(0, errores);
  for (const i of otras) await celdas.nth(i).click();
  await page.locator('#grid-comprobar').click();
  return objetivo;
}

// ── Exploraciones y Cierre visual ────────────────────────────────────────

const RONDAS = {
  exploraciones: { celda: '#radar-grid .radar-cell:not(.radar-cell-referencia)', ronda: '#radar-ronda' },
  cierre: { celda: '#rasgos-grid .rasgos-cell', ronda: '#rasgos-ronda' },
};

/** Tamaño del tablero y número de objetivos de la ronda en pantalla. */
async function tableroDeRonda(page, clave) {
  const rejilla = clave === 'exploraciones' ? '#radar-grid' : '#rasgos-grid';
  const columnas = await page.locator(rejilla).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  const total = await page.locator(`${rejilla} > *`).count();
  const objetivos = await page.locator(`${RONDAS[clave].celda}[data-es-objetivo="1"]`).count();
  return { filas: total / columnas, columnas, objetivos };
}

async function acertarRonda(page, clave) {
  const objetivos = page.locator(`${RONDAS[clave].celda}[data-es-objetivo="1"]:not([data-procesada])`);
  while ((await objetivos.count()) > 0) await objetivos.first().click();
}

async function fallarCelda(page, clave) {
  await page.locator(`${RONDAS[clave].celda}[data-es-objetivo="0"]:not([data-procesada])`).first().click();
}

/** Tras acertar una ronda que no es la última: cierra el aviso y espera la siguiente. */
async function pasarDeRonda(page, clave, siguiente, rondas) {
  await avanzar(page, 400);
  await cerrarDialogo(page);
  await avanzar(page, 1800);
  await expect(page.locator(RONDAS[clave].ronda)).toHaveText(`${siguiente} / ${rondas}`);
}

async function resolverRondas(page, clave, rondas) {
  for (let ronda = 1; ronda <= rondas; ronda++) {
    await acertarRonda(page, clave);
    if (ronda < rondas) await pasarDeRonda(page, clave, ronda + 1, rondas);
  }
}

// ── Encuentra las diferencias ────────────────────────────────────────────

/** Índices de las casillas que difieren entre las dos imágenes. */
async function diferencias(page) {
  const leer = (id) =>
    page.locator(`${id} .dif-celda`).evaluateAll((els) =>
      els.map((e) => {
        const figura = e.querySelector('svg > :not(defs)');
        return `${figura.tagName}|${figura.getAttribute('points') || ''}|${figura.getAttribute('fill')}`;
      }),
    );
  const [izq, der] = [await leer('#diferencias-izq'), await leer('#diferencias-der')];
  return izq.map((c, i) => (c === der[i] ? -1 : i)).filter((i) => i >= 0);
}

async function fallarDiferencia(page) {
  const distintas = await diferencias(page);
  const celdas = page.locator('#diferencias-der .dif-celda');
  const total = await celdas.count();
  const igual = [...Array(total).keys()].find((i) => !distintas.includes(i));
  await celdas.nth(igual).click();
  await avanzar(page, 600);
}

async function resolverDiferencias(page) {
  const celdas = page.locator('#diferencias-der .dif-celda');
  for (const i of await diferencias(page)) await celdas.nth(i).click();
}

// ── Puzzle ───────────────────────────────────────────────────────────────

async function colocarPieza(page, id, hueco = id) {
  await page.locator(`#puzzle-piezas .puzzle-pieza[data-id="${id}"]`).click();
  await page.locator(`#puzzle-huecos .puzzle-hueco[data-pos="${hueco}"]`).click();
}

async function resolverPuzzle(page) {
  const total = await page.locator('#puzzle-huecos .puzzle-hueco').count();
  for (let id = 0; id < total; id++) await colocarPieza(page, id);
}

async function resolverPuzzles(page, rondas = 3) {
  for (let ronda = 1; ronda <= rondas; ronda++) {
    await resolverPuzzle(page);
    if (ronda < rondas) {
      await avanzar(page, 400);
      await cerrarDialogo(page);
      await avanzar(page, 1800);
      await expect(page.locator('#puzzle-ronda')).toHaveText(`${ronda + 1} / ${rondas}`);
    }
  }
}

// ── Partida completa ─────────────────────────────────────────────────────

/** Juega una partida entera sin errores, al nivel Fácil, desde que se pulsa empezar. */
async function jugarHastaElFinal(page, clave) {
  if (clave === 'parejas') return resolverParejas(page);
  if (clave === 'casillas') return resolverCasillas(page);
  if (clave === 'exploraciones') return resolverRondas(page, 'exploraciones', 3);
  if (clave === 'diferencias') return resolverDiferencias(page);
  if (clave === 'cierre') return resolverRondas(page, 'cierre', 3);
  return resolverPuzzles(page);
}

/** Hace una jugada válida sin terminar la partida. */
async function jugarUnPoco(page, clave) {
  if (clave === 'parejas') {
    const [[a, b]] = await parejas(page);
    await page.locator('#memoria-grid .memoria-card').nth(a).click();
    await page.locator('#memoria-grid .memoria-card').nth(b).click();
  } else if (clave === 'casillas') {
    const [primera] = await casillasObjetivo(page);
    await avanzar(page, 1500);
    await page.locator('#grid-tablero .grid-celda').nth(primera).click();
  } else if (clave === 'exploraciones' || clave === 'cierre') {
    await page.locator(`${RONDAS[clave].celda}[data-es-objetivo="1"]`).first().click();
  } else if (clave === 'diferencias') {
    const [primera] = await diferencias(page);
    await page.locator('#diferencias-der .dif-celda').nth(primera).click();
  } else {
    await colocarPieza(page, 0);
  }
}

module.exports = {
  JUEGOS,
  juegoPorClave,
  prepararJuego,
  avanzar,
  empezar,
  cerrarDialogo,
  parejas,
  fallarPareja,
  resolverParejas,
  casillasObjetivo,
  resolverCasillas,
  tableroDeRonda,
  acertarRonda,
  fallarCelda,
  pasarDeRonda,
  resolverRondas,
  diferencias,
  fallarDiferencia,
  resolverDiferencias,
  colocarPieza,
  resolverPuzzle,
  resolverPuzzles,
  jugarHastaElFinal,
  jugarUnPoco,
};
