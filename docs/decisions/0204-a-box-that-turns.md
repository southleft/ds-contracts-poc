# 0204. A box that turns

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`change width of data-container from hug to fill (24 of 36 combinations)`. A kit's list item is a row in
one orientation and a column in the other, and its content fills the width in both. In a stylesheet
that is two things: an item of a row grows, an item of a column is stretched. The contract says it
once, for both, so the writer could not tell which to write and wrote neither. Seen on 2026-12-13.

## What was decided

- Where a size is said for combinations in which the box around the part is a row in some and a column
  in others, and one prop tells the two apart, it is written once for each option of that prop, with
  what its direction asks for.
- Where no one prop tells them apart it is left by hand, as before.
