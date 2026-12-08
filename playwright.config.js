// Configuración de las pruebas de extremo a extremo.
// La página se sirve desde un servidor estático local y ninguna petición
// sale de la máquina: ver tests/support/test.js.
const { defineConfig, devices } = require('@playwright/test');

const PUERTO = 4173;

module.exports = defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PUERTO}`,
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx http-server . -a 127.0.0.1 -p ${PUERTO} -c-1 --silent`,
    url: `http://127.0.0.1:${PUERTO}/index.html`,
    reuseExistingServer: !process.env.CI,
  },
});
