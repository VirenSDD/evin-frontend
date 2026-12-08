# Design

## Context

See proposal.md (Why). Starting point that shapes the approach:

- The site is one `index.html` (1,255 lines) plus 18 scripts loaded with plain `<script>` tags. There are no modules, no bundler and no `package.json`. Scripts share state through globals (`Api`, `showSection`, `showModal`, `window.__vueDashboard`...).
- Three parts of the page are Vue 3 applications mounted on existing markup (`#app-juegos`, `#app-alumnos`, `#app-dashboard`, `#app-admin`); the rest is direct DOM code. Vue is loaded from `https://unpkg.com/vue@3/dist/vue.global.prod.js`, which resolved to 3.5.47 on 8 December 2026.
- `js/api.js` holds the API address in a constant and wraps every call, including `crearSesion`. The six games do not use it: each one has its own copy of `registrarSesion` with the address written again.
- The session lives in `localStorage` (`evin_token`, `evin_user`). Accessibility preferences live there too (`evin_alto_contraste`, `evin_tamano_texto`).
- The games use `Math.random` for their boards and ask for fullscreen when a game starts.
- The page also loads Google Fonts and Font Awesome from their CDNs.
- In production the web server serves the repository directory as it is, and forwards `/api` to the backend on the same origin.
- The API behavior is specified in the backend repository (`openspec/` in `evin-backend`, change `add-api-test-suite`).

## Goals / Non-Goals

**Goals:**

- The same tests pass before and after the refactor in this change, except for the scenarios that describe the new behavior.
- Tests never contact the production API, under any circumstance.
- `npm test` works the same locally and in CI, with no backend running.
- CI is green and required to merge into `develop` and `main`.
- A deployment chooses its API address without editing application code.

**Non-Goals:**

- A common contract or base module for the games. They keep their current structure; only session recording is unified.
- Introducing a bundler, ES modules or a framework migration.
- Reformatting the existing code. A formatter is applied to new files only; formatting the legacy files is a separate change so its diff does not hide real changes.
- Fixing questionable behavior: this change pins it as it is. Known examples, each left for its own change: `js/roles.js` redefines `aplicarPermisosPorRol` and `resetearPermisos` after `js/main.js` with different rules; the "play again" button of "Encuentra las diferencias" starts a different game.
- Automated accessibility audits (for example axe) and visual regression tests.
- Tests against a real backend. A smoke test against a development environment can come later.
- The `canonical` and `og:url` metadata in `index.html`, which name the production site on purpose.

## Decisions

### Playwright, driving the page as a user

Use Playwright Test with Chromium. Tests open the page, click, type and read what is rendered. They never call application functions or read internal variables.

- Reason: the code is global scripts bound to the DOM. There are no units to import, so unit tests would require the refactor that the tests are meant to protect.
- Alternative: Vitest with jsdom. Fast, but jsdom has no layout or fullscreen, and loading 18 global scripts into it means reimplementing the page.
- Alternative: Cypress. Comparable, but Playwright has first-class request interception and runs headless in CI without extra services.

### API simulated by request interception

Every test registers handlers with `page.route('**/api/v1/**', ...)` that answer with JSON shaped as the backend specs describe. The pattern matches both the absolute production address used today and the relative address used after the refactor, which is what lets the same tests run on both sides of the change.

- Response bodies live in `tests/fixtures/` as small builders (a user per role, the six catalog games, students, sessions, statistics, dashboard). Field names follow the backend specs.
- Tests assert on the requests the page sends (method, path, headers, body) as well as on what it shows.
- Alternative: run the real backend in CI with Docker Compose. Closer to reality, but slow, couples the two repositories and duplicates what the backend suite already checks.

### No request leaves the test

A fixture shared by every test aborts any request that is not to the local static server or handled by a route, and fails the test if the request was to an API path. Vue is served from the pinned copy described below; fonts and icon styles are answered with empty responses. A test that forgot to simulate an endpoint fails instead of reaching production.

### Deterministic games

`page.addInitScript` replaces `Math.random` with a seeded generator before any script runs, so each board is the same on every run. Tests still solve the game from what is rendered (for example, by reading which cells are highlighted during the memorization phase), not from internal state. Timers that only delay feedback are advanced with Playwright's clock.

Fullscreen is not asserted: headless browsers may refuse it and the code already ignores the refusal. Tests assert the `juego-jugando` state instead.

