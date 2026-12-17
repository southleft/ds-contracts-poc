# 0230. A box cut to a shape is a drawing

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`cut-to-a-shape`. A check, an arrow or a caret is often an empty box of one color that
`clip-path: polygon(…)` cuts to its shape (the sixteenth system's check box: a turned
`::before`). Figma has no word for a cut, so the set had the whole box: a white diamond where
the check belongs. The report said so in its first lines (0158), and the set was still wrong in
27 of 54 variants.

## What was decided

1. An element with nothing in it, one plain color behind it, no border and no padding, that is
   cut to a polygon, is a drawing of that shape in that color. Its markup is one path. The view
   of the drawing is 100 wide, so the shape is the same drawing at every size.
2. The color of the drawing is the box's background, with its token. Its turn, its place and its
   opacity are read as any drawing's are. Where an option cuts another shape, it is another
   drawing there (0139).
3. Only for a contract with no parts yet, or one that has such a drawing. A contract made before
   reads as it did, and its report says what it said.

## What it does not do

A cut by `circle()`, `inset()` or `path()`, one whose corners are not in pixels or percents, the
component's own element, and a box with anything in it stay named in the first lines. A shadow
on such a box is cut with it: the report says it is not carried.
