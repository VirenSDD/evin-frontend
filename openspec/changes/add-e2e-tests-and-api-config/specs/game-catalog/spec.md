# Spec Delta

## Purpose

Shows the visual stimulation games available in EVIN and takes the player to the one they choose.

## ADDED Requirements

### Requirement: Catalog listing
The page SHALL request the catalog when it loads and show one card per game.

#### Scenario: Catalog loaded
- **WHEN** the page loads and `GET /api/v1/juegos` answers with a list of games
- **THEN** the games section holds one card per game with its `nombre`, `descripcion` and `tipo`, a "Jugar" button and a "Detalles" button

#### Scenario: Catalog requested without a session
- **WHEN** the page loads with no stored token
- **THEN** `GET /api/v1/juegos` is sent without an `Authorization` header

#### Scenario: Catalog unavailable
- **WHEN** `GET /api/v1/juegos` fails
- **THEN** no cards are shown and the page keeps working

### Requirement: Game details
The page SHALL show the description of a game on request.

#### Scenario: Details
- **WHEN** the player selects "Detalles" on a card
- **THEN** a dialog shows the game's `nombre` as title and its `descripcion`, and can be closed with its button or the Escape key

### Requirement: Opening a game
The page SHALL open the section of the chosen game, identified by the game's name in the catalog.

#### Scenario: Known game
- **WHEN** the player selects "Jugar" on "Encuentra las parejas", "Recuerda las casillas", "Exploraciones", "Encuentra las diferencias", "Cierre visual" or "Puzzle"
- **THEN** the section of that game is shown with its configuration and its board not yet started

#### Scenario: Game without a section
- **WHEN** the player selects "Jugar" on a catalog game with any other name
- **THEN** a dialog says "Este juego todavía está en desarrollo." and the catalog stays visible
