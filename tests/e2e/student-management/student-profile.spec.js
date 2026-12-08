const { test, expect } = require('../../support/test');
const { abrirAlumnos, tarjeta } = require('../../support/alumnos');
const datos = require('../../fixtures/datos');

const perfil = (page) => page.locator('#app-alumnos .perfil-panel');
const estadistica = (page, etiqueta) => perfil(page).locator('.perfil-stat').filter({ hasText: etiqueta }).locator('.perfil-stat-valor');

async function abrirPerfil(page, nombre = 'Lucía Pérez') {
  await tarjeta(page, nombre)
    .getByRole('button', { name: `Ver perfil de ${nombre}` })
    .click();
  await expect(perfil(page)).toBeVisible();
  await expect(perfil(page).getByText('Cargando sesiones...')).toHaveCount(0);
}

test.describe('Student profile', () => {
  test('Profile opened', async ({ page, api }) => {
    const sesiones = datos.sesionesJuego();
    const stats = datos.estadisticas();
    api.responder('GET', '/sesiones', { body: sesiones });
    api.responder('GET', '/alumnos/41/estadisticas', { body: stats });
    await abrirAlumnos(page, api);

    await abrirPerfil(page);

    const [pedidas] = api.recibidas('GET', '/sesiones');
    expect(pedidas.consulta).toEqual({ alumno_id: '41' });
    expect(api.recibidas('GET', '/alumnos/41/estadisticas')).toHaveLength(1);
    await expect(estadistica(page, 'Sesiones totales')).toHaveText(String(stats.sesiones_totales));
    await expect(estadistica(page, 'Esta semana')).toHaveText(String(stats.sesiones_semana));
    await expect(estadistica(page, 'Racha de días')).toHaveText(String(stats.racha_dias));
    await expect(estadistica(page, 'Juego favorito')).toHaveText(stats.juego_favorito);
    const filas = perfil(page).locator('.perfil-tabla tbody tr');
    await expect(filas).toHaveCount(sesiones.length);
    for (const [i, s] of sesiones.entries()) {
      await expect(filas.nth(i).locator('td')).toHaveText([
        /^\d{1,2}\/\d{1,2}$/,
        s.juego_nombre,
        String(s.aciertos),
        String(s.intentos),
        `${s.porcentaje}%`,
      ]);
    }
  });

  for (const [tendencia, texto] of [
    ['mejorando', 'Mejorando'],
    ['empeorando', 'Necesita atención'],
    ['estable', 'Estable'],
  ]) {
    test(`Trend (${tendencia})`, async ({ page, api }) => {
      api.responder('GET', '/sesiones', { body: datos.sesionesJuego() });
      api.responder('GET', '/alumnos/41/estadisticas', { body: datos.estadisticas({ tendencia }) });
      await abrirAlumnos(page, api);

      await abrirPerfil(page);

      await expect(perfil(page).locator('.tendencia-badge')).toHaveText(new RegExp(`${texto}$`));
    });
  }

  for (const tendencia of ['sin_datos', 'otro_valor']) {
    test(`Trend (${tendencia})`, async ({ page, api }) => {
      api.responder('GET', '/sesiones', { body: [] });
      api.responder('GET', '/alumnos/41/estadisticas', { body: datos.estadisticas({ tendencia }) });
      await abrirAlumnos(page, api);

      await abrirPerfil(page);

      await expect(estadistica(page, 'Sesiones totales')).toBeVisible();
      await expect(perfil(page).locator('.tendencia-badge')).toHaveCount(0);
    });
  }

  for (const [caso, preparar] of [
    [
      'sessions fail',
      (api) => {
        api.responder('GET', '/sesiones', { status: 500, body: { error: 'Fallo interno' } });
        api.responder('GET', '/alumnos/41/estadisticas', { body: datos.estadisticas() });
      },
    ],
    [
      'statistics fail',
      (api) => {
        api.responder('GET', '/sesiones', { body: datos.sesionesJuego() });
        api.responder('GET', '/alumnos/41/estadisticas', { status: 500, body: { error: 'Fallo interno' } });
      },
    ],
  ]) {
    test(`Data unavailable (${caso})`, async ({ page, api }) => {
      preparar(api);
      await abrirAlumnos(page, api);

      await abrirPerfil(page);

      await expect(perfil(page).getByText('Este alumno aún no tiene sesiones registradas.')).toBeVisible();
      await expect(perfil(page).locator('.perfil-tabla')).toHaveCount(0);
      await expect(perfil(page).locator('.perfil-stats')).toHaveCount(0);
    });
  }
});
