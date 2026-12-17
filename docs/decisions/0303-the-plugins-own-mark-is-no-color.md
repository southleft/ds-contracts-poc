# 0303. The plugin's own mark is no color

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

The plugin draws a drawing from its markup with the text color as a color no drawing has, `#010203`, so
that it finds again the shapes that take the text color (0082), and then gives them the color the write
names. Where the write names none, the shapes keep the mark. Read back, the mark was the drawing's color
in Figma, and the run that draws a set gives the contract what Figma has where it says nothing: Twilio
Paste's spinner, whose every value code could not compare (0302), had `color: #010203` in its contract
and was drawn near black, where the browser draws it gray-blue. The pictures passed it: the spinner is
small and its ring a quarter seen.

## Decision

**A drawing whose shapes still show the plugin's mark has no color to read**: the plugin says can't
compare ("no color has been written to it yet"), as it does where nothing in it takes the text color.
The contract then takes nothing from Figma there, and the report counts the value.
**And sync writes the agreed color to it**: a side whose only word is that nothing was written to it yet is
given the contract's value (`UNWRITTEN` in core's `protocol.ts`, asked in `mergeLook`). Any other reason a
side gives no value stays that side's, and nothing is written there.

## What it costs

One line in `readLayer` in the plugin's `look.ts`, a word in core and two lines in `mergeLook`, a case in
`packages/plugin/test` and one in core's test of the merge.
