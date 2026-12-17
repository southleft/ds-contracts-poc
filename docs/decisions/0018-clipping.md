# 0018. Clipping, and a shadow with a spread

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator asked for this piece on that day: "Find a way to draw a spread
that does not cut off what sticks out (for example the shadow on a layer of its own held
to all four edges, as you did for the outline), and carry `overflow: hidden` as clip
content in the same piece, so clipping means what code says. Say in the record what the
other choices were."

Two things the tool carries fought each other. Figma draws the spread of a shadow only on
a frame that clips what is in it, so the plugin turned clipping on for a frame whose
shadow has a spread ([0007](0007-shadows.md)). A frame that clips cuts off its outline,
which is a layer in it ([0011](0011-outline.md)), and any part that sticks out
([0015](0015-out-of-flow.md)). A ring made with a spread and a focus outline are a usual
pair. And clipping in Figma said nothing about code: `overflow` was not read.

## Decision

**1. A box carries one more field, `overflow`: `visible` or `hidden`.** In Figma it is
"Clip content" on the frame, and nothing else turns that on or off.

- In code `hidden` is `overflow: hidden` and `clip`, and also `auto` and `scroll`: all
  four cut off what sticks out of the box. Two values that differ (`hidden auto`) read
  `can't compare`.

**2. On a frame that does not clip, shadows of which one has a spread are drawn on a
layer of their own.** The plugin puts a rectangle under everything else in the frame,
out of its layout, held to all four edges, with the frame's corners. Figma draws a
spread on a rectangle whatever the frame around it does. All of the frame's shadows go
on it, inner ones too, so they stay one list in one order. Under everything else in the
frame is also where CSS draws an inner shadow: over the background, under what is in
the box.

- The rectangle has the frame's own color at 1%, and its outer shadows are not drawn
  behind it, so nothing of it shows, as a CSS shadow does not show under its box. Seen
  live on 2026-12-06: at 1% Figma draws the shadows at full strength, outer and inner,
  with their spread; an inner shadow with a spread on a frame that does not clip is not
  drawn at all.
- The plugin marks the rectangle and reads the frame's shadows from it.
- On a frame that clips, all shadows are on the frame itself, where Figma draws them
  outside the clip, spread and all. The plugin moves them when `overflow` changes.
- Shadows of which none has a spread stay on the frame, as before.

## The other choices

- **Leave it: clip where there is a spread.** What sticks out is cut off, and clipping
  means two things.
- **Draw a spread with no blur and no shift as a second ring**, the way an outline is
  drawn. It covers the usual hairline ring and nothing else: a spread with a blur would
  still need clipping.
- **Clip with a mask instead of "Clip content"**: a marked shape at the bottom of the
  frame that masks what is over it, with the shadow and the outline under it. That would
  also keep an outline around a box that clips (see below). It was not taken: a mask is
  not what a designer looks for when a frame clips, and the coordinator asked for clip
  content.
- **Put every shadow on a layer of its own, always.** One way to draw instead of two,
  but a layer more in every frame that has a shadow, for nothing where there is no
  spread.

## Outside the decision

- **An outline around a box that clips is cut off in Figma.** The outline is a layer in
  the frame, and a frame that clips cuts off its own layers. In code `overflow` does not
  cut off the box's own outline. Listed under "Known limits".
- **Where an inner shadow starts.** In Figma it starts at the outer edge of the frame,
  under the border. In CSS it starts inside the border. Listed under "Known limits".
- **`overflow` that scrolls**: `auto` and `scroll` read `hidden`. A scroll bar is not
  drawn.
- **`clip-path`, masks, and `overflow` on a text** are not read.

## Changing it

A new numbered record in this folder.
