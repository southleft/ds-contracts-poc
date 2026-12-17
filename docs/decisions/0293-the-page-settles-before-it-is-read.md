# 0293. The page settles before it is read

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Elastic's EUI Callout chooses its layout from its own width, in a `ResizeObserver`: at 400px or
less it puts an attribute on its element, and its styles turn on that attribute. The reader gives
each mount its width (0050) and then reads it, as soon as the fonts are in. An observer answers only
at the browser's next frame, so one reading saw the attribute and another did not: `generate` wrote
a column with a 12px gap, and the `status` after the draw read a row with a 40px gap, 64 values
"changed in code" that no one changed. The set drawn from the first reading had the title beside the
words and no icon at the small size. The tool's rule is the same input, the same bytes out.

## Decision

**After the widths are given and the fonts are in, the page is read only once a frame has passed
with nothing in it changed** (`settled` in `render.ts`): a `MutationObserver` over the page counts
the frames, and every change starts the count again. At most 20 frames are waited, and at most a
second: a page that never stops changing (an animation a script drives) is read then, as before. The
pictures of a set (0162) are taken after the same wait.

## What it costs

A few lines in the reader and a test of a component that sets an attribute from its width.
