# 0193. Layers with one name

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`another layer beside it has its name`. A designer makes a list by copying an item, and every copy keeps
the name of the first. A part is bound to its layer by name, so a contract made from such a set had the
first item and no other: the kit's Segmented Control, Data List, Checkbox Group, Radio Cards and Checkbox
Cards were each written as a component with one item where the set shows three, with "0 differ". Seen
on 2026-12-13, reading the kit's sets that have other components in them.

On code's side, items made by one component were told apart by counting them. With the first one
switched off, the second was counted as the first.

## What was decided

- The second and later of the layers with one name in a frame are named by their place among them:
  `"layer": "Item[2]"`. The first stays `Item`. A layer whose whole name is `Item[2]` is that layer.
- A contract made from a set gets a part for each of them, also for one only some other variant has.
- In code, parts that the same component makes are told apart by the place each has in what their box
  is given, as React counts it: a place that shows nothing still counts. Where that does not tell
  them apart (two come from lists of their own), they are counted as before.

## What was looked at and left

Reading such items as a list, with one part and a count. A contract has no word for a list, the items
differ (one is selected, some are switched off), and Figma has five layers there.
