# 0080: A box that hugs what is not read is as large as it stands

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"). Not read by the owner yet.

## What was seen

Three of ten sets of a kit, made into React components, were left with lines by
hand that no person could act on: `change width of icon-container from 0px to
hug` (a Callout, in every combination), the same on a Text Field's two
containers, and `change height of root from 26px to hug` on a Card.

In each the frame hugs an instance: an icon, a button, a slot. An instance gets
no part, so in code the box has nothing in it. A box with nothing in it has
nothing to hug, and code reads it at the size the browser laid it out
(`sized` in `code-look.ts`, since 2026-12-10). Figma said "hug", code said a
number, and the two could never agree.

## Decision

1. A frame that hugs along a side reads **the size it stands at**, in pixels,
   along that side, where nothing in its layout is a layer the tool reads: no
   frame, no text and no rectangle read as a box (0079), only instances, vectors
   and other shapes, or nothing at all. A layer that is out of the layout does
   not count: the frame does not hug it.
2. This is the same answer code gives for the same box, so a contract made from
   such a set says a number, the component written from it is that large, and
   the two agree.
3. Nothing else changes: a frame with a frame, a text or a rectangle in its
   layout reads "hug" as before.

## Why not the others

- **Leave it by hand.** The line cannot be done: there is nothing in the box in
  code, and the tool makes no layer for an instance.
- **Read the instance as a box.** Then the look would carry a box where the
  designer has an icon, with the icon's size and no paint. It says more than is
  known.
- **Say can't compare.** The size is known on both sides: it is the number the
  frame stands at.

## What it does not do

- The icon, the button or the slot is still not carried: the layers are named
  when the contract is made (`got no part`), and the box in code is empty.
- A component that takes what it holds from a person (a card's slot) is written
  at the size the designer's placeholder gave it. A person who gives it children
  changes its size to hug, by hand, in the contract.
- A frame the tool itself drew is not changed by this: code never says "hug"
  for a box with nothing in it, so the tool never wrote one.
