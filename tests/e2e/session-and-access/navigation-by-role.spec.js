const { test, expect } = require('../../support/test');
const { openAnonymous, openWithSession, menu } = require('../../support/page');

const RESTRICTED = { dashboard: '#nav-dashboard-btn', alumnos: '#nav-alumnos-btn', admin: '#nav-admin-btn' };

async function expectEntries(page, visible) {
  for (const [section, id] of Object.entries(RESTRICTED)) {
    if (visible.includes(section)) await expect(page.locator(id)).toBeVisible();
    else await expect(page.locator(id)).toBeHidden();
  }
}

test.describe('Navigation by role', () => {
  test('Anonymous visitor', async ({ page, api }) => {
    await openAnonymous(page, api);

    for (const section of ['inicio', 'juegos', 'faqs']) await expect(menu(page, section)).toBeVisible();
    await expectEntries(page, []);
  });

  test('Anonymous visitor opens the games', async ({ page, api }) => {
    await openAnonymous(page, api);

    await menu(page, 'juegos').click();

    await expect(page.locator('#login-form')).toBeVisible();
    await expect(page.locator('#juegos')).toBeHidden();
  });

  for (const role of ['alumno', 'padre']) {
    test(`Student or family member (${role})`, async ({ page, api }) => {
      await openWithSession(page, api, role);

      await expectEntries(page, []);
      await menu(page, 'juegos').click();
      await expect(page.locator('#juegos')).toBeVisible();
      await expect(page.locator('#app-juegos .card-juego')).toHaveCount(6);
    });
  }

  test('Teacher', async ({ page, api }) => {
    await openWithSession(page, api, 'profesor');

    await expectEntries(page, ['dashboard', 'alumnos']);
  });

  test('Technician', async ({ page, api }) => {
    await openWithSession(page, api, 'tecnico');

    await expectEntries(page, ['dashboard', 'alumnos', 'admin']);
  });
});
