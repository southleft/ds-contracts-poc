# 0233. A part that is turned in the layout

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

0100 carries a turn for a part that is out of the layout, and for no other: a browser leaves the room of
the upright box, and Figma makes room for the turned one. That left out every chevron that points the other
way while its list is open, which stands in a row and is turned by 180 degrees, or by 90. And a kit's Slider
is drawn lying down and turned by 90 degrees to stand up, its track in an auto layout: 432 values
differed, and the set could not be made in code.

## What was decided

A part in the layout has its turn compared where both make the same room for it:

- a turn by 180 degrees, always;
- a turn by 90 degrees either way of a part that is as wide as it is high;
- a turn by 90 degrees of any other part, where its margins make up the difference: half of how much
  higher than wide it is at its left and its right, and half of how much wider than high above and under
  it. The turned part then takes the room it covers. Those margins are part of the turn. They are no gap and
  no padding.

A new stylesheet writes a turn by 90 degrees with those margins, as a `calc` of the part's two sizes, which
it keeps in two custom properties beside the sizes. Figma's own value needs nothing new: it is the layer's
rotation, as before.

## What it does not do

- Any other turn in the layout (45 degrees), and a turn with a shift, still read can't compare, and the
  report says so.
- A part that fills its box and is turned by 90 degrees gets no margins in a new stylesheet: its size is
  not known there. It is left by hand.
- The component's own element has no turn.

## Seen once it was built

- In Figma, "fill" on a layer turned by 90 degrees speaks of the sides of its frame and not of its own two
  sizes: the Slider's track said "fill" along the side it already covers with its height. Such a layer
  reads the size it stands at. Before that, 81 values still differed.
- A quarter turn one way and three quarters the other are one turn: 270 degrees reads as -90, and -180 as
  180.
  A contract says it the same way: 270deg is refused, with the spelling to write. A contract made before
  this may say -180deg; it is read, shows as one difference, and a sync settles it (the kit's Spinner and
  Tooltip).
- The kit's Slider: 0 differ, and 432 of 432 variants look the same. Upright ones were looked at beside the
  browser.
- Drawn from code into a real Figma file: a chevron turned by 180 and by 90, a bar with a gradient by 180
  and by 90 with its margins, and a square with one thick side by 90 and by 180, in a row with words. All
  three variants look the same, and nothing differs in the next run.
- In 18 folders with real systems no count of differences and no picture changed.
