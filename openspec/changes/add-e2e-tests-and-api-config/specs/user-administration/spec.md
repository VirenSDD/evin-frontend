# Spec Delta

## Purpose

Lets an administrator (role `tecnico`) see every account and change its role.

## ADDED Requirements

### Requirement: Account listing
The page SHALL load the accounts when an administrator opens the section and let them filter the list.

#### Scenario: Section opened
- **WHEN** a technician opens Administración
- **THEN** `GET /api/v1/users` is sent with the token and one row per account is shown with its role label

#### Scenario: Search
- **WHEN** the administrator types in the search box
- **THEN** only the accounts whose `nombre` or `email` contains the text, ignoring case, remain listed

#### Scenario: List unavailable
- **WHEN** the request fails
- **THEN** the API's message is shown

### Requirement: Role change
The page SHALL change the role of an account after confirmation.

#### Scenario: Confirmed
- **WHEN** the administrator selects another role for an account and accepts the confirmation
- **THEN** `PATCH /api/v1/users/:id` is sent with the new `rol`, the row shows the returned account and a message confirms the change

#### Scenario: Cancelled
- **WHEN** the administrator dismisses the confirmation
- **THEN** no request is sent and the row keeps its role label, although its selector keeps showing the dismissed role

#### Scenario: Same role
- **WHEN** the administrator selects the role the account already has
- **THEN** no confirmation is asked and no request is sent

#### Scenario: Error from the API
- **WHEN** the API rejects the change
- **THEN** the API's message is shown in place of the account list, and the account still has its role when the section is opened again
