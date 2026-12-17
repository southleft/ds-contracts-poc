# 0248. A slot drawn as Figma's own slot

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect"). It is point 7 of [0168](0168-a-prop-that-takes-another-component.md).
- **Status:** decided

## What is wrong

`a-slot-of-figmas-own`. A designer who makes a card in Figma today gives it a slot: a frame that
takes any content where the card is used. The tool draws a prop that takes a component as a
true/false property and an instance swap (0168), which takes only a component. A designer's set
with a slot of Figma's own reads "Not carried", and what is in the slot is not read at all.

## What was decided

1. **The contract says it on the prop**: `"bindings": { "figma": { "open": true } }` on a slot
   prop. A person writes it, as `"kind": "VARIANT"` on a true/false prop; the tool writes it for a
   set a designer made with such a slot. It goes with both kinds of slot of 0168: one a true/false
   property shows, and one that is always given (0196).
2. **In Figma the instance stands in a frame of its own that is the slot**, tied to a slot property
   labeled as the prop is, with "slot" after it, in place of the instance swap. The frame has nothing
   of its own: no fill, no room, as large as what is in it, or filling where what is in it fills. The
   true/false property shows and hides that frame. The component the contract names is the slot's
   content in the set.
3. **The frame is no part.** Everything that reads, places, orders or shows a part looks through it
   to the instance in it, both when the plugin draws and when it reads. So the contract, the look
   and the reports are the same as for a slot of 0168.
4. **What a designer puts into the slot where the set is used is theirs**, as a swap was (0168).

## What it does not do

- A slot of a designer's with more than one thing in it, or with no instance in it, is read as it
  was before: a box at the size it has in the set, and its property is not carried.
- A slot out of the layout (`position: absolute`) is drawn as an instance swap, as before.
