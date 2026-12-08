// Ayudas para abrir la página en un estado conocido.
const datos = require('../fixtures/datos');

const NO_AUTORIZADO = { status: 403, body: { error: 'No autorizado' } };

/**
 * Declara las respuestas que la página pide por su cuenta al cargar:
 * el catálogo siempre y, si hay sesión guardada, alumnos, dashboard y cuentas.
 */
function simularCarga(api, rol) {
  api.responder('GET', '/juegos', { body: datos.catalogo() });
  if (!rol) return;
  const gestiona = rol === 'profesor' || rol === 'tecnico';
  api.responder('GET', '/alumnos', gestiona ? { body: datos.alumnos() } : NO_AUTORIZADO);
  api.responder('GET', '/dashboard', gestiona ? { body: datos.dashboard() } : NO_AUTORIZADO);
  api.responder('GET', '/users', rol === 'tecnico' ? { body: datos.cuentas() } : NO_AUTORIZADO);
}

/** Abre la página sin sesión. */
async function abrirAnonimo(page, api, ruta = '/index.html') {
  simularCarga(api);
  await page.goto(ruta);
  await catalogoCargado(page);
}

/** Abre la página con una sesión ya guardada en el navegador. */
async function abrirConSesion(page, api, rol = 'profesor', cambios = {}) {
  const { token, user } = datos.sesion(rol, cambios);
  simularCarga(api, rol);
  await page.addInitScript(
    ([t, u]) => {
      // Solo en la primera carga: una recarga debe ver lo que dejó la página.
      if (sessionStorage.getItem('prueba_sesion_sembrada')) return;
      sessionStorage.setItem('prueba_sesion_sembrada', '1');
      localStorage.setItem('evin_token', t);
      localStorage.setItem('evin_user', JSON.stringify(u));
    },
    [token, user],
  );
  await page.goto('/index.html');
  await catalogoCargado(page);
  return { token, user };
}

async function catalogoCargado(page) {
  await page.waitForFunction(() => !document.querySelector('#app-juegos .skeleton-card-juego'));
}

/** Entrada del menú principal que apunta a una sección. */
function menu(page, seccion) {
  return page.locator(`.menu-btn[href="#${seccion}"]`);
}

/** Abre un juego desde el catálogo. */
async function abrirJuego(page, nombre) {
  await menu(page, 'juegos').click();
  await page.getByRole('button', { name: `Jugar ${nombre}`, exact: true }).click();
}

function sesionGuardada(page) {
  return page.evaluate(() => ({
    token: localStorage.getItem('evin_token'),
    user: JSON.parse(localStorage.getItem('evin_user') || 'null'),
  }));
}

module.exports = { simularCarga, abrirAnonimo, abrirConSesion, menu, abrirJuego, sesionGuardada, NO_AUTORIZADO };
