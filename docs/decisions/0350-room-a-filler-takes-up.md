# 0350: Room a filler takes up

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`uneven beside a filler`. A row's gap is read only where the room between every two items is the same. Ring UI's alert is a row with
a gap of 8px between an icon, its words and a close button; the close button has a margin of -8px, so the room before it is 0px.
The gap read can't compare, and Figma's 0px stood between the icon and the words: they touched. The pictures did not hold it,
since the set's picture shows the alert closed by default, and the report named the gap only under "Can't compare".

## What was decided

Where every room that differs from the most common one is less than it, and stands beside an item that grows to fill the row
(`flex-grow`), the gap is the most common room: the item that fills takes up the difference, and every other item stands where
code puts it. The margin under zero that made the difference is still said under "Not carried".

## What it costs

The item that fills is that much narrower in Figma than in code. Its words break that much earlier.
