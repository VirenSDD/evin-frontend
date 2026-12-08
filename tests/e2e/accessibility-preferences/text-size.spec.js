const { test, expect } = require('../../support/test');
const { openAnonymous } = require('../../support/page');

const html = (page) => page.locator('html');

async function expectSize(page, size) {
  const classes = { normal: [], large: ['texto-grande'], xlarge: ['texto-xgrande'] }[size];
  await expect.poll(() => html(page).evaluate((el) => [...el.classList].filter((c) => c.startsWith('texto-')))).toEqual(classes);
}

const fontSize = (page) => html(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

test.describe('Text size', () => {
  test.beforeEach(async ({ page, api }) => {
    await openAnonymous(page, api);
    await page.locator('footer a[href="#accesibilidad"]').click();
    await expectSize(page, 'normal');
  });

  test('Increase', async ({ page }) => {
    const normal = await fontSize(page);

    await page.locator('#texto-aumentar').click();
    await expectSize(page, 'large');
    const large = await fontSize(page);
    expect(large).toBeGreaterThan(normal);

    await page.locator('#texto-aumentar').click();
    await expectSize(page, 'xlarge');
    const xlarge = await fontSize(page);
    expect(xlarge).toBeGreaterThan(large);

    await page.locator('#texto-aumentar').click();
    await expectSize(page, 'xlarge');
    expect(await fontSize(page)).toBe(xlarge);
  });

  test('Decrease', async ({ page }) => {
    await page.locator('#texto-disminuir').click();

    await expectSize(page, 'normal');
  });

  test('Reset', async ({ page }) => {
    for (const presses of [1, 2]) {
      for (let i = 0; i < presses; i++) await page.locator('#texto-aumentar').click();
      await page.locator('#texto-normal').click();
      await expectSize(page, 'normal');
    }
  });

  test('Remembered', async ({ page }) => {
    await page.locator('#texto-aumentar').click();
    await page.locator('#texto-aumentar').click();
    await expectSize(page, 'xlarge');

    await page.reload();

    await expectSize(page, 'xlarge');
  });
});
