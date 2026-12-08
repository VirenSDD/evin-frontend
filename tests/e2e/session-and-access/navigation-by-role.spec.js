const { test, expect } = require('../../support/test');
const { abrirAnonimo, abrirConSesion, menu } = require('../../support/pagina');

const RESTRINGIDAS = { dashboard: '#nav-dashboard-btn', alumnos: '#nav-alumnos-btn', admin: '#nav-admin-btn' };

async function esperarEntradas(page, visibles) {
  for (const [seccion, id] of Object.entries(RESTRINGIDAS)) {
    if (visibles.includes(seccion)) await expect(page.locator(id)).toBeVisible();
    else await expect(page.locator(id)).toBeHidden();
  }
}

test.describe('Navigation by role', () => {
  test('Anonymous visitor', async ({ page, api }) => {
    await abrirAnonimo(page, api);

    for (const seccion of ['inicio', 'juegos', 'faqs']) await expect(menu(page, seccion)).toBeVisible();
    await esperarEntradas(page, []);
  });

  test('Anonymous visitor opens the games', async ({ page, api }) => {
    await abrirAnonimo(page, api);

    await menu(page, 'juegos').click();

    await expect(page.locator('#login-form')).toBeVisible();
    await expect(page.locator('#juegos')).toBeHidden();
  });

  for (const rol of ['alumno', 'padre']) {
    test(`Student or family member (${rol})`, async ({ page, api }) => {
      await abrirConSesion(page, api, rol);

      await esperarEntradas(page, []);
      await menu(page, 'juegos').click();
      await expect(page.locator('#juegos')).toBeVisible();
      await expect(page.locator('#app-juegos .card-juego')).toHaveCount(6);
    });
  }

  test('Teacher', async ({ page, api }) => {
    await abrirConSesion(page, api, 'profesor');

    await esperarEntradas(page, ['dashboard', 'alumnos']);
  });

  test('Technician', async ({ page, api }) => {
    await abrirConSesion(page, api, 'tecnico');

    await esperarEntradas(page, ['dashboard', 'alumnos', 'admin']);
  });
});
