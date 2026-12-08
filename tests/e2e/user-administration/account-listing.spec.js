const { test, expect } = require('../../support/test');
const { abrirConSesion, menu } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

const filas = (page) => page.locator('#app-admin .admin-tabla tbody tr');

async function abrirAdmin(page, api, respuesta) {
  const sesion = await abrirConSesion(page, api, 'tecnico');
  if (respuesta) api.responder('GET', '/users', respuesta);
  await menu(page, 'admin').click();
  await expect(page.locator('#admin')).toBeVisible();
  await expect(page.locator('#app-admin').getByText('Cargando usuarios...')).toHaveCount(0);
  return sesion;
}

test.describe('Account listing', () => {
  test('Section opened', async ({ page, api }) => {
    const { token } = await abrirAdmin(page, api);

    expect(api.recibidas('GET', '/users').at(-1).cabeceras.authorization).toBe(`Bearer ${token}`);
    const cuentas = datos.cuentas();
    await expect(filas(page)).toHaveCount(cuentas.length);
    for (const [i, c] of cuentas.entries()) {
      await expect(filas(page).nth(i).locator('td').nth(0)).toHaveText(c.nombre);
      await expect(filas(page).nth(i).locator('td').nth(1)).toHaveText(c.email);
      await expect(filas(page).nth(i).locator('.user-role-badge')).toHaveText(datos.ETIQUETA_ROL[c.rol]);
    }
  });

  test('Search', async ({ page, api }) => {
    await abrirAdmin(page, api);
    const buscador = page.locator('#app-admin .admin-buscador');

    await buscador.fill('PAULA');
    await expect(filas(page).locator('td:first-child')).toHaveText(['Paula Profesora']);

    await buscador.fill('alumno@example');
    await expect(filas(page).locator('td:first-child')).toHaveText(['Alba Alumna']);

    await buscador.fill('nadie');
    await expect(filas(page)).toHaveText(['No se han encontrado usuarios.']);
  });

  test('List unavailable', async ({ page, api }) => {
    await abrirAdmin(page, api, { status: 403, body: { error: 'No autorizado' } });

    await expect(page.locator('#app-admin .form-error')).toHaveText('No autorizado');
    await expect(page.locator('#app-admin .admin-tabla')).toHaveCount(0);
  });
});
