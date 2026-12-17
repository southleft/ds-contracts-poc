# 0219. A baseline with nothing to align

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`baseline-beside-an-item-of-its-own`. `align-items: baseline` on a row whose check box has
`align-self: center`. The check box stands in a box of its own that fills the row
([0172](0172-an-item-that-stands-elsewhere-in-its-row.md)), and the label is all that is left on
the baseline. Figma puts the baseline of the filling frame beside the label's, so the label fell
5.6px and the row grew from 22px to 28px. "0 differ". Seen on Ant Design's check box, 12 of its
16 variants.

## What was decided

Where an item of such a row has a box of its own for its alignment, and every other item
stands at the top of the row, the row says `flex-start` in place of `baseline`: the items stand
in the same place, and Figma has nothing to work out. Where the others stand at different
heights, the baseline stays, as it is then what puts them there.

Only where the boxes of 0172 are made, so no contract that exists without one changes.
