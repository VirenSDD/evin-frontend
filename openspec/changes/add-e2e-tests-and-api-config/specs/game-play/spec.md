# Spec Delta

## Purpose

Describes what the six games have in common: how a game is configured and started, how the player leaves it, and how the result reaches the API so professionals can follow each student's progress. The mechanics of each game are not specified here.

The six games and the name each one records are: "Encuentra las parejas", "Recuerda las casillas", "Exploraciones", "Encuentra las diferencias", "Cierre visual" and "Puzzle".

A game ends when the player completes or fails it. In "Recuerda las casillas" every round is a game of its own and ends when the player checks their answer; the other five games end once, after their last round or when the allowed errors run out.

## ADDED Requirements

### Requirement: Configuration before playing
Each game SHALL show its configuration before the game starts and hide it while the player is playing.

#### Scenario: Game section opened
- **WHEN** a game section is opened from the catalog
- **THEN** its level selector and its start button are visible

#### Scenario: Game started
- **WHEN** the player presses the start button of a game
- **THEN** the section enters play mode (`juego-jugando`), the board is rendered and the counters of that game start from their initial values

### Requirement: Leaving a game
Each game SHALL return to the catalog on request and leave play mode.

#### Scenario: Back to the catalog
- **WHEN** the player presses "Volver a juegos"
- **THEN** the catalog is shown and the game section is no longer in play mode

#### Scenario: Leaving fullscreen
- **WHEN** the browser leaves fullscreen while a game is in play mode
- **THEN** the game section leaves play mode and shows its configuration again

### Requirement: Session recording
Each game SHALL record its result through the shared API client when the game ends, and a failed recording SHALL NOT interrupt the game.

#### Scenario: Game finished
- **WHEN** a game reaches its end
- **THEN** exactly one `POST /api/v1/sesiones` is sent with `juego` equal to the game's catalog name, `alumno` equal to the stored user's name, `alumno_id` equal to the stored user's `alumno_id` (or null), and numeric `aciertos` and `intentos`

#### Scenario: Result shown
- **WHEN** a game reaches its end
- **THEN** the result is shown to the player after the recording request has been sent

#### Scenario: Recording fails
- **WHEN** the recording request fails for a reason other than an expired session
- **THEN** the result is still shown and no error is presented to the player

#### Scenario: Puzzle abandoned midway
- **WHEN** the player leaves "Puzzle" after placing at least one piece and before finishing
- **THEN** one session is recorded with the hits and attempts made so far

#### Scenario: Other games abandoned midway
- **WHEN** the player leaves any other game before it ends
- **THEN** no session is recorded

#### Scenario: Session expired during a game
- **WHEN** the recording request answers 401 while a token is stored
- **THEN** the session is ended as described in `session-and-access` (Expired session)

#### Scenario: No stored token
- **WHEN** a game ends with no token stored
- **THEN** the recording request is sent without an `Authorization` header
