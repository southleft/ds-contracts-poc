# 0361: A track as large as its items

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a track of pixels its items fill`. Circuit UI's loading button lays its three dots out in a grid that flows in columns: tracks
it does not state, each as large as what is in it, packed in the middle of a box as large as the button (`place-content: center`).
0234 reads such a track as its items only where every item stands in its cell where the track is packed. The dots keep the grid's
`normal`, a stretch, which moves nothing in a track as high as they are; the row was read as one that does not span its box: can't
compare. Figma drew the dots at the top left corner, in 20 of the
button's 80 variants. The pictures said so; nothing in the facts did.

## The decision

A grid's one track across the flow, as large as what is in it or stated in pixels, where every item in it is laid out at one size
across that is the track's, is a track as large as its items (0234): where the track is packed is where the items stand, whatever each item's own place in its cell (an item
as large as its cell stands the same at its start, middle or end). Said in `lane` in `code-look.ts`, beside `pack`.

Not where an item is smaller or larger than the track: its place in the cell then moves it, and stays as 0234 reads it.
Nor where the box states it is as large as what is in it (`fit-content`, 0111): the track is then the box, and nothing is left to pack
it in. A first form of this missed that, and Mantine's badge read its label as hugging, centered, in 35 of its 80 combinations.
