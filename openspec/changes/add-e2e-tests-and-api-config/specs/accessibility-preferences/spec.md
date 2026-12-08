# Spec Delta

## Purpose

Lets a person with low vision adapt contrast and text size, and keeps the choice for their next visit.

## ADDED Requirements

### Requirement: High contrast
The page SHALL offer a high-contrast mode that can be switched from a button always on screen, from the accessibility section and from the keyboard.

#### Scenario: Switch on
- **WHEN** the visitor presses the "Alto contraste" button
- **THEN** the mode is applied to the whole page, the button reads "Contraste normal" and reports `aria-pressed` `true`

#### Scenario: Switch off
- **WHEN** the visitor presses the button again
- **THEN** the mode is removed and the button returns to its initial state

#### Scenario: Keyboard shortcut
- **WHEN** the visitor presses Alt+C
- **THEN** the mode switches as if the button had been pressed

#### Scenario: Control in the accessibility section
- **WHEN** the visitor uses the contrast control of the accessibility section
- **THEN** the mode switches and the fixed button reflects the new state

#### Scenario: Remembered
- **WHEN** the visitor reloads the page with the mode on
- **THEN** the page loads in high contrast

### Requirement: Text size
The page SHALL offer three text sizes and keep the chosen one.

#### Scenario: Increase
- **WHEN** the visitor presses "A+" once and then again
- **THEN** the text grows to the large size and then to the extra-large size, and further presses change nothing

#### Scenario: Decrease
- **WHEN** the visitor presses "A-" at the normal size
- **THEN** the size stays normal

#### Scenario: Reset
- **WHEN** the visitor presses "A" at any size
- **THEN** the text returns to the normal size

#### Scenario: Remembered
- **WHEN** the visitor reloads the page after choosing a size
- **THEN** the page loads at that size
