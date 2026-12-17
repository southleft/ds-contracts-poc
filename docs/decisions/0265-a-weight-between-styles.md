# 0265. A weight between a font's styles, where Figma can draw it

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("I trust you to keep going until we meet those
goals"). The owner has not read it. This record was written before any code for it.

## What was wrong

Polaris (CF-b, 2026-12-15) sets its words in Inter at 450 and 550: Inter is a variable
font, and the browser draws any weight. Figma's Inter comes in nine named styles, and
the tool knew a weight only as one of those (`styleFor` in core). So 450 was "Inter has
no style for weight 450 in this Figma file", under "Needs attention" in every run: the
text was drawn at 400, and four of five sets never agreed (`348 differ` on the Badge,
all of them weights).

Figma draws a variable font at any point of its axes: a text's font takes
`variationSettings` (`{ wght: 450 }`), and `figma.getFontFamilyVariationAxes` says which
axes a family has. Inter in Figma has `wght` and `slnt` (read on 2026-12-15).

## Decision

1. **The plugin says which families take any weight.** Among the styles it sends for a
   family is the word `wght` (`AXIS` in core), where the family has that axis.
2. **A weight with no style of its own is the nearest style below it, at the weight.**
   Where the family takes any weight, 450 is written as `Regular` with `wght: 450`
   (`fontWeight` beside `fontStyle` in the write), and read back as the weight the
   text is drawn at. A family without the axis is named as before.

## What it costs

Three lines of source. A set drawn before, whose texts were drawn at the nearest style,
reads code's weight on its next sync, which writes it.
