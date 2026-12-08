const data = require('../fixtures/data');

const FORBIDDEN = { status: 403, body: { error: 'No autorizado' } };

function mockPageLoad(api, role) {
  api.respond('GET', '/juegos', { body: data.catalog() });
  if (!role) return;
  const manages = role === 'profesor' || role === 'tecnico';
  api.respond('GET', '/alumnos', manages ? { body: data.students() } : FORBIDDEN);
  api.respond('GET', '/dashboard', manages ? { body: data.dashboard() } : FORBIDDEN);
  api.respond('GET', '/users', role === 'tecnico' ? { body: data.accounts() } : FORBIDDEN);
}

async function openAnonymous(page, api, path = '/index.html') {
  mockPageLoad(api);
  await page.goto(path);
  await catalogLoaded(page);
}

async function openWithSession(page, api, role = 'profesor', overrides = {}) {
  const { token, user } = data.session(role, overrides);
  mockPageLoad(api, role);
  await page.addInitScript(
    ([t, u]) => {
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

function menu(page, section) {
  return page.locator(`.menu-btn[href="#${section}"]`);
}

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
