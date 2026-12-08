const { test, expect } = require('../../support/test');
const { openStudents, cards, names } = require('../../support/students');
const data = require('../../fixtures/data');

test.describe('Student list', () => {
  for (const role of ['profesor', 'tecnico']) {
    test(`Section opened (${role})`, async ({ page, api }) => {
      const { token } = await openStudents(page, api, role);

      const calls = api.received('GET', '/alumnos');
      expect(calls.at(-1).headers.authorization).toBe(`Bearer ${token}`);
      await expect(names(page)).toHaveText(data.students().map((a) => a.nombre));
    });
  }

  test('Search', async ({ page, api }) => {
    await openStudents(page, api);
    const searchBox = page.getByRole('searchbox', { name: 'Buscar alumnos' });

    for (const [text, expected] of [
      ['MARCOS', ['Marcos Gil']],
      ['difícil', ['Noa Ruiz']],
      ['primaria', ['Lucía Pérez', 'Marcos Gil']],
      ['nadie', []],
      ['', ['Lucía Pérez', 'Marcos Gil', 'Noa Ruiz']],
    ]) {
      await searchBox.fill(text);
      await expect(names(page)).toHaveText(expected);
    }
  });

  test('List unavailable', async ({ page, api }) => {
    await openStudents(page, api);
    api.respond('GET', '/alumnos', { status: 500, body: { error: 'Fallo interno' } });

    await page.locator('.menu-btn[href="#alumnos"]').click();

    await expect(page.locator('#app-alumnos > .form-error')).toHaveText('No se pudieron cargar los alumnos. ¿Estás logueado?');
    await expect(cards(page)).toHaveCount(0);
  });
});
