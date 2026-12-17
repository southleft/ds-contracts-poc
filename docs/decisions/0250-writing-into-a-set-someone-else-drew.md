# 0250. Writing into a set someone else drew

- **Date:** 2026-12-15
- **Decided by:** the agent, on the owner's word of 2026-12-15 ("Yes, duplicate it": a copy of a kit that the tool
  may write to, to try the start from both sides all the way through)
- **Status:** decided

## What is wrong

The first write into a set the tool did not draw (a kit's Kbd, paired with a library's Kbd and settled with
`--prefer code`) left 13 values that differ, and every later sync said it would write them again. Three faults:

- `a-binding-that-stays`. The kit bound the Kbd's padding to a variable worth 8. Code says a plain 8px. The plugin
  writes 8 over the bound 8, believing that a plain value takes the binding away, and Figma keeps the binding where
  the number does not change. The set never settles.
- `a-spread-lost-with-the-clip`. The kit's Kbd clips; the library's does not. Figma takes a shadow's spread only on a
  frame that clips and has a fill. A write that ended the clipping found the frame's shadows with their spread gone,
  so the plugin left them on the frame, and a ring of 0.48px became a ring of nothing. A drawn set never meets it:
  the plugin draws its shadows after it has decided the clipping.
- `a-spread-lost-with-its-color`. With the first two fixed, the ring was still drawn with no spread. In the plugin,
  `setBoundVariableForEffect` gives the shadow back with a spread of 0 (asked of the running plugin on 2026-12-15:
  0.48 in, 0 out, API 1.0.0; the connector's own scripts keep it). So every shadow whose color is a token lost its
  spread, in every set the plugin has drawn since 0243, on a frame or on the rectangle of 0132 alike.

## What was decided

1. **A plain number written over a bound field takes the binding away**, whether the number changes or not. A field
   the write binds again is bound after, as before.
2. **Where a write changes whether a frame clips, its shadows are taken as they were before**, and put where they
   can be drawn: on the frame where it clips, or on the rectangle of 0132.
3. **A shadow whose color (or offset, or blur) is bound keeps the spread it was given**: the plugin puts it back
   after each binding. A spread that is bound itself is the variable's.
4. The plugin's stand-in for Figma in the tests does the same as Figma in all three: it keeps a binding under the
   same number, a frame that does not clip reads the spread of its shadows as 0 (what was seen; the typings also
   name a fill), and binding a shadow's color gives it back with no spread.

## What it does not do

It does not change a variable in the kit, or make one: what a set's binding stood for stays in the file.
