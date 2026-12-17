# 0091: A number beside the component styles nothing

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the fifth real system read from a clean start. Not read by the
owner yet.

## What was seen

Sync changes a value in a CSS Module only where the stylesheet is the component's
own ([0037](0037-a-token-swapped-by-trying.md), [0088](0088-a-plain-value-changed-by-trying.md)):
one of the conditions is that the component's file exports nothing else, since
another export may be styled by the same rules and is not rendered in the trial.

An avatar of that system exports its default size beside the component
(`export const DEFAULT_AVATAR_SIZE = 20`). The stylesheet was refused: "also
exports DEFAULT_AVATAR_SIZE, which it may style". A number is styled by nothing.

## Decision

**An export that is a text, a number or true/false does not count as another
export.** Anything else does, as before: a function, a class, an object, a list.

## What it does not do

- An object or a list of plain values still counts: what is in it is not looked at.
- A file that exports a second component is refused as before, also where that
  component is only ever shown inside the first.
