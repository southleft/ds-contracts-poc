# 0180. The marks two options bring are one part

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`marks`. A component shows no mark at rest, a check where its status is "finished" and a cross
where it is "error". Each is another drawing with the same class. Held as two elements
([0084](0084-an-element-only-some-options-show.md)), neither has a class of its own, so neither got a part, and
the set had no mark at all. Seen on the first system's ProgressBar.

## What was decided

Where one option brought a drawing and another option brings a drawing with the very same classes,
they are one part. It shows another drawing for each of the two options, in the field the contract
has for that ([0139](0139-a-drawing-for-each-combination.md)).

Two drawings with other classes, or with none, stay two elements, as before.
