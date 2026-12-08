const { test, expect } = require('../../support/test');
const { abrirAnonimo, abrirConSesion, menu, simularCarga } = require('../../support/pagina');

const CLAVE = 'Clave-nueva-de-prueba-1';
const MENSAJE_ENVIADO = 'Si ese correo está registrado, recibirás un enlace en breve.';

test.describe('Password recovery', () => {
  for (const [caso, respuesta] of [
    ['accepted', { body: { message: MENSAJE_ENVIADO } }],
    ['rejected', { status: 500, body: { error: 'Fallo interno' } }],
  ]) {
    test(`Request for any email (${caso})`, async ({ page, api }) => {
      api.responder('POST', '/password/forgot', respuesta);
      await abrirAnonimo(page, api);
      await menu(page, 'usuario').click();
      await page.locator('#show-forgot').click();

      await page.locator('#forgot-email').fill('quien-sea@example.test');
      await page.getByRole('button', { name: 'Enviar enlace' }).click();

      await expect(page.locator('#forgot-success')).toHaveText(MENSAJE_ENVIADO);
      await expect(page.locator('#forgot-error')).toBeHidden();
      const [llamada] = api.recibidas('POST', '/password/forgot');
      expect(llamada.cuerpo).toEqual({ email: 'quien-sea@example.test' });
    });
  }

  test('Opening the emailed link', async ({ page, api }) => {
    await abrirAnonimo(page, api, '/index.html?reset_token=token-del-correo');

    await expect(page.locator('#reset-form')).toBeVisible();
    await expect(page.locator('#inicio')).toBeHidden();
    expect(new URL(page.url()).search).toBe('');
  });

  test('Opening the emailed link (with a stored session)', async ({ page, api }) => {
    await abrirConSesion(page, api, 'profesor');
    simularCarga(api, 'profesor');

    await page.goto('/index.html?reset_token=token-del-correo');

    await expect(page.locator('#reset-form')).toBeVisible();
    await expect(page.locator('#inicio')).toBeHidden();
    expect(new URL(page.url()).search).toBe('');
  });

  test('New password accepted', async ({ page, api }) => {
    api.responder('POST', '/password/reset', { body: { message: 'Contraseña actualizada correctamente.' } });
    await page.clock.install();
    await abrirAnonimo(page, api, '/index.html?reset_token=token-del-correo');

    await page.locator('#reset-password').fill(CLAVE);
    await page.locator('#reset-password-confirm').fill(CLAVE);
    await page.getByRole('button', { name: 'Guardar nueva contraseña' }).click();

    await expect(page.locator('#reset-success')).toHaveText('Contraseña actualizada. Ya puedes iniciar sesión.');
    const [llamada] = api.recibidas('POST', '/password/reset');
    expect(llamada.cuerpo).toEqual({ token: 'token-del-correo', password: CLAVE });
    await expect(page.locator('#login-form')).toBeHidden();

    await page.clock.fastForward(1500);
    await expect(page.locator('#login-form')).toBeVisible();
    await expect(page.locator('#reset-form')).toBeHidden();
  });

  test('Link rejected', async ({ page, api }) => {
    api.responder('POST', '/password/reset', {
      status: 422,
      body: { error: 'El enlace ha expirado o no es válido.' },
    });
    await abrirAnonimo(page, api, '/index.html?reset_token=token-caducado');

    await page.locator('#reset-password').fill(CLAVE);
    await page.locator('#reset-password-confirm').fill(CLAVE);
    await page.getByRole('button', { name: 'Guardar nueva contraseña' }).click();

    await expect(page.locator('#reset-error')).toHaveText('El enlace ha expirado o no es válido.');
    await expect(page.locator('#reset-form')).toBeVisible();
  });
});
