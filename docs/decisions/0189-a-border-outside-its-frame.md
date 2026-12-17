# 0189. A border outside its frame is an outline

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`a border outside`. In Figma a border can be drawn outside its frame, where it takes no room. The tool
read it as any other border and said "a border that is not inside" under "Not carried". In a component
written from such a set the border was inside the box. Every focus ring of the kit, and the knobs of
its slider and its switch, are drawn that way, and the sides agreed with "0 differ" (seen on
2026-12-13): a ring around a control had become a line over its edge.

## What was decided

- A border outside its frame, of one color and one width on all four sides, not dashed and in no
  layout, reads as an outline at a distance of 0: its width, its color and their variables. The frame
  has then no border. This is what CSS says with `outline`: outside the box, no room, round where the
  box is round. It is no longer named under "Not carried".
- What sync writes to such an outline goes into the designer's own border, which stays outside. Where
  the contract gives it a distance, or gives the frame a border of its own besides, Figma has no room
  for the two on one frame: the outline moves to the layer the tool draws outlines as.
- A frame that clips does not cut off its own border, so such a frame keeps "Clip content" and needs
  no mask.
- A border outside on some sides only, or in the middle of the edge, stays a border and stays named.
  The box in code is then larger by it.
