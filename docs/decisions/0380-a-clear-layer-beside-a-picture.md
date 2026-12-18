# 0380: A clear layer beside a picture

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a picture read as no picture`. USWDS writes each icon of its alert as a mask on a `::before`, and the tick of its check box as a
background picture on the label's `::before`, each with a second layer beside it: `linear-gradient(transparent, transparent)`, a
fallback that draws nothing. With two layers neither reading took the picture: the alert's mask read as a box cut to a shape, and the
set had a black square where code has an icon; the tick was left out, and the checked box was a blue square with no mark. A picture on a
`::before` or `::after` was not read at all (0135 and 0332 asked elements only).

## The decision

A layer of a background or a mask that is a gradient clear all along draws nothing and is left out before either is read (`drawsOnly`
in the page of `render.ts`, shared with the step that loads the pictures). The mask of 0271 asks its size, place and repeat at the
drawing's own place in their lists, and a size that is the box's own counts as `contain`. A `::before` or `::after` whose background
shows one picture wholly inside it gets that picture as a part of its own, a drawing where it is one, as an element's has since 0135.
