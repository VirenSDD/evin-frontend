# Spec Delta

## Purpose

Lets a visitor create an account, log in, stay logged in between visits, recover a password and edit their own profile, and decides which sections each role can reach.

## ADDED Requirements

### Requirement: Login
The page SHALL log a user in with their email and password, remember the session in the browser and show the home section. It SHALL show a single generic message when the credentials are rejected.

#### Scenario: Valid credentials
- **WHEN** the visitor submits the login form with an email and password that the API accepts
- **THEN** `POST /api/v1/login` is sent with `email` and `password`, the returned `token` and `user` are stored as `evin_token` and `evin_user`, the home section is shown, the "Iniciar sesión" entry is replaced by "Mi perfil" and the user's name and role label are displayed

#### Scenario: Rejected credentials
- **WHEN** the visitor submits the login form and the API answers 401
- **THEN** the message "Correo o contraseña incorrectos. Inténtalo de nuevo." is shown, nothing is stored and the login form stays visible

#### Scenario: Empty fields
- **WHEN** the login form is submitted with the email or the password empty
- **THEN** no request is sent

### Requirement: Sign-up
The page SHALL create an account for a family member or a student after checking the form in the browser, and SHALL log the new user in.

#### Scenario: Sign-up as family member
- **WHEN** the visitor fills in name, email, a strong password twice and the role "Familiar / Padre", and submits
- **THEN** `POST /api/v1/register` is sent with `nombre`, `email`, `password` and `role` `padre`, the session is stored and the home section is shown

#### Scenario: Roles offered
- **WHEN** the visitor opens the sign-up form
- **THEN** the role selector offers only "Familiar / Padre" and "Alumno"

#### Scenario: Student requires a course
- **WHEN** the visitor chooses the role "Alumno"
- **THEN** the extra student fields are shown, and submitting without a course shows "El curso es obligatorio para alumnos." without sending a request

#### Scenario: Weak password
- **WHEN** the password has fewer than 8 characters, or lacks an uppercase letter, a digit or a symbol
- **THEN** the message "La contraseña debe tener mínimo 8 caracteres, una mayúscula, un número y un símbolo." is shown and no request is sent

#### Scenario: Passwords do not match
- **WHEN** the two password fields differ
- **THEN** the message "Las contraseñas no coinciden." is shown and no request is sent

#### Scenario: Password strength indicator
- **WHEN** the visitor types a password in the sign-up form
- **THEN** the strength label reads "Débil", "Regular", "Buena" or "Fuerte" when the password meets one, two, three or four of the rules, and is empty when it meets none

#### Scenario: Error from the API
- **WHEN** the API answers 422 with an `errors` list
- **THEN** the messages of the list are shown joined by commas and the form stays visible

### Requirement: Logout
The page SHALL forget the session and return to the state of an anonymous visitor.

#### Scenario: Logout
- **WHEN** a logged-in user logs out
- **THEN** `evin_token` and `evin_user` are removed, the home section is shown, "Iniciar sesión" replaces "Mi perfil" and the Dashboard, Alumnos and Administración entries are hidden

### Requirement: Restored session
The page SHALL restore the stored session when it loads, without asking the API.

#### Scenario: Reload while logged in
- **WHEN** the page loads with `evin_token` and `evin_user` stored
- **THEN** the user appears logged in, with the navigation entries of their role, before any login request is sent

### Requirement: Expired session
The page SHALL end the session when the API rejects a stored token.

#### Scenario: Token rejected
- **WHEN** any API call made through the shared client answers 401 while a token is stored
- **THEN** `evin_token` and `evin_user` are removed, a dialog titled "Sesión expirada" is shown, the login section is displayed and "Iniciar sesión" replaces "Mi perfil"

### Requirement: Password recovery
The page SHALL let a visitor request a recovery email without revealing whether the address is registered, and SHALL let them choose a new password from the emailed link.

#### Scenario: Request for any email
- **WHEN** the visitor submits the recovery form with an email, whether or not the API accepts it
- **THEN** `POST /api/v1/password/forgot` is sent and the message "Si ese correo está registrado, recibirás un enlace en breve." is shown

#### Scenario: Opening the emailed link
- **WHEN** the page loads with a `reset_token` parameter in its address
- **THEN** the new-password form is shown instead of the home section, even if a session is stored, and the parameter is removed from the address bar

#### Scenario: New password accepted
- **WHEN** the visitor submits a strong password twice from the emailed link and the API accepts it
- **THEN** `POST /api/v1/password/reset` is sent with the `token` from the link and the `password`, the message "Contraseña actualizada. Ya puedes iniciar sesión." is shown and the login form appears shortly after

#### Scenario: Link rejected
- **WHEN** the API rejects the token
- **THEN** the API's message is shown and the new-password form stays visible

### Requirement: Own profile
The page SHALL let a logged-in user edit their name and email and change their password.

#### Scenario: Open profile
- **WHEN** a logged-in user opens "Mi perfil"
- **THEN** a panel shows their name, email and role label, with the password fields empty

#### Scenario: Update name and email
- **WHEN** the user changes the name or the email and saves
- **THEN** `PATCH /api/v1/me` is sent with `nombre` and `email` only, the stored user is updated and "¡Perfil actualizado correctamente!" is shown

#### Scenario: Change password
- **WHEN** the user fills in the current password and a new password of at least 8 characters twice, and saves
- **THEN** the request also carries `password_actual` and `password`

#### Scenario: New passwords do not match
- **WHEN** the two new-password fields differ
- **THEN** "Las contraseñas nuevas no coinciden." is shown and no request is sent

### Requirement: Navigation by role
The page SHALL show each visitor only the sections their role may use.

#### Scenario: Anonymous visitor
- **WHEN** nobody is logged in
- **THEN** the navigation shows Inicio, Juegos and FAQs, and hides Dashboard, Alumnos and Administración

#### Scenario: Anonymous visitor opens the games
- **WHEN** an anonymous visitor selects Juegos
- **THEN** the login form is shown instead

#### Scenario: Student or family member
- **WHEN** a user with role `alumno` or `padre` is logged in
- **THEN** Dashboard, Alumnos and Administración stay hidden and Juegos opens the catalog

#### Scenario: Teacher
- **WHEN** a user with role `profesor` is logged in
- **THEN** Dashboard and Alumnos are shown and Administración stays hidden

#### Scenario: Technician
- **WHEN** a user with role `tecnico` is logged in
- **THEN** Dashboard, Alumnos and Administración are shown
