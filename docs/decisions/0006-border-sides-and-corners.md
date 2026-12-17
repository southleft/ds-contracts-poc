# 0006. Border sides and corners

Date: 2026-12-06. Decided by the agent. The owner was shown the choice with a
recommendation and answered, the same day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

[0001](0001-vocabulary-v1.md) says style names are CSS longhand names. Stage 2 built three
short names instead, each one value for all sides or corners, so a bottom-only border or
top-only corners read `can't compare`. The recommendation shown to the owner was to keep
the short names. With looks as the aim, this record takes the longhands where Figma has
them.

## Decision

`border-width` and `border-radius` are no longer fields. A box carries these instead:

| Field | Written as | In Figma |
|---|---|---|
| `border-top-width`, `border-right-width`, `border-bottom-width`, `border-left-width` | pixels or a token | the border's weight on that side |
| `border-color` | a color or a token; `transparent` when no side has a border | the one border color |
| `border-top-left-radius`, `border-top-right-radius`, `border-bottom-right-radius`, `border-bottom-left-radius` | pixels or a token | that corner's radius |

- **One color.** Figma has one border color for all sides, so `border-color` stays one
  field. In code it is the color of the sides that have a border.
- **In code** a side with no line (`none`, `hidden`) is `0px` wide, whatever its width
  says.
- **In Figma** a layer with no border reads `0px` on every side, and writing `0px` on
  every side takes the border away.
- **Told once.** A change that code has to make by hand is told as one line for
  `border-width` or `border-radius` when all four sides or corners change the same way.
- A contract that still has `border-width` or `border-radius` is not valid. None was
  committed anywhere: the fixture holds no contracts.

## Outside the decision

Each of these reads `can't compare`:

- Sides with a border whose colors differ.
- A side whose border is not solid.
- A corner that is not round (two radii), or not in pixels.

## Changing it

A new numbered record in this folder.
