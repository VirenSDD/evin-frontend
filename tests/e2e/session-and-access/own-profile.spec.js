const { test, expect } = require('../../support/test');
const { abrirConSesion, sesionGuardada } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

test.describe('Own profile', () => {
  let user;

  test.beforeEach(async ({ page, api }) => {
    ({ user } = await abrirConSesion(page, api, 'padre'));
    await page.locator('#nav-perfil-btn').click();
  });

  test('Open profile', async ({ page }) => {
    await expect(page.locator('#perfil-usuario-overlay')).toBeVisible();
    await expect(page.locator('#perfil-usuario-nombre-display')).toHaveText(user.nombre);
    await expect(page.locator('#perfil-usuario-email-display')).toHaveText(user.email);
    await expect(page.locator('#perfil-usuario-rol-display')).toHaveText('Familiar');
    await expect(page.locator('#perfil-nombre')).toHaveValue(user.nombre);
    await expect(page.locator('#perfil-email')).toHaveValue(user.email);
    for (const id of ['#perfil-pwd-actual', '#perfil-pwd-nueva', '#perfil-pwd-confirmar']) {
      await expect(page.locator(id)).toHaveValue('');
    }
  });

  test('Update name and email', async ({ page, api }) => {
    api.responder('PATCH', '/me', { body: datos.sesion('padre', { nombre: 'Fermín Nuevo', email: 'nuevo@example.test' }) });

    await page.locator('#perfil-nombre').fill('Fermín Nuevo');
    await page.locator('#perfil-email').fill('nuevo@example.test');
    await page.locator('#perfil-usuario-form').getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(page.locator('#perfil-success')).toHaveText('¡Perfil actualizado correctamente!');
    const [llamada] = api.recibidas('PATCH', '/me');
    expect(llamada.cuerpo).toEqual({ nombre: 'Fermín Nuevo', email: 'nuevo@example.test' });
    expect((await sesionGuardada(page)).user).toMatchObject({ nombre: 'Fermín Nuevo', email: 'nuevo@example.test' });
  });

  test('Change password', async ({ page, api }) => {
    api.responder('PATCH', '/me', { body: datos.sesion('padre') });

    await page.locator('#perfil-pwd-actual').fill('Clave-actual-1');
    await page.locator('#perfil-pwd-nueva').fill('clavenueva');
    await page.locator('#perfil-pwd-confirmar').fill('clavenueva');
    await page.locator('#perfil-usuario-form').getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(page.locator('#perfil-success')).toBeVisible();
    const [llamada] = api.recibidas('PATCH', '/me');
    expect(llamada.cuerpo).toEqual({
      nombre: user.nombre,
      email: user.email,
      password_actual: 'Clave-actual-1',
      password: 'clavenueva',
    });
  });

  test('New passwords do not match', async ({ page, api }) => {
    await page.locator('#perfil-pwd-actual').fill('Clave-actual-1');
    await page.locator('#perfil-pwd-nueva').fill('clavenueva');
    await page.locator('#perfil-pwd-confirmar').fill('claveotra');
    await page.locator('#perfil-usuario-form').getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(page.locator('#perfil-error')).toHaveText('Las contraseñas nuevas no coinciden.');
    expect(api.recibidas('PATCH', '/me')).toHaveLength(0);
  });
});
