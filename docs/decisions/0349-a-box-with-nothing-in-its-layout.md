# 0349: All of a box set in pixels, alone in its line

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`fill across a margin box`. A size in percent of a box set in pixels is those pixels (0107), but `100%` stays "fill", so that a
layer fills its frame. Ring UI's toggle track is an `inline-block` at `100%` of a wrapper set at 24 by 16 pixels, alone in its line:
0218 puts the room the line keeps above it into a box of its own (`margin`) between the track and the wrapper. The track then filled
that box, which hugged nothing, and was drawn 2px wide.

## What was decided

`100%` on an element that stands in a line (`inline-block`, `inline-flex`, `inline-grid`) in a box that states that size in pixels,
where the line moves it off the box's top or bottom, is those pixels, as any other percent of such a box is: 0218 puts the room
between them into a box of its own, so the frame it stands in is not the box it is a percent of. Not the box a component is mounted
in, as for 0107: a component's own root at `100%` of it is what fills.

Tried first: taking a box whose parts are all out of the layout as one with no part, which gave the track its laid-out size. Geist's
loading box has the same shape, and there the laid-out width is that of the reader's sample words: its spinner was drawn 89px wide in
a button 64px wide. A sweep of the beta folders found it. And then any such `100%`: the sweep found a component's root at `100%` of its mount, which
then read another width at each width it was shown at (six inputs), and Cloudscape's icon spans flush in their 12px box, which fill.

## What it costs

Nothing: such an element is laid out at those pixels in every mount where its box is.
