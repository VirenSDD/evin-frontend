const { test, expect } = require('../../support/test');
const { abrirAlumnos, tarjeta, nombres, atenderAvisos } = require('../../support/alumnos');

test.describe('Delete a student', () => {
  test('Confirmed', async ({ page, api }) => {
    api.responder('DELETE', '/alumnos/42', { body: { message: 'Alumno y cuenta eliminados correctamente' } });
    await abrirAlumnos(page, api);
    const avisos = atenderAvisos(page, true);

    await tarjeta(page, 'Marcos Gil').getByRole('button', { name: 'Eliminar' }).click();

    await expect(nombres(page)).toHaveText(['Lucía Pérez', 'Noa Ruiz']);
    expect(avisos).toEqual([{ tipo: 'confirm', mensaje: '¿Seguro que quieres eliminar a Marcos Gil?' }]);
    expect(api.recibidas('DELETE', '/alumnos/42')).toHaveLength(1);
  });

  test('Cancelled', async ({ page, api }) => {
    await abrirAlumnos(page, api);
    const avisos = atenderAvisos(page, false);

    await tarjeta(page, 'Marcos Gil').getByRole('button', { name: 'Eliminar' }).click();

    await expect.poll(() => avisos.length).toBe(1);
    await expect(nombres(page)).toHaveText(['Lucía Pérez', 'Marcos Gil', 'Noa Ruiz']);
    expect(api.recibidas('DELETE', /^\/alumnos\//)).toHaveLength(0);
  });
});
