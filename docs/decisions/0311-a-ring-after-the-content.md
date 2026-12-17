# 0311: A ring after the content

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Semantic UI's loading Button draws its spinner in two pseudo-elements: a gray ring in `::before`, and in `::after` a ring
whose top side alone is white. 0295 reads such a ring as a drawing of quarter arcs, but only on an element: it asked the
element's own children and size, which a pseudo-element has none of. The `::after` was read as a box with four borders,
600 values could not be compared, and the set had a plain gray ring where the browser has a white arc going round. The
pictures said so (59 of 120 the same).

## The decision

A `::before` or `::after` with no words is asked what 0295 asks of an element, with its size taken from its styles (the
border box). The drawing it makes stands in the pseudo-element's place, as for an element.

## Costs

A few words in `cutOf` and `shape` in `render.ts`, and a row of the case table.
