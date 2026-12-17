# 0208. Two of one component, side by side

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`change right of scroll-bar from auto to 0px`. A kit's scroll area has two scroll bars, one down and one
across. In the stylesheet of the new component both were `[data-scope="ScrollBar"]`, so each rule was
for both, the proof threw most of them out, and neither bar had its place. A menu with five items and a
table with eleven rows are the same case.

## What was decided

- Where a box has more than one of a component, each is found by which of them it is:
  `:nth-child(2 of [data-scope="ScrollBar"])`. Every browser has that since 2023.
- One alone in its box is found by its mark alone, as before.
