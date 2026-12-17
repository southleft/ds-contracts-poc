# 0276. The browser's own check box and radio button are drawings

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly 6's check box is the browser's own (`appearance: auto`), colored by
`accent-color`. The reader read the input as an empty box of 13 by 13 with no paint, and
Figma drew nothing there: the set had its label and no box, with "0 differ". The picture
check said so.

## Decision

**An `input` of type checkbox or radio that the browser draws itself (`appearance: auto`) is
a drawing of what Chrome draws** (`native` beside `cutOf` in the page of `render.ts`, with
`data-cut="native"`), at its size, by its state:

- a box with corners of 2px and a gray line (`#767676`) on white; checked or indeterminate,
  filled with `accent-color` (Chrome's `#0075ff` where it is `auto`), with a white tick or bar
  0.16 of its height wide;
- a radio button the same as a circle, with a dot of 0.3 of its width when checked;
- disabled, in Chrome's grays (`#d1d1d1` line and fill, `#f8f8f8` paper, `#ededed` mark).

As other cut drawings (0230), it is read for a new contract or one with `data-cut`. These
are the numbers of Chrome's light look, measured at eight times the size on 2026-12-15; a
dark scheme or another browser draws its own, which is in the known limits.

## What it costs

A dozen lines in the page and a row of the case table.
