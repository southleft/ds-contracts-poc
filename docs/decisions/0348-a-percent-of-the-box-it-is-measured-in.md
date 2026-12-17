# 0348: A percent of the box it is measured in

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`room of a collapsed box`. 0218 reads the room a line keeps above and under one box alone in it by laying the outer box out as
high as what is in it (`height: auto`), so that a least height is not read as room. Ring UI's toggle has a track that is `height:
100%` of a wrapper 16px high, alone in its line with `vertical-align: -3px`. With the wrapper at `auto`, the track's percent had
nothing to be a percent of, it was laid out 0 high, and the whole line read as 16px of room above it. The set drew the track as a
sliver under a box 16px high, and its knob was gone. The pictures flagged it.

## What was decided

An outer box that states its own height, whose item in the line is sized in percent of it, is measured as it stands: its height is what the item is sized by,
so it cannot be taken away. The room is then where the browser puts the item in it (2px above the track).

Only a box that states its height: Geist's loading box, absolute and held by its four sides with no height of its own, read 0px of
room this way where the line is taller than the box, and its spinner was drawn low. Measured at `auto` as before, it is right.

## What it costs

Nothing new: such a box is measured at its own height, as a box with no item in the line always was.
