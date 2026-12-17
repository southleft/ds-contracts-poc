# 0221. A ring, and what lies over it

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

Two faults of the rings a component has in focus.

- `ring-over-a-knob`. A browser draws an outline under what is positioned in the box, so a knob
  that is larger than its track covers the ring. The plugin drew the ring over everything.
  Seen on Chakra's switch, 9 of 64 variants.
- `shadow-of-a-clipped-box-with-no-fill`. Figma draws no drop shadow for a frame that clips and
  has no fill. A badge with `overflow: hidden` and a ring made of a shadow had no ring in the
  set, with "0 differ". Seen on shadcn/ui's Badge, in its outline, ghost and link looks.

## What was decided

1. A ring that lies outside its frame is drawn first, under every part. It covers nothing of
   its own frame, so nothing else changes. A ring drawn inside the edge (0191) stays over the
   parts.
2. A frame that clips, has no fill and has a drop shadow is clipped by the mask of the plugin's
   own that a frame with an outline has, and its shadows go on the rectangle of
   [0132](0132-a-shadow-on-a-box-with-no-background.md), under the mask.

A set drawn before keeps its order until it is drawn again: neither is a difference.
