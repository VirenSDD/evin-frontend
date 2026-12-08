const { test, expect } = require('../../support/test');
const { openWithSession, menu, storedSession } = require('../../support/page');

test.describe('Expired session', () => {
  test('Token rejected', async ({ page, api }) => {
    await openWithSession(page, api, 'profesor');
    api.respond('GET', '/alumnos', { status: 401, body: { error: 'Token inválido' } });

    await menu(page, 'alumnos').click();

    await expect(page.locator('#modal')).toBeVisible();
    await expect(page.locator('#modalTitle')).toHaveText('Sesión expirada');
    expect(await storedSession(page)).toEqual({ token: null, user: null });
    await expect(page.locator('#usuario')).toBeVisible();
    await expect(page.locator('#nav-login-btn')).toBeVisible();
    await expect(page.locator('#nav-perfil-btn')).toBeHidden();
  });
});
