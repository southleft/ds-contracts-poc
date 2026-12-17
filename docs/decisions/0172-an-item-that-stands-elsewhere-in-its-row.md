# 0172. An item that stands elsewhere in its row

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`align-self-of-one-item`. `align-self: center` on an icon beside three lines of text, or
`flex-end` on a button in a card: one item of a flex box stands elsewhere across it than
the others. Figma has one alignment for all the layers of a frame. Only whether the item
stretches was read, so the set had it at the top with "0 differ", and no line said so. It
was in the list of limits the tool does not report. It is an ordinary line of CSS, and
most Tailwind projects have it (`self-center`).

## What was decided

1. **The item stands in a box of its own, as one with an uneven margin does**
   ([0164](0164-every-margin-that-shows.md)): as large across as the row, with the item's
   alignment as its own. In Figma that is a frame that fills, which is how a designer does
   it by hand.
2. Where the item has a margin too, it is one box with both.
3. Only where it shows: where the item is as large as the room across, or its alignment is
   what the box gives every item, there is no box. As with margins, an item that needs one
   in any mount has it in all of them.
4. As in 0141 and 0164 only a contract with no parts yet gets such a box. On one that
   exists a line under "Not carried" says it: `align-self of <part>`.
