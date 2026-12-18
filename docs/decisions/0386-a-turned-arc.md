# 0386: A turned arc

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`an arc at another turn`. BigDesign's spinner is a dashed circle with `transform: rotate(-90deg)` about its middle. 0290 writes a dashed
circle that shows one piece as that arc, and counted the piece from the circle's own start, leaving the turn out: the set's arc stood a
quarter turn from the browser's in every loading button.

## The decision

A turn the circle's styles give it about its own middle is added to the arc's angles (`turn` in `arc` in the page of `render.ts`). Any other
transform leaves the arc as it was.
