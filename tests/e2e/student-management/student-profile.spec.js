const { test, expect } = require('../../support/test');
const { openStudents, card } = require('../../support/students');
const data = require('../../fixtures/data');

const profile = (page) => page.locator('#app-alumnos .perfil-panel');
const stat = (page, label) => profile(page).locator('.perfil-stat').filter({ hasText: label }).locator('.perfil-stat-valor');

async function openProfile(page, name = 'Lucía Pérez') {
  await card(page, name)
    .getByRole('button', { name: `Ver perfil de ${name}` })
    .click();
  await expect(profile(page)).toBeVisible();
  await expect(profile(page).getByText('Cargando sesiones...')).toHaveCount(0);
}

test.describe('Student profile', () => {
  test('Profile opened', async ({ page, api }) => {
    const sessions = data.gameSessions();
    const stats = data.stats();
    api.respond('GET', '/sesiones', { body: sessions });
    api.respond('GET', '/alumnos/41/estadisticas', { body: stats });
    await openStudents(page, api);

    await openProfile(page);

    const [requested] = api.received('GET', '/sesiones');
    expect(requested.query).toEqual({ alumno_id: '41' });
    expect(api.received('GET', '/alumnos/41/estadisticas')).toHaveLength(1);
    await expect(stat(page, 'Sesiones totales')).toHaveText(String(stats.sesiones_totales));
    await expect(stat(page, 'Esta semana')).toHaveText(String(stats.sesiones_semana));
    await expect(stat(page, 'Racha de días')).toHaveText(String(stats.racha_dias));
    await expect(stat(page, 'Juego favorito')).toHaveText(stats.juego_favorito);
    const rows = profile(page).locator('.perfil-tabla tbody tr');
    await expect(rows).toHaveCount(sessions.length);
    for (const [i, s] of sessions.entries()) {
      await expect(rows.nth(i).locator('td')).toHaveText([
        /^\d{1,2}\/\d{1,2}$/,
        s.juego_nombre,
        String(s.aciertos),
        String(s.intentos),
        `${s.porcentaje}%`,
      ]);
    }
  });

  for (const [trend, text] of [
    ['mejorando', 'Mejorando'],
    ['empeorando', 'Necesita atención'],
    ['estable', 'Estable'],
  ]) {
    test(`Trend (${trend})`, async ({ page, api }) => {
      api.respond('GET', '/sesiones', { body: data.gameSessions() });
      api.respond('GET', '/alumnos/41/estadisticas', { body: data.stats({ tendencia: trend }) });
      await openStudents(page, api);

      await openProfile(page);

      await expect(profile(page).locator('.tendencia-badge')).toHaveText(new RegExp(`${text}$`));
    });
  }

  for (const trend of ['sin_datos', 'otro_valor']) {
    test(`Trend (${trend})`, async ({ page, api }) => {
      api.respond('GET', '/sesiones', { body: [] });
      api.respond('GET', '/alumnos/41/estadisticas', { body: data.stats({ tendencia: trend }) });
      await openStudents(page, api);

      await openProfile(page);

      await expect(stat(page, 'Sesiones totales')).toBeVisible();
      await expect(profile(page).locator('.tendencia-badge')).toHaveCount(0);
    });
  }

  for (const [variant, setup] of [
    [
      'sessions fail',
      (api) => {
        api.respond('GET', '/sesiones', { status: 500, body: { error: 'Fallo interno' } });
        api.respond('GET', '/alumnos/41/estadisticas', { body: data.stats() });
      },
    ],
    [
      'statistics fail',
      (api) => {
        api.respond('GET', '/sesiones', { body: data.gameSessions() });
        api.respond('GET', '/alumnos/41/estadisticas', { status: 500, body: { error: 'Fallo interno' } });
      },
    ],
  ]) {
    test(`Data unavailable (${variant})`, async ({ page, api }) => {
      setup(api);
      await openStudents(page, api);

      await openProfile(page);

      await expect(profile(page).getByText('Este alumno aún no tiene sesiones registradas.')).toBeVisible();
      await expect(profile(page).locator('.perfil-tabla')).toHaveCount(0);
      await expect(profile(page).locator('.perfil-stats')).toHaveCount(0);
    });
  }
});
