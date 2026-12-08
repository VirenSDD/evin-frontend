# Spec Delta

## Purpose

Lets professionals keep the list of their students and follow the progress of each one.

## ADDED Requirements

### Requirement: Student list
The page SHALL load the students when a professional opens the section and let them filter the list.

#### Scenario: Section opened
- **WHEN** a teacher or technician opens Alumnos
- **THEN** `GET /api/v1/alumnos` is sent with the token and one entry per student is shown

#### Scenario: Search
- **WHEN** the professional types in the search box
- **THEN** only the students whose `nombre`, `dificultad` or `curso` contains the text, ignoring case, remain listed

#### Scenario: List unavailable
- **WHEN** the request fails
- **THEN** the message "No se pudieron cargar los alumnos. ¿Estás logueado?" is shown

### Requirement: Create and edit a student
The page SHALL create and update students through a form and reflect the result in the list without reloading.

#### Scenario: Create
- **WHEN** the professional fills in the new-student form with a name and saves
- **THEN** `POST /api/v1/alumnos` is sent with `nombre`, `edad`, `curso`, `dificultad` and `progreso`, the form closes and the returned student is added to the list

#### Scenario: Edit
- **WHEN** the professional edits a student and saves
- **THEN** `PATCH /api/v1/alumnos/:id` is sent and the entry in the list shows the returned data

#### Scenario: Missing name
- **WHEN** the form is saved with an empty name
- **THEN** "El nombre es obligatorio." is shown and no request is sent

#### Scenario: Error from the API
- **WHEN** the API rejects the request
- **THEN** the API's message is shown inside the form, which stays open

### Requirement: Delete a student
The page SHALL ask for confirmation before deleting a student.

#### Scenario: Confirmed
- **WHEN** the professional deletes a student and accepts the confirmation
- **THEN** `DELETE /api/v1/alumnos/:id` is sent and the student disappears from the list

#### Scenario: Cancelled
- **WHEN** the professional dismisses the confirmation
- **THEN** no request is sent and the list is unchanged

### Requirement: Student profile
The page SHALL show the sessions and statistics of a student on request.

#### Scenario: Profile opened
- **WHEN** the professional opens a student's profile
- **THEN** `GET /api/v1/sesiones?alumno_id=:id` and `GET /api/v1/alumnos/:id/estadisticas` are sent, and the profile shows the statistics and the sessions returned

#### Scenario: Trend
- **WHEN** the statistics carry `tendencia` `mejorando`, `empeorando` or `estable`
- **THEN** the profile shows "Mejorando", "Necesita atención" or "Estable" respectively, and "Sin datos suficientes" for any other value

#### Scenario: Data unavailable
- **WHEN** either request fails
- **THEN** the profile opens with no sessions and no statistics

### Requirement: Session export
The page SHALL export the sessions of the open profile as a CSV file.

#### Scenario: Export
- **WHEN** the professional exports a profile that has sessions
- **THEN** a file named `EVIN_<nombre>_sesiones.csv`, with spaces in the name replaced by underscores, is downloaded with the header `Fecha,Juego,Aciertos,Intentos` and one line per session

#### Scenario: Nothing to export
- **WHEN** the profile has no sessions
- **THEN** a notice says "Este alumno no tiene sesiones registradas." and no file is downloaded
