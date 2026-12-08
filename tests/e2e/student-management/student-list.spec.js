const { test, expect } = require('../../support/test');
const { abrirAlumnos, tarjetas, nombres } = require('../../support/alumnos');
const datos = require('../../fixtures/datos');

test.describe('Student list', () => {
  for (const rol of ['profesor', 'tecnico']) {
    test(`Section opened (${rol})`, async ({ page, api }) => {
      const { token } = await abrirAlumnos(page, api, rol);

      const llamadas = api.recibidas('GET', '/alumnos');
      expect(llamadas.at(-1).cabeceras.authorization).toBe(`Bearer ${token}`);
      await expect(nombres(page)).toHaveText(datos.alumnos().map((a) => a.nombre));
    });
  }

  test('Search', async ({ page, api }) => {
    await abrirAlumnos(page, api);
    const buscador = page.getByRole('searchbox', { name: 'Buscar alumnos' });

    for (const [texto, esperados] of [
      ['MARCOS', ['Marcos Gil']],
      ['difícil', ['Noa Ruiz']],
      ['primaria', ['Lucía Pérez', 'Marcos Gil']],
      ['nadie', []],
      ['', ['Lucía Pérez', 'Marcos Gil', 'Noa Ruiz']],
    ]) {
      await buscador.fill(texto);
      await expect(nombres(page)).toHaveText(esperados);
    }
  });

  test('List unavailable', async ({ page, api }) => {
    await abrirAlumnos(page, api);
    api.responder('GET', '/alumnos', { status: 500, body: { error: 'Fallo interno' } });

    await page.locator('.menu-btn[href="#alumnos"]').click();

    await expect(page.locator('#app-alumnos > .form-error')).toHaveText('No se pudieron cargar los alumnos. ¿Estás logueado?');
    await expect(tarjetas(page)).toHaveCount(0);
  });
});
