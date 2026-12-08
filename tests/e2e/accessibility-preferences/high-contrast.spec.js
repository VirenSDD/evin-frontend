const { test, expect } = require('../../support/test');
const { abrirAnonimo } = require('../../support/pagina');

const boton = (page) => page.locator('.btn-contraste');

async function esperarActivo(page, activo) {
  if (activo) {
    await expect(page.locator('body')).toHaveClass(/alto-contraste/);
    await expect(boton(page)).toHaveText(/Contraste normal/);
    await expect(boton(page)).toHaveAttribute('aria-pressed', 'true');
  } else {
    await expect(page.locator('body')).not.toHaveClass(/alto-contraste/);
    await expect(boton(page)).toHaveText(/Alto contraste/);
    await expect(boton(page)).toHaveAttribute('aria-pressed', 'false');
  }
}

test.describe('High contrast', () => {
  test.beforeEach(async ({ page, api }) => {
    await abrirAnonimo(page, api);
    await esperarActivo(page, false);
  });

  test('Switch on', async ({ page }) => {
    await boton(page).click();

    await esperarActivo(page, true);
  });

  test('Switch off', async ({ page }) => {
    await boton(page).click();
    await esperarActivo(page, true);

    await boton(page).click();

    await esperarActivo(page, false);
  });

  test('Keyboard shortcut', async ({ page }) => {
    await page.keyboard.press('Alt+c');
    await esperarActivo(page, true);

    await page.keyboard.press('Alt+c');
    await esperarActivo(page, false);
  });

  test('Control in the accessibility section', async ({ page }) => {
    await page.locator('footer a[href="#accesibilidad"]').click();
    await expect(page.locator('#accesibilidad')).toBeVisible();

    await page.locator('#accesibilidad-toggle-contraste').click();
    await esperarActivo(page, true);

    await page.locator('#accesibilidad-toggle-contraste').click();
    await esperarActivo(page, false);
  });

  test('Remembered', async ({ page }) => {
    await boton(page).click();
    await esperarActivo(page, true);

    await page.reload();

    await esperarActivo(page, true);
  });
});
