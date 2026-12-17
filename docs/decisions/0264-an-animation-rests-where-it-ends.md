# 0264. An animation rests where it ends, a dash that covers its line is no dash, and a turned or mirrored layer is put back

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("I trust you to keep going until we meet those
goals"). The owner has not read it. Its first two points were written before any code for them; the third was found while
the first two were drawn, and written after its code.

## What was wrong

Polaris's check box (CF-b, 2026-12-15) draws its check as a line whose dashes are as
long as the line (`pathLength="1"`, `stroke-dasharray: 2`). Unchecked, the one dash is
moved off the line (`stroke-dashoffset: 2`). Checked, an animation moves it back
(`stroke-dashoffset: 0`) and stays there (`animation-fill-mode: forwards`).

The reader stops every animation, so that nothing moves while it reads
(`animation: none`). The checked box then rested where the animation starts: the
check undrawn. The check's box also stood turned upside down in every variant (the third point). And the markup carried the dashes as they are written. Figma's import
knows no `pathLength`, so it drew dashes two pixels long: the set showed a broken
check, first a small mark under the box and then a stroke like `↗`, where the
browser shows a whole check. The report said nothing of it: the facts agreed.

## Decision

1. **An animation is read where it ends.** The reader no longer takes animations away.
   It gives each no time and one turn (`STILL` in `render.ts`): one that fills forwards
   rests at its last frame, as it does in a browser a moment after the change, and one
   that does not rests where it would without it, as before. A spinner that turns
   forever turns once in no time and is read upright, as before.
2. **A line whose first dash covers all of it is drawn with no dashes**, and the
   undrawn line of 0145 is told the same way. Both count the dash as the line's
   `pathLength` scales it (`dashed` in the page of `render.ts`). A dash and a gap written as
   two equal numbers (`276.46 276.46`, as Carbon writes them) are one dash, and the test
   allows a hundredth of a pixel: the remainder of such decimals lands a hair under the
   dash. Found in the sweep: Carbon's stopped spinner ends with its dash off the circle,
   and Figma drew it as a full ring.
3. **A layer out of the layout that Figma turned or mirrored while its frame had no size
   is put back.** The check's box is held 2px in from each side of a frame that fills. `settle`
   in the plugin's `look.ts` sets such frames to hug for a moment, and one that holds only
   layers out of the layout hugs to nothing: Figma then turns the held layer by 180
   degrees, or mirrors it where only one of its sizes went past zero, and keeps that when
   the frame is large again. Every write did it again, so a sync that wrote `0deg` read
   `180deg` the next time; a mirror reads `0deg` and is seen only in the picture (the
   check stood above its box). `settle` now keeps each such layer's transform with its
   place, and puts it back where its box stands (`unflip`). The stand-in in `packages/plugin/test`
   turns the layer as Figma was seen to.

## What it costs

Three lines of source. A contract that exists, of a component with an animation that
fills forwards, moves to the animation's end: it comes as code's change, which sync
writes.
