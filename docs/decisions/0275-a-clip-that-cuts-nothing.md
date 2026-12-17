# 0275. A clip that cuts nothing of what flows in it does not hold what is placed further up

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly's label draws its pill, background and border, as a `::before` of its content
span, placed against the label (`position: absolute; inset: 0`). The span has
`overflow: hidden`. A browser clips with it only what the span holds as their containing
block, so the pill shows whole. The reader holds such a thing against the box it is in
(0174), and Figma's frame for the span clips everything in it: the set had the words on a
square of color the size of the words, with no border. Seen on PatternFly's Label, read cold.

## Decision

**A box that clips, where nothing that flows in it passes its edges and something in it is
placed against a box further up, is read as not clipping** (`overflow: visible`, in `read`
in the page of `render.ts`): what it clips in the browser is nothing, and what it holds
further up is drawn whole. A box that clips something of its own keeps its clip.

## What it costs

One line in the page's `read` and a row of the case table.
