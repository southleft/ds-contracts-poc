# 0341: A moved item placed in its margin box

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`box counted twice`. What 0138 places out of the layout stands in the margin box the item has in another mount (0272), and its
place counts from where that box begins (0304). It was counted from the parent's padding: the parent's padding was taken off the
place the item was seen at. HeroUI's switch centers its knob in the track (`align-items: center`, no padding), so its margin box
stands 2px down, and the switched-on knob, moved along the track by `position: relative` and `inset-inline-start`, stood 2px down
inside that box: 4px from the track's top in Figma, 2px in the browser. Three of the set's eight variants were flagged by the
pictures; the facts agreed.

## What was decided

The place of such an item in its margin box is where it is seen less where it would stand in the flow with no shift: the page
measures the item once more with its position static and no transform, translate or scale, and takes that off. The margin box
stands where the item stands in the flow, whatever put it there (padding, the box's alignment, a gap).
