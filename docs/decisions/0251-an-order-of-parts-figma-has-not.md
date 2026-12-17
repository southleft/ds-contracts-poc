# 0251. An order of parts Figma has not

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`an-order-of-parts-figma-has-not`. A kit's Button was paired with a library's. Three of the library's parts (an
`::after`, the words hidden while it loads, its spinner) were kept on code's side with `"only": "code"` (0057), so
Figma's root has one part, and its order reads `auto`. The contract's `z-order` names all four:
`after children children-2 span`. In 384 combinations the two read as a difference, and each sync said it would
write the order to Figma, where nothing changes: a frame with one part has no order to put its layers in.

## What was decided

1. **Figma's order is held against the contract's order of the parts Figma has.** Where the contract's order, with
   the parts kept on code's side taken out, is the order those parts stand in the anatomy, Figma's `auto` is that
   order: the contract's word stands.
2. Where it is another order, Figma still differs, as before: the parts it has are in another order.
3. Code's side is not touched. A part kept in Figma alone is not in code's order to begin with: code reads only its
   own elements.

## What it does not do

It does not make the spinner an instance. A component inside another that shows only behind a true/false prop is
not made one yet (named in the evaluation's report), so the Button's loading variants still read the size their
frame stands at.
