const { test, expect } = require('../../support/test');
const { abrirAnonimo, menu, sesionGuardada } = require('../../support/pagina');
const datos = require('../../fixtures/datos');

const CLAVE = 'Clave-de-prueba-1';
const MENSAJE_CLAVE_DEBIL = 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, un número y un símbolo.';

async function rellenar(
  page,
  { nombre = 'Fermín Familiar', email = 'padre@example.test', clave = CLAVE, repetida = clave, rol = 'padre' } = {},
) {
  await page.locator('#register-name').fill(nombre);
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(clave);
  await page.locator('#register-password-confirm').fill(repetida);
  if (rol) await page.locator('#register-category').selectOption(rol);
}

const enviar = (page) => page.getByRole('button', { name: 'Crear cuenta' }).click();

test.describe('Sign-up', () => {
  test.beforeEach(async ({ page, api }) => {
    await abrirAnonimo(page, api);
    await menu(page, 'usuario').click();
    await page.locator('#show-register').click();
  });

  test('Sign-up as family member', async ({ page, api }) => {
    const respuesta = datos.sesion('padre');
    api.responder('POST', '/register', { status: 201, body: respuesta });

    await rellenar(page);
    await enviar(page);

    await expect(page.locator('#inicio')).toBeVisible();
    const [llamada] = api.recibidas('POST', '/register');
    expect(llamada.cuerpo).toMatchObject({ nombre: 'Fermín Familiar', email: 'padre@example.test', password: CLAVE, role: 'padre' });
    expect(await sesionGuardada(page)).toEqual(respuesta);
  });

  test('Roles offered', async ({ page }) => {
    const opciones = page.locator('#register-category option:not([value=""])');
    await expect(opciones).toHaveText(['Familiar / Padre', 'Alumno']);
  });

  test('Student requires a course', async ({ page, api }) => {
    await expect(page.locator('#alumno-extra')).toBeHidden();
    await rellenar(page, { rol: 'alumno' });
    await expect(page.locator('#alumno-extra')).toBeVisible();

    await enviar(page);

    await expect(page.locator('#register-error')).toHaveText('El curso es obligatorio para alumnos.');
    expect(api.recibidas('POST', '/register')).toHaveLength(0);
  });

  for (const [caso, clave] of [
    ['fewer than 8 characters', 'Ab1-xyz'],
    ['no uppercase letter', 'clave-de-prueba-1'],
    ['no digit', 'Clave-de-prueba'],
    ['no symbol', 'ClaveDePrueba1'],
  ]) {
    test(`Weak password (${caso})`, async ({ page, api }) => {
      await rellenar(page, { clave });
      await enviar(page);

      await expect(page.locator('#register-error')).toHaveText(MENSAJE_CLAVE_DEBIL);
      expect(api.recibidas('POST', '/register')).toHaveLength(0);
    });
  }

  test('Passwords do not match', async ({ page, api }) => {
    await rellenar(page, { repetida: 'Clave-de-prueba-2' });
    await enviar(page);

    await expect(page.locator('#register-error')).toHaveText('Las contraseñas no coinciden.');
    expect(api.recibidas('POST', '/register')).toHaveLength(0);
  });

  test('Password strength indicator', async ({ page }) => {
    const etiqueta = page.locator('#password-strength-label');
    for (const [clave, texto] of [
      ['abcdefgh', 'Débil'],
      ['A', 'Débil'],
      ['Abcdefgh', 'Regular'],
      ['Abcdefg1', 'Buena'],
      ['Abcdef-1', 'Fuerte'],
      // Una contraseña que no cumple ninguna regla no muestra etiqueta.
      ['abc', ''],
      ['', ''],
    ]) {
      await page.locator('#register-password').fill(clave);
      await expect(etiqueta).toHaveText(texto);
    }
  });

  test('Error from the API', async ({ page, api }) => {
    api.responder('POST', '/register', {
      status: 422,
      body: { errors: ['Email ya está en uso', 'Nombre es demasiado corto'] },
    });

    await rellenar(page);
    await enviar(page);

    await expect(page.locator('#register-error')).toHaveText('Email ya está en uso, Nombre es demasiado corto');
    await expect(page.locator('#register-form')).toBeVisible();
    expect(await sesionGuardada(page)).toEqual({ token: null, user: null });
  });
});
