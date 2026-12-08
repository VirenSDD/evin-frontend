const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('../../support/test');
const { prepareGame, startGame, playToTheEnd } = require('../../support/games');

const ROOT = path.join(__dirname, '..', '..', '..');
const ABSOLUTE_API_ADDRESS = /https?:\/\/[^\s'"`<>]*\/api\//;

test.describe('No deployment address in the code', () => {
  test('Source check', () => {
    const files = ['index.html', ...fs.readdirSync(path.join(ROOT, 'js')).map((name) => path.join('js', name))];
    expect(files.length).toBeGreaterThan(10);

    const found = files.filter((file) => ABSOLUTE_API_ADDRESS.test(fs.readFileSync(path.join(ROOT, file), 'utf8')));

    expect(found).toEqual([]);
  });

  test('Served away from production', async ({ page, api, baseURL }) => {
    const hosts = new Set();
    page.on('request', (request) => hosts.add(new URL(request.url()).host));
    api.respond('POST', '/sesiones', { status: 201, body: { id: 1 } });
    const { game } = await prepareGame(page, api, 'pairs');
    await startGame(page, game);

    await playToTheEnd(page, 'pairs');

    await expect(page.locator('#modalTitle')).toHaveText(game.endTitle);
    expect(new URL(baseURL).host).not.toContain('evin.click');
    expect(api.received('POST', '/sesiones')).toHaveLength(1);
    expect([...hosts].filter((host) => host.includes('evin.click'))).toEqual([]);
  });
});
