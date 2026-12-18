# 0379: A weight the stand-in lacks

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`a line that names no way out`. The NHS.UK stylesheet asks for Frutiger W01, which is licensed; the project stands Arial in for it, at 400
and 600, and names Arial in `figma.fonts`. Figma's Arial has Regular and Bold and no weight axis, so every text at 600 stopped the sync with
"Frutiger W01 has no style for weight 600 in this Figma file", and nothing said what a person can do.

## The decision

The line says what to do: name in `figma.fonts` a family Figma has at that weight, or one with a weight axis (for Arial, Arimo has the same
widths and every weight from 400 to 700). Nothing is drawn at another weight than code's: a heavier style is another look. Said in `font`
in core's `figma-look.ts`; the known limit in `docs/design.md` and the guide stays, with the way out beside it.
