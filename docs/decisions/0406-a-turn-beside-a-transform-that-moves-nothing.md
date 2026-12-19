# 0406: A turn beside a transform that moves nothing

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a tick drawn upright`. Visa's Nova check box draws its tick as a `::before` box with `rotate: 45deg` and `translate: 0 -1px`, and its
`transform` is `matrix(1, 0, 0, 1, 0, 0)`, what an animation read where it ends leaves (0264, 0302). 0100 reads the `rotate` property
only beside no transform at all, so the turn, the shift and the transform were each "not carried", and the set showed the tick upright
and lower than the browser's.

## The decision

A `transform` that is the matrix that moves nothing counts as none beside `rotate` and `translate` (`shift` in `code-look.ts`).
