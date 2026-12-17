# 0207. Dashes of another length

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`its dashes are not the ones a browser draws for a border this wide (5, 5)`. Figma lets a designer set
the length of a dash, and CSS does not. A dashed border whose dashes are 5px long read can't compare,
and the new component had a solid one.

## What was decided

- It is dashed. Where the dash is no longer than the border is wide, it is dotted.
- The length is named under "Not carried". Nothing is written to Figma for it: a border that is dashed
  on every side keeps the designer's dashes.
