# 0156. A drawing that is given another size

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided.** It is 2 lines of source, under the cap of 11,125. This record
was written before any code for it.

## What was seen

After the fifteen fixes went into `main` (2026-12-13) the sets they changed were
looked at as pictures. The first system's spinner has a small form, 16 pixels wide,
which code draws as another drawing than the large one
([0139](0139-which-drawing-a-part-is.md)): a ring with a line 16 wide, on a canvas
100 wide.

    <svg viewBox="0 0 100 100"> <circle r="42" stroke-width="16px" .../> </svg>

A browser shows that at 16 pixels as a ring with a line about 2.5 wide. The set
had a solid blue square. The plugin makes the drawing with Figma's own import,
which gives a frame as large as the canvas, 100, and then sizes the frame to what
the contract says. Figma scales the shapes of a frame that is given another size,
and leaves each stroke as wide as it was: a ring 16 across with a line 16 wide.

It is not new with 0139. A drawing made at one size and shown at another in some
combination (an icon of 16 that is 20 in the large button) kept the line of the
size it was made at. With a line of 2 that is a third too thin or too wide, and
nobody saw it. Since 0139 a second drawing is made at its canvas's size, which is
often far from the size it is shown at.

## Decision

**When the plugin gives a drawing another width, each stroke in it gets wider or
thinner by as much.** One place does it: `resize` in the plugin's `look.ts`, before
the frame takes the size.

It is by the width alone. A drawing that is made wider and not higher has its
lines scaled as if it were made larger both ways; a browser scales such a
drawing by the smaller of the two, so its lines can come out a little wide there.

## What it does to a set that exists

Nothing by itself: the sides agree on such a set, so no write is made, and the
plugin does not read the strokes of a drawing it made. A set with a drawing whose
lines are wrong is removed through the plugin and drawn again.

## Not decided here

A drawing a designer made and sized by hand is theirs: it is read with its markup
(0082) and nothing is written to it.
