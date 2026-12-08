const { test, expect } = require('../../support/test');
const { openAnonymous, openWithSession, menu, mockPageLoad } = require('../../support/page');

const PASSWORD = 'Clave-nueva-de-prueba-1';
const SENT_MESSAGE = 'Si ese correo está registrado, recibirás un enlace en breve.';

test.describe('Password recovery', () => {
  for (const [variant, response] of [
    ['accepted', { body: { message: SENT_MESSAGE } }],
    ['rejected', { status: 500, body: { error: 'Fallo interno' } }],
  ]) {
    test(`Request for any email (${variant})`, async ({ page, api }) => {
      api.respond('POST', '/password/forgot', response);
      await openAnonymous(page, api);
      await menu(page, 'usuario').click();
      await page.locator('#show-forgot').click();

      await page.locator('#forgot-email').fill('quien-sea@example.test');
      await page.getByRole('button', { name: 'Enviar enlace' }).click();

      await expect(page.locator('#forgot-success')).toHaveText(SENT_MESSAGE);
      await expect(page.locator('#forgot-error')).toBeHidden();
      const [call] = api.received('POST', '/password/forgot');
      expect(call.body).toEqual({ email: 'quien-sea@example.test' });
    });
  }

  test('Opening the emailed link', async ({ page, api }) => {
    await openAnonymous(page, api, '/index.html?reset_token=token-del-correo');

    await expect(page.locator('#reset-form')).toBeVisible();
    await expect(page.locator('#inicio')).toBeHidden();
    expect(new URL(page.url()).search).toBe('');
  });

  test('Opening the emailed link (with a stored session)', async ({ page, api }) => {
    await openWithSession(page, api, 'profesor');
    mockPageLoad(api, 'profesor');

    await page.goto('/index.html?reset_token=token-del-correo');

    await expect(page.locator('#reset-form')).toBeVisible();
    await expect(page.locator('#inicio')).toBeHidden();
    expect(new URL(page.url()).search).toBe('');
  });

  test('New password accepted', async ({ page, api }) => {
    api.respond('POST', '/password/reset', { body: { message: 'Contraseña actualizada correctamente.' } });
    await page.clock.install();
    await openAnonymous(page, api, '/index.html?reset_token=token-del-correo');

    await page.locator('#reset-password').fill(PASSWORD);
    await page.locator('#reset-password-confirm').fill(PASSWORD);
    await page.getByRole('button', { name: 'Guardar nueva contraseña' }).click();

    await expect(page.locator('#reset-success')).toHaveText('Contraseña actualizada. Ya puedes iniciar sesión.');
    const [call] = api.received('POST', '/password/reset');
    expect(call.body).toEqual({ token: 'token-del-correo', password: PASSWORD });
    await expect(page.locator('#login-form')).toBeHidden();

    await page.clock.fastForward(1500);
    await expect(page.locator('#login-form')).toBeVisible();
    await expect(page.locator('#reset-form')).toBeHidden();
  });

  test('Link rejected', async ({ page, api }) => {
    api.respond('POST', '/password/reset', {
      status: 422,
      body: { error: 'El enlace ha expirado o no es válido.' },
    });
    await openAnonymous(page, api, '/index.html?reset_token=token-caducado');

    await page.locator('#reset-password').fill(PASSWORD);
    await page.locator('#reset-password-confirm').fill(PASSWORD);
    await page.getByRole('button', { name: 'Guardar nueva contraseña' }).click();

    await expect(page.locator('#reset-error')).toHaveText('El enlace ha expirado o no es válido.');
    await expect(page.locator('#reset-form')).toBeVisible();
  });
});
