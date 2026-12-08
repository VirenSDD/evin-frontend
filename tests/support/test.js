// Fixture shared by every test.
//
// It guarantees that a test never talks to a real server:
//   - Only what the local static server serves is let through.
//   - Calls to the API (any host, the local one included, path /api/v1/...) are answered with the
//     mocked responses each test declares.
//   - Vue is served from the pinned copy in node_modules.
//   - External stylesheets (fonts and icons) are answered empty.
//   - Everything else is aborted.
// If the page requests an API path the test has not mocked, the test fails
// when it ends.
const path = require('node:path');
const base = require('@playwright/test');

const API_PREFIX = '/api/v1';
const LOCAL_VUE = path.join(__dirname, '..', '..', 'node_modules', 'vue', 'dist', 'vue.global.prod.js');
// index.html must ask for exactly the version installed in node_modules.
const VUE_PATH = `/vue@${require('vue/package.json').version}/dist/vue.global.prod.js`;
const EXTERNAL_STYLES = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];

class MockApi {
  constructor() {
    this.responses = [];
    this.calls = [];
    this.unmocked = [];
  }

  /**
   * Declares the response of a path. The last declaration wins.
   * @param {string} method GET, POST, PATCH or DELETE
   * @param {string|RegExp} path path without the /api/v1 prefix and without the query
   * @param {{status?: number, body?: any}|Function} response object, or function (call) => object, which may be async
   */
  respond(method, path, response = {}) {
    this.responses.unshift({ method, path, response });
    return this;
  }

  /** Makes the path fail as if there were no network. */
  fail(method, path) {
    return this.respond(method, path, { abort: true });
  }

  /** Calls received for a method and a path. */
  received(method, path) {
    return this.calls.filter((c) => c.method === method && matches(path, c.path));
  }

  _find(method, path) {
    return this.responses.find((r) => r.method === method && matches(r.path, path));
  }
}

function matches(pattern, path) {
  return pattern instanceof RegExp ? pattern.test(path) : pattern === path;
}

function seedRandom(seed) {
  // mulberry32: a fixed sequence, so that boards are reproducible.
  let a = seed >>> 0;
  Math.random = function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const test = base.test.extend({
  seed: [20261208, { option: true }],

  api: [
    async ({ page, baseURL, seed }, use) => {
      const api = new MockApi();
      const localOrigin = new URL(baseURL).origin;
      const blocked = [];

      await page.addInitScript(seedRandom, seed);

      await page.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());

        if (url.pathname.startsWith(API_PREFIX + '/')) {
          const call = {
            method: request.method(),
            path: url.pathname.slice(API_PREFIX.length),
            query: Object.fromEntries(url.searchParams),
            headers: await request.allHeaders(),
            body: request.postDataJSON(),
            origin: url.origin,
          };
          if (call.method === 'OPTIONS') {
            return route.fulfill({ status: 204, headers: corsHeaders() });
          }
          api.calls.push(call);
          const mock = api._find(call.method, call.path);
          if (!mock) {
            api.unmocked.push(`${call.method} ${call.path}`);
            return route.abort('blockedbyclient');
          }
          const r = typeof mock.response === 'function' ? await mock.response(call) : mock.response;
          if (r.abort) return route.abort('failed');
          return route.fulfill({
            status: r.status ?? 200,
            contentType: 'application/json',
            headers: corsHeaders(),
            body: JSON.stringify(r.body ?? {}),
          });
        }

        if (url.origin === localOrigin) return route.continue();

        if (url.hostname === 'unpkg.com' && url.pathname === VUE_PATH) {
          return route.fulfill({ path: LOCAL_VUE, contentType: 'application/javascript' });
        }
        if (EXTERNAL_STYLES.includes(url.hostname)) {
          return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
        }
        if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();

        blocked.push(request.url());
        return route.abort('blockedbyclient');
      });

      await use(api);

      base.expect(api.unmocked, 'API paths requested without a mock').toEqual([]);
      base.expect(blocked, 'requests to external servers').toEqual([]);
    },
    { auto: true },
  ],
});

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  };
}

module.exports = { test, expect: base.expect, MockApi };
