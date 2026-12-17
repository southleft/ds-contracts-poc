# 0141. An item with a margin across its row

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this reading takes 31. It is on the branch
`margin-across-its-row`, seen in Figma and held by tests. Taking it into `main`
needs the owner's word on the cap. This record was written before any code for
it, and brought up to what was built.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The thirteenth system (2026-12-13) gives the box of its check box and the track
of its switch `margin: 8px` on every side, in a row that holds its items at the
top, beside a label that has a padding of its own. The margin between two items
of a row is carried, in the row's gap (0009). The margin above and under an item
is not: Figma has no margin, and nothing in a row moves one item alone across
it. Both sets had the box 8px higher than its label, with "0 differ", and their
reports named the margin under "Not carried" alone.

The same fault was named on the eighth system's Card (a margin under a list),
and 34 lines of "margin is not carried" stand over eleven of the fourteen
folders walked. Most are small, or are a component's own outer margin, which a
set does not show. Lifting all of them to the first lines of a report would say
"wrong" of sets that look right.

## Decision

**An item of a row that has a margin above or under it is said by the reader's
page as standing in a box of its own, which has that margin as its padding.**
That is how the margin is drawn in Figma by hand: a frame around the layer.

- The box is no element of the page. The reader's page makes it, as it says a
  float that takes no room (0134) in words Figma has. It has the tag `margin`,
  no class, no words, and the item as its one child. Its other styles are those
  of an empty box in the same row.
- It takes the item's margins. Those above and under become its padding. Those
  along the row stay its margins, so the row's gap reads as before (0009); but
  a margin before the row's first item, or after its last, is its padding too,
  since nothing stands on its other side.
- **A margin under zero**, where it is the same above and under, makes the box
  that much lower than the item: the box has a height in pixels and holds the
  item in its middle, and the item reaches out of it on both sides. (The check
  box's label does this at its smaller size, by 2px.) Margins under zero that
  are not the same above and under get no box.
- The item itself then has no margin.
- **An item with no such margin in one mount stands in a box too where it has
  one in another mount.** Else a set would have the layer twice, once in a box
  and once without, each hidden where the other shows (0084). The page tells
  the same item in two mounts by its place: the tags from the component's own
  element down, each with its number among its like.
- A new contract gets a part for the box (named `margin`), with the item's part
  in it. The set gets a frame with the padding and the layer in it.
- Only in a row (a flex box laid out as a row that does not wrap), for an item
  in the flow, and only where each of its four margins is a number of pixels.

## What it does not do

A margin across a column, a margin in a grid or in a block's flow, a margin of
`auto`, and margins under zero that are not the same above and under stay not
carried, by name. A component's own outer margin is not read as anything: a
set does not show it.

## What it does to a contract that exists

Nothing, by rule: **a contract that has parts and no part for such a box reads
as it did.** The CLI tells the reader's page for each component whether to
make the boxes (`boxed` on the job): for a contract with no parts yet, and for
one that has a part with the selector `margin`. So an older set keeps its
fault and its "Not carried" line until its contract is made again, or the part
is added by hand.

## What was seen

On the thirteenth system, as second sets beside the ones that exist, removed
through the plugin after:

- **The switch** (4 variants): "0 differ, 1,012 match". Each variant is 104 by
  36, the track at 8, 8 and the label at 56, 0: the browser's numbers.
- **The check box** (32 variants, with `checked` and `mixed` as variants): "0
  differ, 9,725 match". At the smaller size each variant is 80 by 32, the box
  at 8, 8 and the label at 32, -2; at the larger 84 by 36, the box at 8, 8 and
  the label at 36, 0: the browser's numbers. One label layer in every variant.
- With the four other parked fixes (`five-parked`): both sets look like the
  component in every variant, in a picture beside the browser's.

The form was reached in steps, each a fault of the one before, each found in
Figma: the box's own height (it read can't compare), the label's margin under
zero (2px off at the smaller size), and the layer drawn twice where one size
has the margin and the other has none.

Checks: three rows of the case table (`M141`, `M141b`, `M141c`); on the
branch, `pnpm test` 760 of 760 and status in all fourteen beta folders the
same bytes as with `main`'s build; on `five-parked`, 11,068 lines, `pnpm
test` 761 of 761 and `pnpm loop` 17 of 17.
