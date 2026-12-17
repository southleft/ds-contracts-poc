# 0020. A box that clips and has an outline is clipped with a mask

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator asked for this piece on that day: "a mask in place of 'Clip
content' only for a box that both clips and has an outline; every other box that clips
keeps 'Clip content'. Try it against Figma first. Say in the record what a designer sees
in the layers, and what the tool reads and does when a designer turns 'Clip content' on
for such a frame."

[0018](0018-clipping.md) left one case wrong. In Figma a frame that clips cuts off its
own layers, and the outline is one of them ([0011](0011-outline.md)). In code `overflow`
cuts off what is in the box, never the box's own outline. So a button with `overflow:
hidden` and a focus ring lost its ring in Figma.

## Decision

**A frame that both clips and has an outline is clipped by a mask, not by "Clip
content".** Every other frame that clips keeps "Clip content". Nothing changes in the
contract: `overflow` is `hidden` either way.

The mask is a rectangle the plugin makes: as large as the frame, with the frame's
corners, out of its layout, held to all four edges, and marked as the plugin's. In Figma
a mask cuts off the layers over it in the same frame and nothing under it. So the plugin
puts the outline under the mask, and the parts stay over it.

Tried against Figma on 2026-12-06, before this record, on the fixture's Toast, given an
outline and `overflow: hidden` by a hand edit of its contract: the outline and the
shadow show in full, a line placed above the Toast's top edge is cut off, and nothing in
the Toast's layout moves. With the outline taken away again, the mask goes, the frame
gets "Clip content", and the line is still cut off.

### What a designer sees in the layers

Under such a frame, from the bottom up:

1. `shadow`, where the frame has a shadow with a spread: with a mask the frame itself
   does not clip, so its shadows are on their rectangle ([0018](0018-clipping.md)).
2. `outline`, the frame that draws the outline.
3. `clip`, the mask: a rectangle that is set to mask.
4. The parts, which the mask cuts off.

"Clip content" is off on the frame.

### When the frame gets or loses its outline

The plugin settles how a frame clips each time it writes to it, once the outline is
known. A frame that gets an outline (a focus state) goes from "Clip content" to the mask;
one that loses it goes back. Its shadows move with it. So the variants of one set can
differ: a button at rest has "Clip content", the same button under focus has the mask.

### What the tool reads, and does, when a designer changes it

- **A frame with the mask reads `hidden`**, as a frame with "Clip content" does.
- **A designer turns "Clip content" on for a frame that has the mask.** The frame still
  reads `hidden`, so nothing differs and nothing is written. The outline is cut off in
  Figma, and the tool says so under `not carried`: "Clip content" on a frame the tool
  clips with a mask. The next time the tool writes to that frame it turns "Clip content"
  off again.
- **A designer deletes the mask.** The frame reads `visible`: the designer has stopped it
  clipping. The contract takes that, and code gets a line.
- **A designer turns "Clip content" on for a frame that has an outline and no mask.**
  The frame reads `hidden`; the contract takes it. The outline is cut off until the tool
  next writes to that frame, when it changes to the mask.

## Outside the decision

- **An outline that lies inside the box** (a distance below zero) is drawn under the
  parts where the frame has a mask. A browser draws it over them. Listed under "Known
  limits".
- **A placed part that should stick out of a box that clips**: it does not in code
  either.
- **Clipping at the inside of the border.** The mask, like "Clip content", clips at the
  outer edge of the frame. In code the clip is at the inside of the border. Listed under
  "Known limits".

## Changing it

A new numbered record in this folder.
