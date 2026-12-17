# 0225. A slot in the pictures

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`stand-in-of-another-height`. Five sets of a kit (its dialog, alert dialog, popover, hover card
and scroll area) agree in every fact and were said to look different in every variant. In each,
the designer left the stand-in of a slot at a height of its own, 250 or 300 pixels, though it is
set to hug. The component makes a slot as large as what it is given (0210), which is right, and
the two pictures then differ in everything under the slot. A report that says so for five right
sets hides the one that is wrong.

## What was decided

1. While the pictures are taken, what stands in such a slot is given the size Figma shows it at,
   along the side that hugs. So the frame around it is held against the set's.
2. Nothing else changes: the fact stays `own`, no file is written, and the line under "Not
   carried" that says both sizes stays.

Not done: giving the slot that size in the component. Every content would then be held to it.
