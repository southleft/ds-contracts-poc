# 0145. A line its dashes leave undrawn

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 3 lines. It is on the branch `a-line-its-dashes-leave-undrawn`,
counted, tested and seen in Figma. Taking it into `main` needs the owner's word
on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The fourteenth system's check box (2026-12-13) always has its check in the page.
Where the box is not checked, the stylesheet hides the check with its dashes: the
line is drawn as one dash and one gap, each longer than the line, and moved so
that the whole line lies in the gap (`stroke-dasharray: 22px;
stroke-dashoffset: 66`). Checked, it is moved back and the whole line lies in
the dash. It is a common way to draw a check that can be animated.

The reader writes a drawing's markup with the dashes and the distance they are
moved. Figma's import keeps the dashes and not the distance, so the set had a
white check in the unchecked box: not seen on white, seen on any other ground,
with "0 differ" and no line in the report.

## Decision

**A line with no fill whose dashes leave none of it drawn is not drawn: the
reader's page leaves it out of the drawing's markup, as it leaves out a shape the
styles hide.** It is asked of the browser's own numbers: one dash length (the
gap is as long), the distance the dashes are moved, and the length of the line.
The line is undrawn where it starts in a gap and ends before the gap does.

## What it does not do

A line its dashes draw in part (an animation half way, a dashed border drawn as
a line) stays as it is: Figma shows such dashes from the line's start. Dashes of
more than one length are not asked.

## What it needs

The check is then another drawing where the box is checked than where it is
not. In `main` a contract has one drawing for a part, the one of the resting
combination, and that would now be the empty one: every variant would lose its
check. So this goes with [0139](0139-a-drawing-for-each-combination.md) (a
drawing for each combination), which waits on the cap too, and not before it.

## What it does to a contract that exists

A drawing with such a line reads as another drawing in the combinations where
the line is undrawn: with 0139 that is a change in code that sync carries.

## What was seen with it (2026-12-13, on the branch)

- **The lines: 3** (one of comment, two of code, in `svgOf` in the page of
  `render.ts`, beside the line that leaves out a shape that is not visible).
  `pnpm size` on the branch: 11,003.
- **The rule as built:** a shape with no fill, one dash length in pixels, and
  an offset that puts the whole length of the line into the gap: the offset
  taken modulo two dashes is at least a dash, and that plus the line's own
  length (the browser's `getTotalLength`) is at most two dashes.
- **The case table:** three rows (M145 to M145c): a check of 22px dashes moved
  off by 66 (not in the markup), moved by 44 (drawn whole, in the markup), and
  moved by 30 (drawn in part, in the markup). The first failed before the code.
- **The fourteenth system's Checkbox,** with this and 0139 together (and the
  states of 0144): the unchecked box is empty, the checked one has its check,
  the indeterminate one its bar, in every state: as the browser's (seen, as a
  second set, removed after). In `main` every variant has the check: faint
  in the unchecked box, and in place of the bar in the indeterminate ones.
- **Every other folder:** status in all fourteen older folders with the
  branch's build reads the same bytes as before.
- **Checks:** typecheck clean, `pnpm test` 760 of 760 on the branch.

