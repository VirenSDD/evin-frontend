// Fixture compartido de todas las pruebas.
//
// Garantiza que una prueba nunca habla con un servidor real:
//   - Solo se deja pasar lo que sirve el servidor estático local.
//   - Las llamadas a la API (cualquier host, ruta /api/v1/...) se responden
//     con las respuestas simuladas que declara cada prueba.
//   - Vue se sirve desde la copia fijada en node_modules.
//   - Las hojas de estilo externas (fuentes e iconos) se responden vacías.
//   - Todo lo demás se aborta.
// Si la página pide una ruta de la API que la prueba no ha simulado, la
// prueba falla al terminar.
const path = require('node:path');
const base = require('@playwright/test');

const PREFIJO_API = '/api/v1';
const VUE_LOCAL = path.join(__dirname, '..', '..', 'node_modules', 'vue', 'dist', 'vue.global.prod.js');
const ESTILOS_EXTERNOS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];

class ApiSimulada {
  constructor() {
    this.respuestas = [];
    this.llamadas = [];
    this.sinSimular = [];
  }

  /**
   * Declara la respuesta de una ruta. La última declaración gana.
   * @param {string} metodo GET, POST, PATCH o DELETE
   * @param {string|RegExp} ruta ruta sin el prefijo /api/v1 ni la consulta
   * @param {{status?: number, body?: any}|Function} respuesta objeto, o función (llamada) => objeto, que puede ser asíncrona
   */
  responder(metodo, ruta, respuesta = {}) {
    this.respuestas.unshift({ metodo, ruta, respuesta });
    return this;
  }

  /** Hace que la ruta falle como si no hubiera red. */
  fallar(metodo, ruta) {
    return this.responder(metodo, ruta, { abortar: true });
  }

  /** Llamadas recibidas para un método y una ruta. */
  recibidas(metodo, ruta) {
    return this.llamadas.filter((l) => l.metodo === metodo && coincide(ruta, l.ruta));
  }

  _buscar(metodo, ruta) {
    return this.respuestas.find((r) => r.metodo === metodo && coincide(r.ruta, ruta));
  }
}

function coincide(patron, ruta) {
  return patron instanceof RegExp ? patron.test(ruta) : patron === ruta;
}

function generadorAleatorio(semilla) {
  // mulberry32: secuencia fija para que los tableros sean reproducibles.
  let a = semilla >>> 0;
  Math.random = function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const test = base.test.extend({
  semilla: [20261208, { option: true }],

  api: [
    async ({ page, baseURL, semilla }, use) => {
      const api = new ApiSimulada();
      const origenLocal = new URL(baseURL).origin;
      const bloqueadas = [];

      await page.addInitScript(generadorAleatorio, semilla);

      await page.route('**/*', async (route) => {
        const peticion = route.request();
        const url = new URL(peticion.url());

        if (url.pathname.startsWith(PREFIJO_API + '/') && url.origin !== origenLocal) {
          const llamada = {
            metodo: peticion.method(),
            ruta: url.pathname.slice(PREFIJO_API.length),
            consulta: Object.fromEntries(url.searchParams),
            cabeceras: await peticion.allHeaders(),
            cuerpo: peticion.postDataJSON(),
            origen: url.origin,
          };
          if (llamada.metodo === 'OPTIONS') {
            return route.fulfill({ status: 204, headers: cabecerasCors() });
          }
          api.llamadas.push(llamada);
          const simulada = api._buscar(llamada.metodo, llamada.ruta);
          if (!simulada) {
            api.sinSimular.push(`${llamada.metodo} ${llamada.ruta}`);
            return route.abort('blockedbyclient');
          }
          const r = typeof simulada.respuesta === 'function' ? await simulada.respuesta(llamada) : simulada.respuesta;
          if (r.abortar) return route.abort('failed');
          return route.fulfill({
            status: r.status ?? 200,
            contentType: 'application/json',
            headers: cabecerasCors(),
            body: JSON.stringify(r.body ?? {}),
          });
        }

        if (url.origin === origenLocal) return route.continue();

        if (url.hostname === 'unpkg.com' && url.pathname.startsWith('/vue@3')) {
          return route.fulfill({ path: VUE_LOCAL, contentType: 'application/javascript' });
        }
        if (ESTILOS_EXTERNOS.includes(url.hostname)) {
          return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
        }
        if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();

        bloqueadas.push(peticion.url());
        return route.abort('blockedbyclient');
      });

      await use(api);

      base.expect(api.sinSimular, 'rutas de la API pedidas sin simular').toEqual([]);
      base.expect(bloqueadas, 'peticiones a servidores externos').toEqual([]);
    },
    { auto: true },
  ],
});

function cabecerasCors() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  };
}

module.exports = { test, expect: base.expect, ApiSimulada };
