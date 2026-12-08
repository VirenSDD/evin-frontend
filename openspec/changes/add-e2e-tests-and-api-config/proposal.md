# Proposal

## Why

The frontend has no tests, no linter and no CI: every change is checked by hand in a browser. It also assumes there is only one deployment. The production API address `https://evin.click/api/v1` is written in seven files (`js/api.js` and the six `js/juego_*.js`), so a copy of the frontend served anywhere else (a developer's machine, a development environment, the future mobile work) records its game sessions in the production database. Before changing that, or anything else, we need a safety net that detects any change in what the user sees.

## What Changes

- Add an end-to-end test suite that drives the real page in a browser, with the API simulated, covering every capability listed below. The suite is written first, against the unmodified code, and pins the current behavior.
- Add CI on GitHub Actions: the test suite and a linter, required to merge into `develop` and `main`.
- Add the development tooling the above needs (`package.json`, pinned Node.js version). The site itself stays a set of static files with no build step.
- Make the API address configurable from a single place, with a same-origin default (`/api/v1`), and remove the production address from the code.
- Make the six games record their sessions through the shared API client (`Api`) instead of each one building its own request.
- Pin the Vue version, which today is loaded as `vue@3` (whatever the CDN serves that day).
- The specs in this change document the current behavior as a baseline. The only observable differences are the ones listed under `api-configuration` and the session-recording requirement of `game-play`.

## Capabilities

### New Capabilities

- `session-and-access`: login, sign-up, logout, restored and expired sessions, password recovery, own profile, and what each role can reach.
- `game-catalog`: listing of the games, their details and opening a game.
- `game-play`: what the six games have in common (configuration, play mode, leaving a game and recording the session) and what the chosen level changes in each game.
- `student-management`: list, search, create, edit and delete students, their profile with statistics and the CSV export.
- `teacher-dashboard`: activity overview for professionals.
- `user-administration`: account listing and role change by an administrator.
- `accessibility-preferences`: high contrast and text size, remembered between visits.
- `api-configuration`: where the frontend sends its API requests and how that is set per deployment.

### Modified Capabilities

None: the project had no previous specs.

## Impact

- New: `tests/` (end-to-end suite), `package.json`, `package-lock.json`, `.nvmrc`, `playwright.config.js`, `eslint.config.js`, `.github/workflows/ci.yml`, `js/config.js`.
- Changed: `js/api.js`, the six `js/juego_*.js` (session recording only), `index.html` (script tags only), `README.md`, `.gitignore`.
- No changes to the API, the backend, the styles or the game mechanics.
- Deployment: none required. The default configuration works wherever the site and the API share an origin, which is the case in production today.
