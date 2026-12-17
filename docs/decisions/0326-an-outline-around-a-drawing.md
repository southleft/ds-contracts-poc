# 0326: An outline around a drawing

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Atlassian's Checkbox draws its focus ring as an outline on the `svg` of its box (`outline: 2px solid`, set through a
custom property when the label has the focus within it). A drawing's fields have no outline, and the outline was in no
list of what is watched, so it went without a word: the set's focused variants had no ring, the facts agreed, and only
the picture check said 4 of 20 variants looked different.

## The decision

A gap gets a name first: an outline on a drawing is "not carried", with its width and style. Carrying it would put a
ring on the drawing's layer in Figma, whose markup the read takes back as the drawing: that is a change of its own.

## Costs

Two lines in core and a row of the case table.
