const { test, expect } = require('../../support/test');
const { abrirConSesion, menu } = require('../../support/pagina');
const { atenderAvisos } = require('../../support/alumnos');
const datos = require('../../fixtures/datos');

const fila = (page, nombre) => page.locator('#app-admin .admin-tabla tbody tr').filter({ hasText: nombre });

test.describe('Role change', () => {
  const familiar = datos.usuario('padre');

  test.beforeEach(async ({ page, api }) => {
    await abrirConSesion(page, api, 'tecnico');
    await menu(page, 'admin').click();
    await expect(fila(page, familiar.nombre)).toBeVisible();
  });

  test('Confirmed', async ({ page, api }) => {
    api.responder('PATCH', '/users/3', { body: { ...familiar, rol: 'profesor' } });
    const avisos = atenderAvisos(page, true);

    await fila(page, familiar.nombre).locator('select').selectOption('profesor');

    await expect(page.locator('#app-admin .form-success')).toHaveText(`Rol de ${familiar.nombre} actualizado a "Profesor".`);
    expect(avisos).toEqual([{ tipo: 'confirm', mensaje: `¿Cambiar el rol de ${familiar.nombre} a "Profesor"?` }]);
    const [llamada] = api.recibidas('PATCH', '/users/3');
    expect(llamada.cuerpo).toEqual({ rol: 'profesor' });
    await expect(fila(page, familiar.nombre).locator('.user-role-badge')).toHaveText('Profesor');
    await expect(fila(page, familiar.nombre).locator('select')).toHaveValue('profesor');
  });

  test('Cancelled', async ({ page, api }) => {
    const avisos = atenderAvisos(page, false);

    await fila(page, familiar.nombre).locator('select').selectOption('profesor');

    await expect.poll(() => avisos.length).toBe(1);
    expect(api.recibidas('PATCH', /^\/users\//)).toHaveLength(0);
    await expect(fila(page, familiar.nombre).locator('.user-role-badge')).toHaveText('Familiar');
    // El desplegable se queda mostrando el rol descartado; la cuenta no cambia.
    await expect(fila(page, familiar.nombre).locator('select')).toHaveValue('profesor');
  });

  test('Same role', async ({ page, api }) => {
    const avisos = atenderAvisos(page, true);

    await fila(page, familiar.nombre).locator('select').selectOption('padre');

    await expect(fila(page, familiar.nombre).locator('.user-role-badge')).toHaveText('Familiar');
    expect(avisos).toEqual([]);
    expect(api.recibidas('PATCH', /^\/users\//)).toHaveLength(0);
  });

  test('Error from the API', async ({ page, api }) => {
    api.responder('PATCH', '/users/3', {
      status: 422,
      body: { error: 'Rol no válido. Roles permitidos: alumno, padre, profesor, tecnico' },
    });
    atenderAvisos(page, true);

    await fila(page, familiar.nombre).locator('select').selectOption('profesor');

    await expect(page.locator('#app-admin .form-error')).toHaveText('Rol no válido. Roles permitidos: alumno, padre, profesor, tecnico');
    // Mientras se muestra el error la tabla de cuentas no se ve.
    await expect(page.locator('#app-admin .admin-tabla')).toHaveCount(0);

    // Al volver a abrir la sección la cuenta sigue con su rol.
    await menu(page, 'admin').click();
    await expect(fila(page, familiar.nombre).locator('.user-role-badge')).toHaveText('Familiar');
    await expect(page.locator('#app-admin .form-error')).toHaveCount(0);
  });
});
