# 0140. Two drawings that stand at one place

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and not in `main`.** The source is at its cap of 11,000 lines,
and this reading needs lines. It is built on a branch, to count it and to see it
in Figma. Taking it into `main` needs the owner's word on the cap. This record
was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The thirteenth system's Checkbox (2026-12-13) has two true/false props, `checked`
and `mixed`, and each brings a drawing into the same box: a check, or a square.
Code shows one of them at a time, as the box's first `svg`. A new contract gets
a part for each (`svg`, shown by `mixed`; `svg-2`, shown by `checked`), and both
are found by the same place (`svg:nth-of-type(1)`).

The report then says, rightly, that the two props change colors a true/false
property cannot carry, and to make them variants. With the two as variants each
part is read in every combination's own mount (0124), and there the place finds
the one drawing code shows, for both parts. So both parts were displayed
wherever either prop is on: the set had a square and a check side by side in
every checked variant, 24 of 32. The report said it in its first lines only by
way of 0115 ("code draws another drawing for svg in some combination"), which is
not what was wrong; with the reading of 0139, which takes 0115's line away, the
same set is wrong and its report says nothing.

A part found by its place is already known not to be there where it lands on
another part's element (0096), but only where that other part is found by a tag
or a class. Two parts found by the same place were not told apart.

## Decision

**Where two drawings of one box are found by the same place, the element in a
mount is the part's whose prop shows that drawing alone. The other part is not
there in that mount.**

- Told by the mounts where one of the two props is switched and the other is
  not: the drawings the place finds there are that part's. An element that
  shows one of them, and none of the other part's, is that part's. Drawings
  are held alike by their shapes, whatever their size (the comparison 0115
  makes). So a size that has drawings of its own, which no part of the
  contract has, is told as well, and so is the mount with both props on.
- An element that shows a drawing neither prop shows alone is left to both, as
  before.
- "Not there" is what 0096 and 0084 already do with it: the part reads
  `display: none` in that combination, and no layer of it is shown.
- Only for parts that are drawings, in the same box, each shown by a prop.
  Two boxes or two texts found by one place are not told apart by this; a text
  has 0085.
- Nothing changes for a part a true/false property shows (not a variant): it is
  read with its prop on, where the place finds its own drawing.

## What it does not do

It does not read what code shows with both props on as a third thing: code
shows one of the two, and the set does too. It does not change which parts a
new contract gets.

## What it does to a contract that exists

Only a contract with two drawing parts at one place whose props are variants
reads differently: such a contract has a set that is wrong today. Where a part
is no longer there, its display and its color come as a change in code, which
`dsc sync --apply` writes to the contract and to Figma. Seen on the thirteenth
system's own contract: 48 values, each with "Changed in code; sync writes".

## What was seen (2026-12-13, on the branch `two-drawings-at-one-place`)

- **3 lines of source** (11,003). Core and plugin tests 530 of 530, with one
  new test: two props, two sizes, the large one with drawings of its own.
- **The first form was wrong and the trial showed it.** It told the two apart
  by the drawings the contract has. The thirteenth system draws its large
  size with other drawings, so the large variants kept both parts. The rule
  above is the second form.
- **The thirteenth system's Checkbox, as a second set of 32 variants** from a
  contract made afresh with the two props made variants by hand: "0 differ",
  6,909 match. The contract hides the square where `mixed` is off, and the
  check where `checked` is off or `mixed` is on. The picture has an empty
  box, a check, a square, and the square where both are on, at both sizes and
  in every state, as the browser has them. The set was removed through the
  plugin and the folder's own contract put back.
- Still wrong in that set, and not this record's: the box stands 8px higher
  than its label (a margin at the edge of a box, not carried).
- **Status in the thirteen older folders with the branch's build: the same
  bytes as with `main`'s in every one.** None has two drawings at one place.
- **`pnpm test` on the branch: 761 of 761.** On `four-parked`, which has this
  on top of the three other parked fixes (11,037 lines): `pnpm test` 761 of
  761 and `pnpm loop` 17 of 17.
