const { test, expect } = require('../../support/test');
const { openAnonymous } = require('../../support/page');

const button = (page) => page.locator('.btn-contraste');

async function expectActive(page, active) {
  if (active) {
    await expect(page.locator('body')).toHaveClass(/alto-contraste/);
    await expect(button(page)).toHaveText(/Contraste normal/);
    await expect(button(page)).toHaveAttribute('aria-pressed', 'true');
  } else {
    await expect(page.locator('body')).not.toHaveClass(/alto-contraste/);
    await expect(button(page)).toHaveText(/Alto contraste/);
    await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
  }
}

test.describe('High contrast', () => {
  test.beforeEach(async ({ page, api }) => {
    await openAnonymous(page, api);
    await expectActive(page, false);
  });

  test('Switch on', async ({ page }) => {
    await button(page).click();

    await expectActive(page, true);
  });

  test('Switch off', async ({ page }) => {
    await button(page).click();
    await expectActive(page, true);

    await button(page).click();

    await expectActive(page, false);
  });

  test('Keyboard shortcut', async ({ page }) => {
    await page.keyboard.press('Alt+c');
    await expectActive(page, true);

    await page.keyboard.press('Alt+c');
    await expectActive(page, false);
  });

  test('Control in the accessibility section', async ({ page }) => {
    await page.locator('footer a[href="#accesibilidad"]').click();
    await expect(page.locator('#accesibilidad')).toBeVisible();

    await page.locator('#accesibilidad-toggle-contraste').click();
    await expectActive(page, true);

    await page.locator('#accesibilidad-toggle-contraste').click();
    await expectActive(page, false);
  });

  test('Remembered', async ({ page }) => {
    await button(page).click();
    await expectActive(page, true);

    await page.reload();

    await expectActive(page, true);
  });
});
