# 0237. A row whose only item is hidden

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A field has its label in a row of its own, and `hideLabel` takes the label out of sight. The row is
then 0 high. A person makes `hideLabel` a variant in the contract, as the report tells them to, and
syncs. The set keeps the row 24px high in every variant with no label: an empty band over the field.
The facts agreed. Only the pictures said it.

The contract says "hug" for the row. Since [0211](0211-where-two-words-are-as-true.md) code answers
such a row with two words, its height and "hug", and the contract's stands. For the browser they are
one. For Figma they are not: a frame that hugs nothing keeps the size it had.

## What was decided

"Hug" is a second word only for a box none of whose elements is a part, which is the case it was
made for. A box with parts that all are hidden in a combination has the height it is laid out at there.

## What a user sees

With the variant written in the contract, the next sync says the row's height in those variants
(`0px`), and the row goes. A set drawn with the band reads as a change and is put right by the same sync.
