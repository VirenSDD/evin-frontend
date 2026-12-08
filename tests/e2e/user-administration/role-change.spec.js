const { test, expect } = require('../../support/test');
const { openWithSession, menu } = require('../../support/page');
const { handleDialogs } = require('../../support/students');
const data = require('../../fixtures/data');

const row = (page, name) => page.locator('#app-admin .admin-tabla tbody tr').filter({ hasText: name });

test.describe('Role change', () => {
  const familyUser = data.user('padre');

  test.beforeEach(async ({ page, api }) => {
    await openWithSession(page, api, 'tecnico');
    await menu(page, 'admin').click();
    await expect(row(page, familyUser.nombre)).toBeVisible();
  });

  test('Confirmed', async ({ page, api }) => {
    api.respond('PATCH', '/users/3', { body: { ...familyUser, rol: 'profesor' } });
    const dialogs = handleDialogs(page, true);

    await row(page, familyUser.nombre).locator('select').selectOption('profesor');

    await expect(page.locator('#app-admin .form-success')).toHaveText(`Rol de ${familyUser.nombre} actualizado a "Profesor".`);
    expect(dialogs).toEqual([{ type: 'confirm', message: `¿Cambiar el rol de ${familyUser.nombre} a "Profesor"?` }]);
    const [call] = api.received('PATCH', '/users/3');
    expect(call.body).toEqual({ rol: 'profesor' });
    await expect(row(page, familyUser.nombre).locator('.user-role-badge')).toHaveText('Profesor');
    await expect(row(page, familyUser.nombre).locator('select')).toHaveValue('profesor');
  });

  test('Cancelled', async ({ page, api }) => {
    const dialogs = handleDialogs(page, false);

    await row(page, familyUser.nombre).locator('select').selectOption('profesor');

    await expect.poll(() => dialogs.length).toBe(1);
    expect(api.received('PATCH', /^\/users\//)).toHaveLength(0);
    await expect(row(page, familyUser.nombre).locator('.user-role-badge')).toHaveText('Familiar');
    // The selector keeps showing the dismissed role; the account does not change.
    await expect(row(page, familyUser.nombre).locator('select')).toHaveValue('profesor');
  });

  test('Same role', async ({ page, api }) => {
    const dialogs = handleDialogs(page, true);

    await row(page, familyUser.nombre).locator('select').selectOption('padre');

    await expect(row(page, familyUser.nombre).locator('.user-role-badge')).toHaveText('Familiar');
    expect(dialogs).toEqual([]);
    expect(api.received('PATCH', /^\/users\//)).toHaveLength(0);
  });

  test('Error from the API', async ({ page, api }) => {
    api.respond('PATCH', '/users/3', {
      status: 422,
      body: { error: 'Rol no válido. Roles permitidos: alumno, padre, profesor, tecnico' },
    });
    handleDialogs(page, true);

    await row(page, familyUser.nombre).locator('select').selectOption('profesor');

    await expect(page.locator('#app-admin .form-error')).toHaveText('Rol no válido. Roles permitidos: alumno, padre, profesor, tecnico');
    // While the error is shown the accounts table is not visible.
    await expect(page.locator('#app-admin .admin-tabla')).toHaveCount(0);

    // When the section is opened again the account still has its role.
    await menu(page, 'admin').click();
    await expect(row(page, familyUser.nombre).locator('.user-role-badge')).toHaveText('Familiar');
    await expect(page.locator('#app-admin .form-error')).toHaveCount(0);
  });
});
