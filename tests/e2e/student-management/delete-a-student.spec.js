const { test, expect } = require('../../support/test');
const { openStudents, card, names, handleDialogs } = require('../../support/students');

test.describe('Delete a student', () => {
  test('Confirmed', async ({ page, api }) => {
    api.respond('DELETE', '/alumnos/42', { body: { message: 'Alumno y cuenta eliminados correctamente' } });
    await openStudents(page, api);
    const dialogs = handleDialogs(page, true);

    await card(page, 'Marcos Gil').getByRole('button', { name: 'Eliminar' }).click();

    await expect(names(page)).toHaveText(['Lucía Pérez', 'Noa Ruiz']);
    expect(dialogs).toEqual([{ type: 'confirm', message: '¿Seguro que quieres eliminar a Marcos Gil?' }]);
    expect(api.received('DELETE', '/alumnos/42')).toHaveLength(1);
  });

  test('Cancelled', async ({ page, api }) => {
    await openStudents(page, api);
    const dialogs = handleDialogs(page, false);

    await card(page, 'Marcos Gil').getByRole('button', { name: 'Eliminar' }).click();

    await expect.poll(() => dialogs.length).toBe(1);
    await expect(names(page)).toHaveText(['Lucía Pérez', 'Marcos Gil', 'Noa Ruiz']);
    expect(api.received('DELETE', /^\/alumnos\//)).toHaveLength(0);
  });
});
