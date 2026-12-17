# 0289. A shift along the line, of its last item

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Salt's switch moves its knob with `transform: translateX(14px)` when it is on. The knob is
the one item of a flex row of a fixed width (the track), at its start. 0277 reads a shift
across a line and leaves one along it not carried, and no line of the report said so: the
contract had the knob at the left in every variant, "0 differ", and only the picture check
said the four variants that are on look different. A fault that makes a wrong set look right
to the facts. 0138 reads such a knob alone in its box as out of the layout where it is
seen, and it did here; but the knob has margins, so it stands in a margin box (0164) in every
mount (0272), and that box has no position: the knob's four sides could not be compared
("placed against an element further up") in the four variants that are on, and the drawn
knob stayed where it is at rest.

## Decision

**The last item of a flex row (or column) moved along the line by a translate alone, in a box
whose size along the line is stated and whose items stand at its start (`justify-content`
`normal`, `flex-start` or `start`), and still inside the line once moved, is read as having
that much more margin on its start side** (`nudged` in the page of `render.ts`, beside 0277),
and no transform. Nothing stands after it, and the box does not grow with it, so nothing else
moves. Its margin box (0164) holds it where the browser shows it.

Where it is read so, 0138 leaves the item in the layout (`moved` asks `nudges`): its margin box
holds it in every mount.

A shift along the line of any other item, or in a box that hugs it, or that leaves the line,
stays not carried, as before.

## What it costs

A few lines in the page and a row of the case table.
