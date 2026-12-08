const { test, expect } = require('../../support/test');
const { abrirAnonimo } = require('../../support/pagina');

const html = (page) => page.locator('html');

async function esperarTamano(page, tamano) {
  const clases = { normal: [], grande: ['texto-grande'], xgrande: ['texto-xgrande'] }[tamano];
  await expect.poll(() => html(page).evaluate((el) => [...el.classList].filter((c) => c.startsWith('texto-')))).toEqual(clases);
}

const tamanoFuente = (page) => html(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

test.describe('Text size', () => {
  test.beforeEach(async ({ page, api }) => {
    await abrirAnonimo(page, api);
    await page.locator('footer a[href="#accesibilidad"]').click();
    await esperarTamano(page, 'normal');
  });

  test('Increase', async ({ page }) => {
    const normal = await tamanoFuente(page);

    await page.locator('#texto-aumentar').click();
    await esperarTamano(page, 'grande');
    const grande = await tamanoFuente(page);
    expect(grande).toBeGreaterThan(normal);

    await page.locator('#texto-aumentar').click();
    await esperarTamano(page, 'xgrande');
    const xgrande = await tamanoFuente(page);
    expect(xgrande).toBeGreaterThan(grande);

    await page.locator('#texto-aumentar').click();
    await esperarTamano(page, 'xgrande');
    expect(await tamanoFuente(page)).toBe(xgrande);
  });

  test('Decrease', async ({ page }) => {
    await page.locator('#texto-disminuir').click();

    await esperarTamano(page, 'normal');
  });

  test('Reset', async ({ page }) => {
    for (const pulsaciones of [1, 2]) {
      for (let i = 0; i < pulsaciones; i++) await page.locator('#texto-aumentar').click();
      await page.locator('#texto-normal').click();
      await esperarTamano(page, 'normal');
    }
  });

  test('Remembered', async ({ page }) => {
    await page.locator('#texto-aumentar').click();
    await page.locator('#texto-aumentar').click();
    await esperarTamano(page, 'xgrande');

    await page.reload();

    await esperarTamano(page, 'xgrande');
  });
});
