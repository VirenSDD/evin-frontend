const fs = require('node:fs/promises');
const { test, expect } = require('../../support/test');
const { abrirAlumnos, tarjeta, atenderAvisos } = require('../../support/alumnos');
const datos = require('../../fixtures/datos');

async function abrirPerfil(page, api, sesiones) {
  api.responder('GET', '/sesiones', { body: sesiones });
  api.responder('GET', '/alumnos/41/estadisticas', { body: datos.estadisticas() });
  await abrirAlumnos(page, api);
  await tarjeta(page, 'Lucía Pérez').getByRole('button', { name: 'Ver perfil de Lucía Pérez' }).click();
  await expect(page.locator('#app-alumnos .perfil-panel').getByText('Cargando sesiones...')).toHaveCount(0);
}

test.describe('Session export', () => {
  test('Export', async ({ page, api }) => {
    const sesiones = datos.sesionesJuego();
    await abrirPerfil(page, api, sesiones);

    const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar CSV' }).click()]);

    expect(descarga.suggestedFilename()).toBe('EVIN_Lucía_Pérez_sesiones.csv');
    const contenido = await fs.readFile(await descarga.path(), 'utf8');
    expect(contenido.split('\n')).toEqual([
      'Fecha,Juego,Aciertos,Intentos',
      ...sesiones.map((s) => `${s.fecha},${s.juego_nombre},${s.aciertos},${s.intentos}`),
    ]);
  });

  test('Nothing to export', async ({ page, api }) => {
    await abrirPerfil(page, api, []);
    const avisos = atenderAvisos(page);
    let descargas = 0;
    page.on('download', () => descargas++);

    await page.getByRole('button', { name: 'Exportar CSV' }).click();

    await expect.poll(() => avisos).toEqual([{ tipo: 'alert', mensaje: 'Este alumno no tiene sesiones registradas.' }]);
    expect(descargas).toBe(0);
  });
});
