# 0014. Corners in percent

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator asked for this piece by name on that day: "Carry what Figma can
draw exactly (a percent that comes to a round corner in pixels on the box as laid out)
and name the rest (a corner that is not round)."

A corner written as a percent (`border-radius: 50%`, the usual way to make a dot or a
round picture) read `can't compare`, because a corner in the contract is pixels or a
token ([0006](0006-border-sides-and-corners.md)). Figma has no corner in percent.

## Decision

**A corner in percent is carried as the pixels it comes to on the box as laid out.** A
percent is a share of the box's width across and of its height down. Where the two come
to the same number, the corner is round, and that number is the radius: `50%` on a box
6 wide and 6 high is `3px`.

- **The box as laid out** is its width and height with its paddings and borders, in the
  mount the value is read from. So each combination and state has its own number, and a
  rule says so where they differ.
- **Nothing is new in the contract or in Figma.** The field holds pixels, as before.
- **No token.** A custom property that holds a percent has no variable in Figma that
  could stand for it. The corner is carried as its pixels, not as the token.
- **More than half.** `100%` on a square box is carried as the box's width. A browser
  and Figma both draw that as a circle.

## Outside the decision

Each of these reads `can't compare`, with the reason:

- **A corner that is not round**: the share across and the share down come to different
  numbers (`50%` on a box 40 wide and 20 high, or `50% / 25%`). Figma has one radius for
  a corner.
- **A box whose laid-out size the browser does not give**: an element that sits in the
  line (`display: inline`).

A corner in pixels that is not one radius (`8px 4px`) stays `can't compare`, as before.

## Changing it

A new numbered record in this folder.
