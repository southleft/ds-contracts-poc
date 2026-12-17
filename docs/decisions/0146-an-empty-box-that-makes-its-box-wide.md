# 0146. An empty box that gives a hugging box its size

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 2 lines. It is on the branch `an-empty-box-that-makes-its-box-wide`,
counted, tested and seen in Figma. Taking it into `main` needs the owner's word
on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The fourteenth system's text field (2026-12-13) is a column that is as wide as
what is in it (`width: fit-content`): a label, an input, a description. The
input has no width stated. A browser gives an input a width of its own (about
twenty letters, 191px here), the column is that wide, and the two texts are
stretched to it. So all three read "fill", in a box that reads "hug".

In Figma nothing then gives the frame a size: a text that fills takes the
frame's width, and an empty frame has no width of its own. The set was drawn 65
wide, the width of its longest word, with "0 differ"; the browser's is 191.

0094 already says that a part which fills a hugging box and is larger than the
box's other parts is what makes the box that large. It asks for another part
that does not fill, to compare with. Here there is none.

## Decision

**An empty box (no words, no part in it) that fills a box that hugs, where no
other part of that box has a size of its own, is the size it is laid out at.**
The other parts still fill, and the frame is then as wide as the empty box,
which is what the browser shows.

## What it does not do

An empty box beside a part that has a size of its own stays "fill": a rule
under a title is as wide as the title. A box with a part or words in it is not
asked: what is in it gives it a size in Figma too.

## What it does to a contract that exists

Such a box reads pixels where the contract has "fill": a change in code that
sync carries to the contract and to Figma.

## What was seen with it (2026-12-13, on the branch)

- **The lines: 2** (one of comment, one of code, in the loop over parts in
  `codeLook`, beside the line for a bare box that hugs). `pnpm size` on the
  branch: 11,002.
- **The case table:** two rows: M146, an `<input>` under a label in a column
  that states `fit-content` (the input reads 166px, the browser's own width for
  one, the label and the column as before), and M146b, the same beside a box
  300px wide, where the input stays "fill". No older row changed, also not the
  three that hold a part alone in its box (L02, L19, L25).
- **The fourteenth system's TextField:** the input reads 197.01px and the set
  is 197.01 by 66.01 in each variant, the browser's numbers; before, the set was
  about 65 wide, the width of its longest word (seen, as a second set beside
  the browser, removed after).
- **One contract that exists changes:** the first system's text area (the
  folder `carbon`). Its `<textarea>` fills the height of a row that hugs, and
  nothing else in that row has a height: status reads `the contract has "fill",
  code has "99.94px"` in 48 values, settled by a sync. The set has the area 40
  high, its least height; the browser shows four rows of text. It was read, not
  drawn: nothing was written there.
- **Every other folder:** the thirteen others read the same bytes as before.
- **Checks:** typecheck clean, core's tests 496 of 496, `pnpm test` 760 of 760
  on the branch.

