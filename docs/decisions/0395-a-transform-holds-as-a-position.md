# 0395: A transform holds as a position does

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a loader under its words`. Razorpay Blade's button shows its loading dots in a box out of the layout, held to all four sides of the box it is in.
That box has no position of its own; a transform (framer-motion's, for the press) makes it the box the loader is placed against. Since 0049 such
a box was named, `the box it is in holds it by a transform, a filter or the like, with no position of its own, which is not carried`, and the
loader was drawn in the flow under the hidden words: every loading button in the set was taller, with its dots at the bottom. The pictures said so.

## The decision

A box with a transform, a filter, a perspective, `contain` or a `will-change` of one of those holds what is placed in it as one with a position of
its own does (`inset` in `code-look.ts`), for `position: fixed` too, which such a box holds as well. Figma places a layer out of the layout against
its frame either way. The rows of the case table that named the gap (L04 to L09, L13, L23, B08) now read the sides.
