const { test, expect } = require('../../support/test');
const { abrirAnonimo, menu, sesionGuardada } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

test.describe('Login', () => {
  test.beforeEach(async ({ page, api }) => {
    await abrirAnonimo(page, api);
    await menu(page, 'usuario').click();
  });

  test('Valid credentials', async ({ page, api }) => {
    const respuesta = datos.sesion('padre');
    api.responder('POST', '/login', { body: respuesta });

    await page.locator('#login-email').fill('padre@example.test');
    await page.locator('#login-password').fill('Clave-de-prueba-1');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('#inicio')).toBeVisible();
    const [llamada] = api.recibidas('POST', '/login');
    expect(llamada.cuerpo).toEqual({ email: 'padre@example.test', password: 'Clave-de-prueba-1' });
    expect(await sesionGuardada(page)).toEqual(respuesta);
    await expect(page.locator('#nav-login-btn')).toBeHidden();
    await expect(page.locator('#nav-perfil-btn')).toBeVisible();
    await expect(page.locator('#nav-perfil-btn')).toHaveText(/Mi perfil/);
    await expect(page.locator('#user-name')).toHaveText(respuesta.user.nombre);
    await expect(page.locator('#user-role')).toHaveText('Familiar');
  });

  test('Rejected credentials', async ({ page, api }) => {
    api.responder('POST', '/login', { status: 401, body: { error: 'Email o contraseña incorrectos' } });

    await page.locator('#login-email').fill('padre@example.test');
    await page.locator('#login-password').fill('otra-clave');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('#login-error')).toHaveText('Correo o contraseña incorrectos. Inténtalo de nuevo.');
    await expect(page.locator('#login-form')).toBeVisible();
    expect(await sesionGuardada(page)).toEqual({ token: null, user: null });
  });

  test('Empty fields', async ({ page, api }) => {
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('#login-error')).toBeVisible();

    await page.locator('#login-email').fill('padre@example.test');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('#login-error')).toBeVisible();

    await page.locator('#login-email').fill('');
    await page.locator('#login-password').fill('Clave-de-prueba-1');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('#login-error')).toBeVisible();

    expect(api.recibidas('POST', '/login')).toHaveLength(0);
  });
});
