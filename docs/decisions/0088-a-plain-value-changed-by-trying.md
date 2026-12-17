# 0088: A plain value changed in a CSS Module, by trying

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), part C: a change, either way, with no hand. Not read by the owner yet.
It widens [0037](0037-a-token-swapped-by-trying.md) and changes nothing else in it.

## What was seen

A designer's change reaches the contract by itself. To code it reaches as a line
for a person, except one token for another (0037). The line seen most in the beta
work was not that one: a designer types a number. A padding of 20, a corner of 6
where a token stood, a color picked by hand. Each was a `By hand` line, and the
live loop plays the person who makes it.

The way 0037 decides needs nothing about tokens: change one place in the
stylesheet, render the whole component, and write only where the look is then
exactly what was asked and nothing else moved.

## Decision

**Sync changes a value in a stylesheet wherever 0037 lets it change a token: any
value code has for any value it is asked to have.** A token for a plain value, a
plain value for a token, a plain value for another. The stylesheets (a CSS Module
that styles this component alone), the trial, what passes, the eight places and
the notes are 0037's.

- **A place for a token** is as before: `var(--name)`, with no fallback, outside
  comments.
- **A place for a plain value** is where a declaration's value has it written as
  the contract has it: `12px`, `600`, `center`, `#2563eb` (in either case), as a
  word of its own, outside comments. Only declarations of a property that can
  set the field are looked at: one whose name has the first word of the field's
  name in it (`padding`, `padding-inline` for `padding-left`; `border-radius`
  for a corner), and a custom property.
- **Which fields.** Those whose property has the field's own name and takes the
  contract's value as it is: the ones a new stylesheet is written from (0040). A
  size that hugs or fills, a place, and "shown" are not among them, and stay by
  hand. A token for a token is tried on every field, as before.
- **What is written** in its place: the value code is asked to have, made from
  the contract's value the way a new stylesheet's lines are, never passed on as
  it came. A token is written `var(--name)`.
- **A shorthand** is one place. `padding: 8px 12px` passes for `12px` where both
  sides were asked to change, and fails where one was: the other moved unasked.
- **The line** names both: `src/Badge/Badge.module.css: now uses 6px in place of
  --radius-full (line 12)`.

## What it does not do

- A value the stylesheet writes another way is no place: `0.75rem` for `12px`,
  `rgb(…)` or `#26e` for a color, `0` for `0px`, `bold` for `700`, a `calc()`.
  The line stays `By hand`.
- A value code has from no declaration (a border where there was none), and one
  that only some states are asked to change where one declaration sets them all:
  nothing passes, and the line stays `By hand`.
- Any other way of styling: a global stylesheet, a stylesheet two components
  share, utility classes, styles in scripts. As in 0037.
- What a trial does not see (0037) it does not see here either.
