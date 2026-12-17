# 0045. Two sides that meet in two colors read can't compare, unless one is a hairline

Date: 2026-12-06. A small piece on the owner's coordinator's word, after the third review
round, as commits on the pull request for the older pieces. The coordinator's terms are
marked. What is not marked is the agent's call, listed in `docs/design.md` under "Calls
the owner has not confirmed". The owner has not read this record.

## What was wrong

A border whose sides differ in color is drawn in Figma as one stroke in bands of color
(0028): down the frame where left and right are one color, across it where top and bottom
are. A band runs the whole length of its side, the corners with it.

A browser does not draw a corner that way. Where two sides of different colors meet, it
splits the corner along its diagonal: half of the corner's square in one color, half in
the other. A box that is all border is nothing but those joints. The usual tooltip arrow
is one: `width: 0; height: 0; border: 6px solid transparent; border-top-color: #333`
shows a triangle that points down.

Seen in Figma on 2026-12-06, drawn through the plugin from contracts:

- **The arrow** came out as a flat bar, 12 wide and 6 high, where code shows a triangle.
  It also never settled: with no room between its sides the two bands are equally deep,
  the plugin reads them back the other way round, and Paste ended with "still differs
  from the contract after four writes".
- **A box with a 4px border, the top red and the other sides blue**: the red band runs
  across the whole top, both corner squares with it. Code splits each of those squares
  along its diagonal. Status said the sides match. That is a false match.
- **A box with a 4px red left side and 1px blue on the others**: the joint is 4 by 1.
  The diagonal across it is a hairline, and the two look alike.

## Decision

**Where two sides of a box that meet differ in color and both are wider than 1px, the
border's colors read can't compare in code, with that reason** (the coordinator's term).
A side of 1px keeps the joint a hairline and stays carried (the coordinator's term).

- "Meet": top with left, top with right, bottom with left, bottom with right. Sides
  across from each other do not meet.
- A side with no line (a width of 0, or a style of none) takes part in no joint.
- A transparent side is a color like any other: that is how the arrow gets its shape.
- As 0029 has it, a border is drawn as a whole or not at all. So where its colors read
  can't compare for this reason, its widths and its style do too, and Figma gets no
  border for it. Widths with no color would be no border in Figma and differ again every
  time.
- The reason, as the report prints it: `two of its sides that meet differ in color and
  are both wider than 1px: code joins them in a diagonal, and Figma draws each side to
  the corner`.
- Nothing changes in Figma or in the plugin. The rule is in the code reader alone: a
  contract made from code no longer says such colors.

The fixture does not move: the Alert's left side is 4px beside sides of 1px, and no other
component has sides in two colors.

## Not built, and named

- **Drawing the joints exactly.** Figma has one color for a frame's stroke, so exact
  joints need a layer of the plugin's own for each side, a shape with slanted ends, kept
  in step with the frame's size, its corner radii and its clipping, read back, and
  guarded like the outline, the shadow and the mask against a designer hiding or moving
  it. The estimate is 120 to 180 source lines in the plugin and core, and a fourth
  helper layer. Not built.
- **A contract written by hand that asks for such a border** is still drawn in bands,
  as before: the rule is the reader's, and a hand-written contract is taken at its word.
  A box that is all border then does not settle in Figma (seen: the arrow). Named under
  the known limits.
- **A finer rule by the size of the joint** (say, the half of the corner's square that
  differs, in square pixels) was not tried. Both sides wider than 1px is the rule a
  person can check by eye.

## How it is held

A test in a real browser, as rows of the code reader's table: the reviewer's arrow and a
box with two 4px sides of different colors read can't compare with the reason; a box
with a 4px side beside 1px sides reads its colors as before.
