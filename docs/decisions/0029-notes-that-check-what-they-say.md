# 0029. Notes that check what they say, and a border that cannot be drawn

Date: 2026-12-06. Decided by the owner's coordinator, on the worker's end-of-climb report
of that day. Built by the agent.

The plugin keeps nine notes in the Figma file, as plugin data on layers. The report read
the plugin's code for what happens to each when a designer copies its layer, edits what
it is about, or deletes it. Two notes could make the tool read something that is no
longer there, and one could point at the wrong layer. A fourth thing came from the same
report: a border the tool cannot draw left a difference that came back after every sync.
The coordinator's word on that: a sync that never settles is worse than a named gap.

This narrows [0011](0011-outline.md), [0015](0015-out-of-flow.md),
[0020](0020-clip-with-a-mask.md) and [0028](0028-border-colors-by-side-and-dashes.md).

## Decision

**A note counts only while what it says still holds.**

- **`dsc-ring`** holds the variable an outline's distance came from, since Figma cannot
  bind a position. The plugin names that variable for `outline-offset` only while the
  outline stands at the distance the variable is worth now. Before, it named the
  variable whatever the distance was, so a designer who moved the outline was not seen.
- **`dsc-place`** holds the variable a layer's distance to a side came from. It already
  checked the distance, against the number it had noted when it wrote. It now checks
  against what the variable is worth now, as `dsc-ring` does: one rule for both. So a
  variable whose value is changed in Figma no longer reads as the token on a layer that
  did not move.
- **`dsc-mask`** marks the rectangle a frame is clipped with. The frame reads as
  clipping only while that rectangle is a mask. Before, the note alone counted, so a
  frame read `hidden` after a designer turned "Use as mask" off. Such a rectangle is
  still the tool's: it is left out of the parts, made a mask again when the frame is to
  clip that way, and removed when it is not.
- **`dsc-part`** marks a layer with the name it was written under, so a rename does not
  lose it. A layer is taken by its mark only when no other layer under the same frame
  carries the same mark. Where two do (a designer copied the layer, or pasted one in
  from another set), neither is taken, by mark or by name: the part and every part
  under it read `can't compare`, with the reason, and nothing is written to them or
  drawn in their place. The report says which layers, so a person can delete one.

**A border the tool cannot draw is not read in part.**

Where code's border has colors Figma cannot draw (they differ from left to right and
from top to bottom too) or a color the tool cannot read, its widths and its style read
`can't compare` with the same reason, as its colors do. Before, the widths were read and
written with no color, which is no border in Figma, so Figma read them as nothing and
they differed again after every sync. The border is a named gap as a whole. The frame is
then drawn with no border, so it is smaller in Figma by the border's widths.

## Outside the decision

- **`dsc-icon`** can still outlive what it says where a designer takes the fill or the
  stroke off a shape inside a drawing the tool made: the next write of the color puts
  it back. Left as it is: listed under "Known limits".
- **`dsc`, `dsc-pending`, `dsc-shade`, `dsc-grade`** go with their layer, or already
  check what they say.
- Whether Figma keeps plugin data on a copy is relied on from its documentation. None of
  the designer's moves was made in Figma's own panels. The two guards in the plugin
  were tried once with a change the plugin made for the trial, and removed again.

## Changing it

A new numbered record in this folder.
