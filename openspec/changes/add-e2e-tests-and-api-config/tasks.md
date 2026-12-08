# Tasks

## 1. Tooling

- [ ] 1.1 Add `package.json` with the development dependencies and the `test`, `lint` and `serve` scripts, `.nvmrc`, and the ignore rules for `node_modules/` and test output; verify `npm ci` works from a clean clone
- [ ] 1.2 Add `playwright.config.js` (Chromium, local static server, retries only in CI) and the shared fixture that simulates the API, blocks every other request and seeds `Math.random`; verify `npm test` finishes green with 0 tests and that a test requesting an unsimulated API path fails
- [ ] 1.3 Add the response builders in `tests/fixtures/` (users per role, catalog, students, sessions, statistics, dashboard) and verify their fields match the backend specs
- [ ] 1.4 Add ESLint and Prettier configuration and verify `npm run lint` passes without changing existing files
- [ ] 1.5 Document in `README.md` how to install, run the site locally and run the tests, and verify the steps work as written

## 2. CI

- [ ] 2.1 Add `.github/workflows/ci.yml` with the `lint` and `e2e` jobs and verify both pass on the pull request
- [ ] 2.2 Verify a failing test uploads the Playwright report and trace as an artifact

## 3. Baseline: session and access

- [ ] 3.1 Tests for login, sign-up and logout from `specs/session-and-access/spec.md`, and verify they pass against the unmodified code
- [ ] 3.2 Tests for restored and expired sessions and for password recovery, and verify they pass
- [ ] 3.3 Tests for own profile and for navigation by role, and verify they pass

## 4. Baseline: catalog and games

- [ ] 4.1 Tests for `specs/game-catalog/spec.md` and verify they pass
- [ ] 4.2 Tests for configuration, play mode and leaving a game from `specs/game-play/spec.md`, run for each of the six games, and verify they pass
- [ ] 4.3 Tests that play each of the six games to its end and check the recorded session, and verify they pass on repeated runs with the fixed seed
- [ ] 4.4 Tests for the level rules of `specs/game-play/spec.md` (board size, rounds, targets and allowed errors of each game at its three levels) and verify they pass

## 5. Baseline: professionals and administration

- [ ] 5.1 Tests for `specs/student-management/spec.md` and verify they pass
- [ ] 5.2 Tests for `specs/teacher-dashboard/spec.md` and verify they pass
- [ ] 5.3 Tests for `specs/user-administration/spec.md` and verify they pass

## 6. Baseline: accessibility preferences

- [ ] 6.1 Tests for `specs/accessibility-preferences/spec.md` and verify they pass

## 7. Refactor

- [ ] 7.1 Add `js/config.js`, load it before `js/api.js` and make `js/api.js` read the address from it; verify the whole baseline suite still passes unchanged
- [ ] 7.2 Add `Api.registrarSesionJuego` and replace the six copies of `registrarSesion` with calls to it; verify the game tests still pass and add the tests for the two deliberate differences in `specs/game-play/spec.md`
- [ ] 7.3 Add the tests for `specs/api-configuration/spec.md`, including the check that no file under `js/` or `index.html` contains an absolute API address
- [ ] 7.4 Pin the Vue version in `index.html` and verify the suite passes with that exact file

## 8. Integration

- [ ] 8.1 Verify every scenario in the eight specs has a test with the same name and the whole CI passes on the pull request
- [ ] 8.2 Protect `develop` and `main` on the fork so the `lint` and `e2e` jobs are required before merging, and verify a pull request with a broken test cannot be merged
- [ ] 8.3 Open the page from a static server on a host other than production, play one game and verify in the browser's network panel that every request goes to that host

## Workflow follow-up

- Archive the change with OpenSpec once the implementation pull request is merged into `develop`.
- Check that `openspec/specs/` contains the eight archived specs.
