# 0213. Where a part of some variants stands

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's select has the words "Select..." and an arrow, and in the variants where something is chosen the
chosen text and an arrow. The default variant is of the first kind. A part only other variants have was
put after all of the default's (0078), so the contract had the words, the arrow, the chosen text. The
written component showed the arrow to the left of the chosen text in 72 variants. The facts said `0 differ`:
the order was one of the values that can't be compared, because the words have no layer there.

## What was decided

- A part that only other variants have stands where the variant that has it puts it: before the first
  layer after it that the contract has too, or else after all of them.
- A contract that exists keeps its order. A person moves the part, or makes the contract again.
