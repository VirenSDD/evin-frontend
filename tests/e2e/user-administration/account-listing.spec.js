const { test, expect } = require('../../support/test');
const { openWithSession, menu } = require('../../support/page');
const data = require('../../fixtures/data');

const rows = (page) => page.locator('#app-admin .admin-tabla tbody tr');

async function openAdmin(page, api, response) {
  const session = await openWithSession(page, api, 'tecnico');
  if (response) api.respond('GET', '/users', response);
  await menu(page, 'admin').click();
  await expect(page.locator('#admin')).toBeVisible();
  await expect(page.locator('#app-admin').getByText('Cargando usuarios...')).toHaveCount(0);
  return session;
}

test.describe('Account listing', () => {
  test('Section opened', async ({ page, api }) => {
    const { token } = await openAdmin(page, api);

    expect(api.received('GET', '/users').at(-1).headers.authorization).toBe(`Bearer ${token}`);
    const accounts = data.accounts();
    await expect(rows(page)).toHaveCount(accounts.length);
    for (const [i, c] of accounts.entries()) {
      await expect(rows(page).nth(i).locator('td').nth(0)).toHaveText(c.nombre);
      await expect(rows(page).nth(i).locator('td').nth(1)).toHaveText(c.email);
      await expect(rows(page).nth(i).locator('.user-role-badge')).toHaveText(data.ROLE_LABEL[c.rol]);
    }
  });

  test('Search', async ({ page, api }) => {
    await openAdmin(page, api);
    const searchBox = page.locator('#app-admin .admin-buscador');

    await searchBox.fill('PAULA');
    await expect(rows(page).locator('td:first-child')).toHaveText(['Paula Profesora']);

    await searchBox.fill('alumno@example');
    await expect(rows(page).locator('td:first-child')).toHaveText(['Alba Alumna']);

    await searchBox.fill('nadie');
    await expect(rows(page)).toHaveText(['No se han encontrado usuarios.']);
  });

  test('List unavailable', async ({ page, api }) => {
    await openAdmin(page, api, { status: 403, body: { error: 'No autorizado' } });

    await expect(page.locator('#app-admin .form-error')).toHaveText('No autorizado');
    await expect(page.locator('#app-admin .admin-tabla')).toHaveCount(0);
  });
});
