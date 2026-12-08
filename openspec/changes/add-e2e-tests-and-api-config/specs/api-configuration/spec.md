# Spec Delta

## Purpose

Decides which API a copy of the frontend talks to, so that the same code can be served in production, in a development environment or on a developer's machine without recording data in the wrong place.

## ADDED Requirements

### Requirement: Single API address
The frontend SHALL take the address of the API from one configuration value, `apiBaseUrl` in `js/config.js`, and SHALL send every API request to it.

#### Scenario: Default address
- **WHEN** the page is served from any host with the default configuration
- **THEN** every API request goes to `/api/v1` on that same host

#### Scenario: Configured address
- **WHEN** `apiBaseUrl` is set to another address
- **THEN** every API request, including the ones the games send, goes to that address

#### Scenario: Configuration missing
- **WHEN** `js/config.js` is not loaded
- **THEN** the page uses `/api/v1` on its own host

### Requirement: No deployment address in the code
The application code SHALL NOT contain the address of any particular deployment of the API.

#### Scenario: Source check
- **WHEN** the files under `js/` and `index.html` are searched for an absolute address containing `/api/`
- **THEN** none is found

#### Scenario: Served away from production
- **WHEN** the page is served from a host other than production and a game is played to its end
- **THEN** no request is sent to the production host

### Requirement: One client for every request
Every API request SHALL be sent through the shared client in `js/api.js`.

#### Scenario: Token attached
- **WHEN** any API request is sent while a token is stored
- **THEN** it carries `Authorization: Bearer <token>` and `Content-Type: application/json`

#### Scenario: No token
- **WHEN** any API request is sent with no token stored
- **THEN** it carries no `Authorization` header
