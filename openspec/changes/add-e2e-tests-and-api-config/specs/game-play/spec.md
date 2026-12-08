# Spec Delta

## Purpose

Describes what the six games have in common: how a game is configured and started, how the player leaves it, and how the result reaches the API so professionals can follow each student's progress, and what the chosen level changes in each game. The rest of each game's mechanics (how a move is judged, sounds and animations) is not specified here.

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
- **THEN** the session is ended as described in `session-and-access` (Expired session), the game leaves play mode and its result is not shown over the notice

#### Scenario: No stored token
- **WHEN** a game ends with no token stored (the session was removed while playing, for example by logging out in another tab)
- **THEN** the recording request is sent without an `Authorization` header

### Requirement: Level rules
Each game SHALL take its board size, its number of rounds, its number of targets and its allowed errors from the level chosen before the game starts.

#### Scenario: Encuentra las parejas
- **WHEN** the game is started at level Fácil, Medio or Difícil
- **THEN** the board holds 8, 12 or 16 cards respectively, forming 4, 6 or 8 pairs

#### Scenario: Recuerda las casillas
- **WHEN** the level Fácil, Medio or Difícil is chosen
- **THEN** the row and column selectors are set to 3×3, 4×4 or 5×5 and a round asks the player to remember 3, 5 or 7 cells, which stay highlighted for 1.5 seconds

#### Scenario: Recuerda las casillas with a custom board
- **WHEN** the player changes the rows or the columns after choosing the level
- **THEN** the board takes the chosen size, each between 3 and 8, and the number of cells to remember stays the one of the level

#### Scenario: Exploraciones
- **WHEN** the game is started at level Fácil, Medio or Difícil without changing the board selectors
- **THEN** it has 3, 5 or 8 rounds and its first round shows a board of 3×4, 4×5 or 5×6 cells with 3, 4 or 5 targets

#### Scenario: Exploraciones grows by round
- **WHEN** the player completes a round that is not the last one
- **THEN** the next round keeps the rows, has one more column, and has one more target on every second round

#### Scenario: Exploraciones with a custom board
- **WHEN** the player changes the rows or the columns after choosing the level
- **THEN** the first round takes the chosen size, each between 3 and 8, and the rounds and targets stay the ones of the level

#### Scenario: Cierre visual
- **WHEN** the game is started at level Fácil, Medio or Difícil
- **THEN** it has 3, 5 or 8 rounds, its first round shows a board of 3×3, 4×4 or 5×5 cells with 1, 2 or 3 targets, and the board gains one column on every second round

#### Scenario: Allowed errors
- **WHEN** the player makes a second error in a game of "Exploraciones" or "Cierre visual", at any level and counting the errors of every round
- **THEN** the game ends as failed

#### Scenario: Encuentra las diferencias
- **WHEN** the game is started at level Fácil, Medio or Difícil
- **THEN** each image is a grid of 3×3, 4×4 or 5×5 cells with 3, 5 or 7 differences, and the game has a single round with no limit of errors

#### Scenario: Encuentra las diferencias result
- **WHEN** the player finds every difference
- **THEN** the recorded session carries `aciertos` and `intentos` both equal to the number of differences, whatever the number of wrong clicks

#### Scenario: Puzzle
- **WHEN** the game is started at level Fácil, Medio or Difícil
- **THEN** it has 3 rounds, the first one with a puzzle of 3×3, 4×4 or 5×5 pieces, and each following round moves one level up without going beyond Difícil
