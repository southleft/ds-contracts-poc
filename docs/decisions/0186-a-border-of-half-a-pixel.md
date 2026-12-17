# 0186. Code is read on a screen with two pixels to each CSS pixel

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`half a pixel`. A browser rounds the width of a border and of an outline down to whole pixels of the
screen, in what it draws and in what it answers. The reader's page had one screen pixel to a CSS
pixel, so `4.5px` read `4px`, `8.5px` read `8px` and `1.5px` read `1px`. A quote in the kit has a
border of 4.5px at one size: the stylesheet written for it was right, was read back as 4px, and was
taken out as unproven, with a `By hand` line (seen on 2026-12-13). From code it is the same: a border
of 1.5px was drawn 1px in Figma.

## What was decided

The browser is started for a screen with two pixels to a CSS pixel, as nearly every screen a designer
works on has. Halves are then read as they are written. It has to be told at its start: told to the
page alone, the browser still rounds to whole pixels (tried on 2026-12-13). The page itself goes on
at one, so the pictures held beside Figma's keep their size.

A width between two halves (`1.25px`) is still rounded, as it is on such a screen.
