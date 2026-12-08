const { test, expect } = require('../../support/test');
const { openWithSession, storedSession } = require('../../support/page');

test.describe('Logout', () => {
  test('Logout', async ({ page, api }) => {
    await openWithSession(page, api, 'tecnico');
    await expect(page.locator('#nav-admin-btn')).toBeVisible();

    await page.locator('#nav-perfil-btn').click();
    await page.locator('#perfil-usuario-logout').click();

    expect(await storedSession(page)).toEqual({ token: null, user: null });
    await expect(page.locator('#inicio')).toBeVisible();
    await expect(page.locator('#nav-login-btn')).toBeVisible();
    await expect(page.locator('#nav-perfil-btn')).toBeHidden();
    for (const id of ['#nav-dashboard-btn', '#nav-alumnos-btn', '#nav-admin-btn']) {
      await expect(page.locator(id)).toBeHidden();
    }
  });
});
