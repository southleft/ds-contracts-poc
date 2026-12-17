# 0217. A clip at the outer edge of a border

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's progress bar has a border inside its frame, clips what is in it, and its bar lies over that border.
Figma clips at the frame's outer edge, so the bar is as high as the frame. `overflow: hidden` clips inside
the border, so in code the bar lost a pixel above and under it. The facts said `0 differ`, and 30 of 108
pictures were not the same.

## What was decided

- In a new component, a box that clips, has a border and holds a part that reaches into that border is clipped with
  `clip-path: border-box`, which cuts where Figma does and follows the corners. A box with a shadow around it or an
  outline keeps `overflow: hidden`: that path would cut those off too.
- `clip-path: border-box` reads as `overflow: hidden`, like any other clip.
