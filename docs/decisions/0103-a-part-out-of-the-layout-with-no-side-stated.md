# 0103: A part out of the layout with no side stated stands where the browser put it

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth system's Toggle, the one set of 41 that does not look
like its component. Not read by the owner yet.

## What was seen

The Toggle's `<input>`, its track and its thumb are `position: absolute` with no
`top`, `left`, `right` or `bottom`: a browser then puts each where it would have
stood in the flow, and takes it out of the flow. The tool read the four sides as
can't compare ("it stands where it would in the flow: neither side is stated"),
768 values on that one component. All four sides `auto` is "in the flow" in a
contract (0015), so each layer was drawn in the layout: the input, 38px wide and
not seen, pushed the label 32px to the right, and the thumb stood beside its
track, not on it. The second system's ProgressBar and the first system's Switch
have such parts too.

## The decision

Along a pair of sides (top and bottom, left and right) of which neither is
stated, the near side (top, left) is the distance the browser laid the element
out at, in pixels, against the box it is in. The far side stays `auto`. The
reader's page says it; nothing else knows it. A shift by `transform` or
`translate` (0100) and a margin in pixels (0101) are in that side as in any
other.

One side stated along a pair is as before: that side places it.

Only an element in a box with a position of its own gets the place (added the
same day, after `dsc status` in the other folders). Against a box
with no position the browser's distance is to something further up, in the end the
page, and it changes with where a mount stands on the reader's page: the second
system's ProgressBar keeps a text for screen readers that way, each mount gave it
another `top`, and the tool took that for three states the component does not have.
Such a part is can't compare as before ("it is placed against an element further
up"), and now its raw value says nothing either. An element that is not displayed
gets its place like any other: left out, a hidden part that is as large as its box
read a size beside two sides, which Figma cannot hold.

## What it does to a contract that exists

A part that read can't compare gets `top` and `left` in pixels, where the
contract has `auto`: a conflict that "has not agreed before". `dsc sync --apply
--prefer code` settles it, and the layer is then out of the layout in Figma, at
that place. A box that such a part alone is in reads the size it is laid out at
(0097), where it read "hug".

## What it does not do

- The place is right for the combination it was read in. Where what stands
  before the part changes its size with a prop, each combination has its own
  number, which is what a contract's rules are for. A designer who makes the
  frame wider by hand gets a layer held to the left and the top, and code would
  have moved it with the flow.
- A part placed against an element further up, or against the window
  (`position: fixed`), is can't compare as before.
- A new stylesheet says `top` and `left` in pixels, which code did not. A render
  proves it at the sizes the contract has.
