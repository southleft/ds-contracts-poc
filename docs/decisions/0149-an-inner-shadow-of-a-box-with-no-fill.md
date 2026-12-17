# 0149. An inner shadow of a box with no fill

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 2 lines. It is on the branch `an-inner-shadow-with-no-fill`,
counted, tested and seen in Figma. Taking it into `main` needs the owner's word
on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was seen

The fourteenth system's Meter (2026-12-13) draws the track of its bar with no
background and a ring inside it: `box-shadow: inset 0px 0px 0px 1px` in the
border's color, on a box that clips (`overflow: hidden`), with the fill as an
element in it. A browser draws the ring whatever the box has for a background.

Figma draws a frame's inner shadow on what the frame shows of its own: with no
fill there is none. The set had the fill and no track round it, with "0
differ": the contract, code and Figma all said the same shadow, and Figma did
not show it. It was seen only once the Meter's grid was read (0148), on a
second set beside the browser.

## Decision

The plugin already draws a frame's shadows on a rectangle of their own, under
everything else in the frame, with a color at 1% (0007, 0132), where the frame
does not clip and has a spread or a drop shadow with no fill.

**The same rectangle is used where a frame has no fill that shows and every
shadow of it that shows is an inner one, whether the frame clips or not.** An
inner shadow lies inside the rectangle, so a frame that clips cuts nothing of
it off. Nothing else changes: it is read as before, from the frame and from
the rectangle, and the frame's corners and its size are the rectangle's.

## What it does not do

- A frame that clips, has no fill, and has an inner shadow beside a drop
  shadow stays as it is: the drop shadow of a rectangle inside a frame that
  clips would be cut off, and Figma draws that one from the frame.
- A text has no such rectangle. An inner shadow on words is not a box's.

## What it does to a set that exists

A set drawn before has the shadow on the frame, where it does not show. The
next write to that frame's shadows moves them; a sync that finds nothing to
write leaves them. Remove such a set and draw it again to see the ring.

## What was seen with it (2026-12-13, on the branch)

- **The lines: 2** (one of comment, one of code: `apartOn` in the plugin's
  `look.ts` is three lines where it was one). `pnpm size` on the branch: 11,002.
- **The plugin's test:** one new test: a frame that clips, with no fill and an
  inner shadow, gets the rectangle and has no effect of its own; one with a
  fill keeps the shadow; one with no fill and a drop shadow beside the inner
  one keeps both. All three read the same shadow back. It failed before the
  code. The check that a write changes nothing but what it names stays green.
- **The fourteenth system's Meter,** with this and the twelve other parked
  fixes: the track has its ring, round the part the fill leaves free, as the
  browser's (seen, as a second set beside the browser, removed after). So a
  color at 1% is enough for Figma to draw an inner shadow in full, as it is
  for a drop shadow.
- **Every folder:** status in all fifteen folders reads the same bytes with the
  thirteen parked fixes as with the eleven: the plugin reads the shadow from
  the frame and from the rectangle alike, and no read moves one.
- **Checks:** typecheck clean, `pnpm test` 761 of 761 on the branch, and 764 of
  764 on `thirteen-parked`, which holds it with the twelve others; `pnpm loop`
  17 of 17 there.
