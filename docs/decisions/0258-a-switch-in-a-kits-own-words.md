# 0258. A switch in a kit's own words

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`a-switch-in-a-kits-own-words`. Radix's Switch takes `checked` as true or false. The kit draws it as a variant
property `status` with the options "unchecked ✦" and "checked". The contract could not say so: only an option prop
could name its labels in Figma (`only an enum can map its values`), and that was in the known limits.

## What was decided

1. **A true/false prop drawn as a variant (`"kind": "VARIANT"`) can map `false` and `true` to labels** in
   `bindings.figma.values`, as an option prop does.
2. A new property is drawn with those labels. A read states them only where they are not true and false in some
   case (0199), so a switch with no such map reads as it did.

## What it does not do

The tool never writes the map itself. A person writes it.
