# Spec Delta

## Purpose

Gives professionals an overview of the activity of all their students.

## ADDED Requirements

### Requirement: Activity overview
The page SHALL load the dashboard every time a professional opens the section and show the figures the API returns.

#### Scenario: Section opened
- **WHEN** a teacher or technician opens Dashboard
- **THEN** `GET /api/v1/dashboard` is sent with the token and the section shows `total_alumnos`, `total_sesiones`, `sesiones_hoy` and `sesiones_semana`

#### Scenario: Reopened
- **WHEN** the professional leaves the section and opens it again
- **THEN** the request is sent again

#### Scenario: Lists
- **WHEN** the response carries `juegos_populares`, `actividad_reciente`, `activos_semana` and `sin_sesiones`
- **THEN** each list is rendered with one entry per item

#### Scenario: Trends
- **WHEN** the response carries `tendencias` with `mejorando`, `estable` and `empeorando`
- **THEN** the section shows the three figures under the labels "Mejorando", "Estable" and "Atención" respectively

#### Scenario: Empty response
- **WHEN** the response carries none of the fields
- **THEN** the figures, including the three trend figures, read 0 and the lists are empty

#### Scenario: Data unavailable
- **WHEN** the request fails
- **THEN** the message "No se pudieron cargar los datos del dashboard." is shown

#### Scenario: No session
- **WHEN** the page loads with no stored token
- **THEN** no dashboard request is sent
