# 0285. A font counts only where it draws words

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

A dry run that would draw a new set names the families the Figma file cannot use (0117). It
took the family of every element of every mount (`families` in core's `code-look.ts`). Gestalt
gives its font to its text elements alone, so its boxes keep the browser's default, Times, and
the dry run for three of five sets said `"Times" is not a font this Figma file can use, so its
text would not be drawn as code has it`. No text of theirs is in Times. A user who follows the
line names a stand-in for a font nothing draws.

## Decision

**A family is one of a component's fonts only where an element that has it shows words of its
own** (`text` on the raw node), or is a field (an input, a text area, a select, a placeholder), which shows its value
or its placeholder (not a check box, a radio button, a slider or the like, which show no letters). A box with no words draws no letters in any font. Found by the sweep: AntInput, whose words are its
placeholder, had lost the line that says its words are in another font.

## What it costs

One condition in `families` and a line of its test.
