# 0203. Back to its own size

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`change width of design-inner-shadow from 12px to own`. A kit's Badge shows an icon at 12px in its
smallest size and at the icon's own size in the two others. A new stylesheet had a rule for the 12px
and none for the others: "own" is no value of CSS, and a rule that has spoken is not taken back by
saying nothing. 992 values were left by hand. Seen on 2026-12-13.

## What was decided

- Where a rule gives a component in another its own size or color again, the new stylesheet says the
  value that component's contract has there, and the render proves it as it proves every line.
- Only where that contract has one such value. Where it changes with that component's options it is left
  by hand, and said.
