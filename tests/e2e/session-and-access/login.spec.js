const { test, expect } = require('../../support/test');
const { openAnonymous, menu, storedSession } = require('../../support/page');
const data = require('../../fixtures/data');

test.describe('Login', () => {
  test.beforeEach(async ({ page, api }) => {
    await openAnonymous(page, api);
    await menu(page, 'usuario').click();
  });

  test('Valid credentials', async ({ page, api }) => {
    const response = data.session('padre');
    api.respond('POST', '/login', { body: response });

    await page.locator('#login-email').fill('padre@example.test');
    await page.locator('#login-password').fill('Clave-de-prueba-1');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('#inicio')).toBeVisible();
    const [call] = api.received('POST', '/login');
    expect(call.body).toEqual({ email: 'padre@example.test', password: 'Clave-de-prueba-1' });
    expect(await storedSession(page)).toEqual(response);
    await expect(page.locator('#nav-login-btn')).toBeHidden();
    await expect(page.locator('#nav-perfil-btn')).toBeVisible();
    await expect(page.locator('#nav-perfil-btn')).toHaveText(/Mi perfil/);
    await expect(page.locator('#user-name')).toHaveText(response.user.nombre);
    await expect(page.locator('#user-role')).toHaveText('Familiar');
  });

  test('Rejected credentials', async ({ page, api }) => {
    api.respond('POST', '/login', { status: 401, body: { error: 'Email o contraseña incorrectos' } });

    await page.locator('#login-email').fill('padre@example.test');
    await page.locator('#login-password').fill('otra-clave');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('#login-error')).toHaveText('Correo o contraseña incorrectos. Inténtalo de nuevo.');
    await expect(page.locator('#login-form')).toBeVisible();
    expect(await storedSession(page)).toEqual({ token: null, user: null });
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

    expect(api.received('POST', '/login')).toHaveLength(0);
  });
});
