# 0254. A root inside the variant

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`a-root-inside-the-variant`. Radix's Checkbox is a 16px box. Each variant of the kit's Checkbox set is a row: a
container 16 by 20, with the box in it, and a label beside it that a property shows. The Switch is drawn the same
way. A contract's root was always the variant's own frame, so the box was held against the row: 875 values
differed (its height, its gap, how it places its items). Neither side was wrong, and no hand could pair them. A
`--prefer code` would have made the kit's row 16px high, with its label cut off.

## What was decided

1. **`bindings.figma.layer` on the root part names the layer in each variant that is the root**, by its path
   (0059). That layer is read and written as the root. Every other part is found under it (`layersOf` and
   `pathOf` in `figma-look.ts`).
2. The variant's own frame and everything in it that is not on the path are the set's alone. Nothing compares
   them, and nothing is written to them.
3. The tool makes no root layer at a path. Where a variant has no such layer, the line of 0059 says so, and the
   variant is not drawn.

## What it does not do

A person writes the binding; the tool never does. A set the tool draws itself still has the root as its
variants' own frames.
