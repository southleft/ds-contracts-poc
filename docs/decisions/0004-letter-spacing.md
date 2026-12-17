# 0004. Letter spacing

Date: 2026-12-06. Decided by the agent. The owner was shown the choice with a
recommendation and answered, the same day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

Letter spacing is in [0001](0001-vocabulary-v1.md). This record says how it is written.

## Decision

A text carries `letter-spacing`.

- **Written as** pixels with at most two decimals (`0.5px`, `-0.2px`), or a token. It may
  be less than zero.
- **In code** it is the computed `letter-spacing`. `normal` reads `0px`.
- **In Figma** it is the text's letter spacing. Figma's own unit is percent of the font
  size, so a percentage is read as the pixels it comes to at the text's font size. The
  tool writes pixels.
- **A token** is a length, as for a gap. Figma takes a variable on letter spacing as
  pixels.

## Outside the decision

- A text in Figma with more than one letter spacing, or a percentage on a text with more
  than one font size, reads `can't compare`.
- A custom property in `em` is not named as a token: its value depends on the font size
  where it is used. The pixels it comes to are carried.

## Changing it

A new numbered record in this folder.
