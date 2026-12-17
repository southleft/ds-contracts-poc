# 0256. A part painted on its parent's frame

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`a-part-painted-on-its-parents-frame`. Radix paints the Checkbox's box and the Switch's track with `::before` on a
bare button. The kit paints them on the frame itself. Once the root was paired (0254), the background, border,
radius and shadow of the box still differed in every combination: code gave them to a part the kit has no layer
for, and the kit gave them to the root, which code leaves bare. No hand could pair a pseudo-element with its
parent's frame.

## What was decided

1. **`bindings.figma.layer: "."` on a part says Figma paints it on its parent's frame.** Its background, border,
   radius, outline and shadow are read from that frame and written to it. Figma has no word on its other fields
   (size, place, layout, opacity): they are code's alone (`never` in `evaluate.ts`).
2. Its parent's paint is the part's in Figma: the parent's own background, border, radius, outline and shadow read
   at rest there.
3. Such a part is in no order of layers, and the tool makes no layer for it.

## What it does not do

A person writes the binding; the tool never does. Where the parent has paint of its own in code, both cannot be
drawn on one frame: the parent's reads as differing.
