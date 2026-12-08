const { test, expect } = require('../../support/test');
const { openAnonymous, menu, storedSession } = require('../../support/page');
const data = require('../../fixtures/data');

const PASSWORD = 'Clave-de-prueba-1';
const WEAK_PASSWORD_MESSAGE = 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, un número y un símbolo.';

async function fillForm(
  page,
  { name = 'Fermín Familiar', email = 'padre@example.test', password = PASSWORD, repeated = password, role = 'padre' } = {},
) {
  await page.locator('#register-name').fill(name);
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(password);
  await page.locator('#register-password-confirm').fill(repeated);
  if (role) await page.locator('#register-category').selectOption(role);
}

const submit = (page) => page.getByRole('button', { name: 'Crear cuenta' }).click();

test.describe('Sign-up', () => {
  test.beforeEach(async ({ page, api }) => {
    await openAnonymous(page, api);
    await menu(page, 'usuario').click();
    await page.locator('#show-register').click();
  });

  test('Sign-up as family member', async ({ page, api }) => {
    const response = data.session('padre');
    api.respond('POST', '/register', { status: 201, body: response });

    await fillForm(page);
    await submit(page);

    await expect(page.locator('#inicio')).toBeVisible();
    const [call] = api.received('POST', '/register');
    expect(call.body).toMatchObject({ nombre: 'Fermín Familiar', email: 'padre@example.test', password: PASSWORD, role: 'padre' });
    expect(await storedSession(page)).toEqual(response);
  });

  test('Roles offered', async ({ page }) => {
    const options = page.locator('#register-category option:not([value=""])');
    await expect(options).toHaveText(['Familiar / Padre', 'Alumno']);
  });

  test('Student requires a course', async ({ page, api }) => {
    await expect(page.locator('#alumno-extra')).toBeHidden();
    await fillForm(page, { role: 'alumno' });
    await expect(page.locator('#alumno-extra')).toBeVisible();

    await submit(page);

    await expect(page.locator('#register-error')).toHaveText('El curso es obligatorio para alumnos.');
    expect(api.received('POST', '/register')).toHaveLength(0);
  });

  for (const [variant, password] of [
    ['fewer than 8 characters', 'Ab1-xyz'],
    ['no uppercase letter', 'clave-de-prueba-1'],
    ['no digit', 'Clave-de-prueba'],
    ['no symbol', 'ClaveDePrueba1'],
  ]) {
    test(`Weak password (${variant})`, async ({ page, api }) => {
      await fillForm(page, { password });
      await submit(page);

      await expect(page.locator('#register-error')).toHaveText(WEAK_PASSWORD_MESSAGE);
      expect(api.received('POST', '/register')).toHaveLength(0);
    });
  }

  test('Passwords do not match', async ({ page, api }) => {
    await fillForm(page, { repeated: 'Clave-de-prueba-2' });
    await submit(page);

    await expect(page.locator('#register-error')).toHaveText('Las contraseñas no coinciden.');
    expect(api.received('POST', '/register')).toHaveLength(0);
  });

  test('Password strength indicator', async ({ page }) => {
    const label = page.locator('#password-strength-label');
    for (const [password, text] of [
      ['abcdefgh', 'Débil'],
      ['A', 'Débil'],
      ['Abcdefgh', 'Regular'],
      ['Abcdefg1', 'Buena'],
      ['Abcdef-1', 'Fuerte'],
      // A password that meets no rule shows no label.
      ['abc', ''],
      ['', ''],
    ]) {
      await page.locator('#register-password').fill(password);
      await expect(label).toHaveText(text);
    }
  });

  test('Error from the API', async ({ page, api }) => {
    api.respond('POST', '/register', {
      status: 422,
      body: { errors: ['Email ya está en uso', 'Nombre es demasiado corto'] },
    });

    await fillForm(page);
    await submit(page);

    await expect(page.locator('#register-error')).toHaveText('Email ya está en uso, Nombre es demasiado corto');
    await expect(page.locator('#register-form')).toBeVisible();
    expect(await storedSession(page)).toEqual({ token: null, user: null });
  });
});
