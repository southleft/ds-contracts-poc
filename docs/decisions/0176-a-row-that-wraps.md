# 0176. A row that wraps wraps in Figma

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word of that day ("address the limitations that we
  know that users are going to expect")
- **Status:** decided

## What is wrong

`wrap`. A row whose items go on to a next line (`flex-wrap: wrap`: chips, a group of buttons, a
card's footer) was read as a row on one line. `flex-wrap` stood under "Not carried", and where
the items did not fit the set had them run out of the box.

## What was decided

Two fields of a box:

- `flex-wrap`: `nowrap` or `wrap`. At rest `nowrap`, and then unsaid. In Figma it is auto
  layout's "Wrap".
- `row-gap`: the room between two lines of a row that wraps, in pixels or a token. At rest
  `0px`. `gap` stays the room between two items on one line. In a box that does not wrap there
  are no lines, and `row-gap` is at rest whatever code says.

A row reads `wrap` where its styles say so, also while all of it fits on one line: that is what
it does at another width.

A contract that exists takes `flex-wrap` from code the next time sync runs, and its set follows.

## What stays as it is

- A column that wraps, and `wrap-reverse`: named under "Not carried".
- `align-content`, where it puts the lines elsewhere than `align-items` puts the items: Figma has
  one word for both. Named under "Not carried".
- An item of such a row that grows into what is left of its line (`flex-grow`): can't compare,
  as before.
