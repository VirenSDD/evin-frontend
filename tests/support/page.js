// Helpers to open the page in a known state.
const data = require('../fixtures/data');

const FORBIDDEN = { status: 403, body: { error: 'No autorizado' } };

/**
 * Declares the responses the page requests on its own while loading:
 * the catalog always and, with a stored session, students, dashboard and accounts.
 */
function mockPageLoad(api, role) {
  api.respond('GET', '/juegos', { body: data.catalog() });
  if (!role) return;
  const manages = role === 'profesor' || role === 'tecnico';
  api.respond('GET', '/alumnos', manages ? { body: data.students() } : FORBIDDEN);
  api.respond('GET', '/dashboard', manages ? { body: data.dashboard() } : FORBIDDEN);
  api.respond('GET', '/users', role === 'tecnico' ? { body: data.accounts() } : FORBIDDEN);
}

/** Opens the page without a session. */
async function openAnonymous(page, api, path = '/index.html') {
  mockPageLoad(api);
  await page.goto(path);
  await catalogLoaded(page);
}

/** Opens the page with a session already stored in the browser. */
async function openWithSession(page, api, role = 'profesor', overrides = {}) {
  const { token, user } = data.session(role, overrides);
  mockPageLoad(api, role);
  await page.addInitScript(
    ([t, u]) => {
      // Only on the first load: a reload must see what the page left behind.
      if (sessionStorage.getItem('test_session_seeded')) return;
      sessionStorage.setItem('test_session_seeded', '1');
      localStorage.setItem('evin_token', t);
      localStorage.setItem('evin_user', JSON.stringify(u));
    },
    [token, user],
  );
  await page.goto('/index.html');
  await catalogLoaded(page);
  return { token, user };
}

async function catalogLoaded(page) {
  await page.waitForFunction(() => !document.querySelector('#app-juegos .skeleton-card-juego'));
}

/** Main menu entry that points to a section. */
function menu(page, section) {
  return page.locator(`.menu-btn[href="#${section}"]`);
}

/** Opens a game from the catalog. */
async function openGame(page, name) {
  await menu(page, 'juegos').click();
  await page.getByRole('button', { name: `Jugar ${name}`, exact: true }).click();
}

function storedSession(page) {
  return page.evaluate(() => ({
    token: localStorage.getItem('evin_token'),
    user: JSON.parse(localStorage.getItem('evin_user') || 'null'),
  }));
}

module.exports = { mockPageLoad, openAnonymous, openWithSession, menu, openGame, storedSession, FORBIDDEN };
