# 0195. An icon is one drawing

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`it scales with its frame`. A kit's icon is a component of 16 by 16 with no auto layout, and in it one
or more shapes that scale with it. Read layer by layer, the component written from it had each shape in
the top left corner, since where a layer that scales stands is no value, and an icon at another size
kept the size of its shapes. The kit's blending-mode icon stood 3px left and 2px high, with "0 differ";
the picture said it (0 of 1 variants the same). Seen on 2026-12-13.

## What was decided

- A component, or a variant of a set, that has no auto layout and holds nothing but shapes of one color
  is read as a frame with one drawing in it, named `drawing`: Figma's own SVG of the whole component.
  The drawing fills the frame, so it stands right and grows with it. That is also how the tool reads an
  icon a person wrote in code, whose `svg` is its own element.
- It is read only, as every drawing a designer made is (0082).
- A drawing the tool drew is read as before, and so is a frame inside a set that holds shapes.

## What was looked at and left

Reading "scale" as a share of the frame for every layer. Nothing but drawings scales that way in CSS.