### Layout

One directory per capability under `tests/e2e/` and one file per requirement, with one test per scenario named after the scenario, the same convention as the backend suite. Every scenario can be traced to its test.

### Tooling without a build step

`package.json` declares development dependencies only (Playwright, ESLint, Prettier, a static file server) and the scripts `test`, `lint` and `serve`. `.nvmrc` pins Node.js 24. Nothing in `package.json` is needed to run the site: opening `index.html` through any static server keeps working.

- Production serves the repository directory, so the new files become publicly readable there. They contain no secrets. `node_modules/` and test output are ignored by git and never reach the server.

### One configuration file for the API address

A new `js/config.js`, loaded before `js/api.js`, defines `window.EVIN_CONFIG = { apiBaseUrl: '/api/v1' }`. `js/api.js` reads the address from there and falls back to `/api/v1` if the object is missing.

- A deployment that needs another address replaces or overrides that one file; no application code changes.
- The default is relative, so the site talks to whichever host served it. Production already forwards `/api` on the same origin, so nothing changes there.
- Alternative: choose the address from `location.hostname`. No extra file, but every new environment means editing code again, which is the problem being solved.
- Alternative: a `<meta>` tag in `index.html`. Equivalent, but mixes configuration into the page that every deployment shares.
- Alternative: build-time environment variables. The usual answer, but needs a bundler, which is out of scope.

### Games record sessions through the shared client

Add `Api.registrarSesionJuego(juego, aciertos, intentos)`, which reads the stored user, calls `crearSesion` and logs a failure without throwing. The six copies of `registrarSesion` become one-line calls to it.

- Kept as it is: the request body, the game names sent, when each game records, and that a failed recording never interrupts the game.
- Deliberate differences: without a stored token the `Authorization` header is omitted instead of sent empty; and a 401 with a stored token now goes through the same expired-session handling as every other call (the session is cleared and the login form is shown), where today the game ignores it and the player keeps a dead session.
- On that expired session the game leaves play mode and does not show its result: the result dialog would replace the "Sesión expirada" notice. `registrarSesionJuego` returns `false` in that case and each game stops there.
- "Exploraciones" keeps its own fallback for the student name (the name stored when the page loaded), passed as an optional fourth argument; the other five use "Anónimo".

### Pinned Vue

Change the script address from `vue@3` to the exact version in use (3.5.47). Tests serve that same file from `node_modules`. Upgrades become explicit commits that the suite checks.

- Alternative: copy Vue into the repository. Removes the CDN dependency entirely, but that is a deployment decision better taken together with fonts and icons.

### CI

One workflow with two jobs on pull requests and on pushes to `develop` and `main`:

- `lint`: ESLint with the recommended rules on `js/` and `tests/`, reporting errors only, plus `prettier --check` on the files this change adds.
- `e2e`: install dependencies and Chromium, run the suite, and upload the Playwright report and traces when it fails.

On the fork, `develop` and `main` are protected so both jobs must pass before merging.

### Order of work

1. Tooling and CI with an empty suite.
2. Baseline tests, capability by capability, against the unmodified code. Each must pass before the next step.
3. The refactor (configuration file, shared session recording, pinned Vue), with the baseline tests unchanged and the new scenarios added.

Step 3 changing a baseline test is a signal that behavior changed and has to be justified in the pull request.

## Risks / Trade-offs

- [Simulated responses can drift from the real API] → Fixtures follow the backend specs field by field, and a later change can add a smoke run against a real backend.
- [Tests pin behavior that may be a bug] → Intended: the goal is to detect changes. Fixing them will be an explicit change that modifies the spec and its test.
- [A seeded `Math.random` hides bugs that depend on a particular board] → Accepted for the baseline; the seed is a single constant and can be varied in a later change.
- [End-to-end tests are slower and can be flaky] → Chromium only, no real network, fixed randomness and controlled timers; retries are enabled in CI only and a retried test is reported.
- [Expired-session handling during a game is new behavior] → It is specified and tested in this change, and it replaces a state in which every later recording failed silently.
- [The relative default breaks a deployment that serves the site and the API from different origins] → No such deployment exists today; it would set `apiBaseUrl` in `js/config.js`.

## Migration Plan

No data or API migration. Production keeps working with the default configuration because the site and the API share an origin. Reverting the pull request rolls everything back.
