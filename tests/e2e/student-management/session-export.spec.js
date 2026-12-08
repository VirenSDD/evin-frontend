const fs = require('node:fs/promises');
const { test, expect } = require('../../support/test');
const { openStudents, card, handleDialogs } = require('../../support/students');
const data = require('../../fixtures/data');

async function openProfile(page, api, sessions) {
  api.respond('GET', '/sesiones', { body: sessions });
  api.respond('GET', '/alumnos/41/estadisticas', { body: data.stats() });
  await openStudents(page, api);
  await card(page, 'Lucía Pérez').getByRole('button', { name: 'Ver perfil de Lucía Pérez' }).click();
  await expect(page.locator('#app-alumnos .perfil-panel').getByText('Cargando sesiones...')).toHaveCount(0);
}

test.describe('Session export', () => {
  test('Export', async ({ page, api }) => {
    const sessions = data.gameSessions();
    await openProfile(page, api, sessions);

    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar CSV' }).click()]);

    expect(download.suggestedFilename()).toBe('EVIN_Lucía_Pérez_sesiones.csv');
    const content = await fs.readFile(await download.path(), 'utf8');
    expect(content.split('\n')).toEqual([
      'Fecha,Juego,Aciertos,Intentos',
      ...sessions.map((s) => `${s.fecha},${s.juego_nombre},${s.aciertos},${s.intentos}`),
    ]);
  });

  test('Nothing to export', async ({ page, api }) => {
    await openProfile(page, api, []);
    const dialogs = handleDialogs(page);
    let downloads = 0;
    page.on('download', () => downloads++);

    await page.getByRole('button', { name: 'Exportar CSV' }).click();

    await expect.poll(() => dialogs).toEqual([{ type: 'alert', message: 'Este alumno no tiene sesiones registradas.' }]);
    expect(downloads).toBe(0);
  });
});
