# 0003. Opacity

Date: 2026-12-06. Decided by the agent. The owner was shown the choice with a
recommendation and answered, the same day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

Opacity is in [0001](0001-vocabulary-v1.md). This record says how it is written.

## Decision

A box and a text each carry `opacity`.

- **Written as** a number from 0 to 1 with at most two decimals (`0.5`, `1`), or a token.
- **In code** it is the element's own `opacity`. A text that has no element of its own
  reads `1`: its box carries the opacity, and it must not count twice.
- **In Figma** it is the layer's opacity.
- **A token** is a custom property whose value is a plain number that is not a font
  weight (`--opacity-muted: 0.7`). In Figma a number variable bound to a layer's opacity
  counts in percent, so the variable is made with a hundred times the value (`70`).

## Outside the decision

- An opacity written as a percentage in a custom property (`70%`) is not a token; its
  value is carried as a plain number.
- A custom property whose value is a whole number from 1 to 1000 is read as a font weight,
  so `--opacity-full: 1` is not named as a token where it gives an opacity.
- The alpha of a color is part of the color, as before.

## Changing it

A new numbered record in this folder.
