const { test, expect } = require('../../support/test');
const { abrirConSesion } = require('../../support/pagina');

test.describe('Restored session', () => {
  test('Reload while logged in', async ({ page, api }) => {
    const { user } = await abrirConSesion(page, api, 'profesor');

    await expect(page.locator('#nav-perfil-btn')).toBeVisible();
    await expect(page.locator('#nav-login-btn')).toBeHidden();
    await expect(page.locator('#user-name')).toHaveText(user.nombre);
    await expect(page.locator('#nav-dashboard-btn')).toBeVisible();
    await expect(page.locator('#nav-alumnos-btn')).toBeVisible();
    await expect(page.locator('#nav-admin-btn')).toBeHidden();

    await page.reload();

    await expect(page.locator('#nav-perfil-btn')).toBeVisible();
    await expect(page.locator('#nav-dashboard-btn')).toBeVisible();
    expect(api.recibidas('POST', '/login')).toHaveLength(0);
    expect(api.recibidas('GET', '/me')).toHaveLength(0);
  });
});
