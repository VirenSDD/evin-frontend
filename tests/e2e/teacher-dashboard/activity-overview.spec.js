const { test, expect } = require('../../support/test');
const { abrirAnonimo, abrirConSesion, menu } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

const panel = (page) => page.locator('#app-dashboard');
const cifra = (page, etiqueta) => panel(page).locator('.dash-stat-card').filter({ hasText: etiqueta }).locator('.dash-stat-valor');
const bloque = (page, titulo) => panel(page).locator('.dash-panel').filter({ hasText: titulo });
const tendencia = (page, etiqueta) =>
  panel(page).locator('.dash-tendencia-item').filter({ hasText: etiqueta }).locator('.dash-tendencia-num');

async function abrirDashboard(page, api, respuesta, rol = 'profesor') {
  const sesion = await abrirConSesion(page, api, rol);
  if (respuesta) api.responder('GET', '/dashboard', respuesta);
  await menu(page, 'dashboard').click();
  await expect(page.locator('#dashboard')).toBeVisible();
  await expect(panel(page).getByText('Cargando datos...')).toHaveCount(0);
  return sesion;
}

test.describe('Activity overview', () => {
  for (const rol of ['profesor', 'tecnico']) {
    test(`Section opened (${rol})`, async ({ page, api }) => {
      const d = datos.dashboard();
      const { token } = await abrirDashboard(page, api, { body: d }, rol);

      expect(api.recibidas('GET', '/dashboard').at(-1).cabeceras.authorization).toBe(`Bearer ${token}`);
      await expect(cifra(page, 'Alumnos')).toHaveText(String(d.total_alumnos));
      await expect(cifra(page, 'Sesiones totales')).toHaveText(String(d.total_sesiones));
      await expect(cifra(page, 'Sesiones hoy')).toHaveText(String(d.sesiones_hoy));
      await expect(cifra(page, 'Esta semana')).toHaveText(String(d.sesiones_semana));
    });
  }

  test('Reopened', async ({ page, api }) => {
    await abrirDashboard(page, api);
    const antes = api.recibidas('GET', '/dashboard').length;

    await menu(page, 'inicio').click();
    await expect(page.locator('#inicio')).toBeVisible();
    await menu(page, 'dashboard').click();

    await expect.poll(() => api.recibidas('GET', '/dashboard').length).toBe(antes + 1);
  });

  test('Lists', async ({ page, api }) => {
    const d = datos.dashboard();
    await abrirDashboard(page, api, { body: d });

    await expect(bloque(page, 'Más activos esta semana').locator('.dash-ranking-nombre')).toHaveText(d.activos_semana.map((a) => a.nombre));
    await expect(bloque(page, 'Actividad reciente').locator('.dash-actividad-alumno')).toHaveText(
      d.actividad_reciente.map((s) => s.alumno),
    );
    await expect(bloque(page, 'Actividad reciente').locator('.dash-actividad-juego')).toHaveText(d.actividad_reciente.map((s) => s.juego));
    await expect(bloque(page, 'Juegos más practicados').locator('.dash-ranking-nombre')).toHaveText(d.juegos_populares.map((j) => j.juego));
    await expect(bloque(page, 'Alumnos sin sesiones').locator('.dash-atencion-nombre')).toHaveText(d.sin_sesiones.map((a) => a.nombre));
  });

  test('Trends', async ({ page, api }) => {
    await abrirDashboard(page, api, { body: datos.dashboard({ tendencias: { mejorando: 3, estable: 2, empeorando: 1 } }) });

    await expect(tendencia(page, 'Mejorando')).toHaveText('3');
    await expect(tendencia(page, 'Estable')).toHaveText('2');
    await expect(tendencia(page, 'Atención')).toHaveText('1');
  });

  test('Empty response', async ({ page, api }) => {
    await abrirDashboard(page, api, { body: {} });

    for (const etiqueta of ['Alumnos', 'Sesiones totales', 'Sesiones hoy', 'Esta semana']) {
      await expect(cifra(page, etiqueta)).toHaveText('0');
    }
    for (const etiqueta of ['Mejorando', 'Estable', 'Atención']) {
      await expect(tendencia(page, etiqueta)).toHaveText('0');
    }
    await expect(panel(page).locator('.dash-ranking-item, .dash-actividad-item, .dash-atencion-item')).toHaveCount(0);
  });

  test('Data unavailable', async ({ page, api }) => {
    await abrirDashboard(page, api, { status: 500, body: { error: 'Fallo interno' } });

    await expect(panel(page).locator('.form-error')).toHaveText('No se pudieron cargar los datos del dashboard.');
  });

  test('No session', async ({ page, api }) => {
    await abrirAnonimo(page, api);

    await expect(page.locator('#inicio')).toBeVisible();
    expect(api.recibidas('GET', '/dashboard')).toHaveLength(0);
  });
});
