# 0272. A margin box is made in every mount that shows its item

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

An item whose margin shows stands in a box with the tag `margin` (0141, 0164), and what
one mount needs every mount gets, so the parts are the same in all of them. But a mount
where the item's room could not be measured (a margin in `auto` or in percent, margins
under zero that are not the same on both sides across a row, or a parent that lays its
items out in no row or column, as a block with words in its line) made no box. The part was
then not there in that mount, and 0084 read it, and everything in it, as not displayed.
Backpack's link button, disabled, shows its words; its set had every layer hidden there,
with "0 differ". The picture check of 0266 found it (16 of 288 variants).

## Decision

**Where a mount displays an item that has a margin box in another mount, and its room
cannot be measured, the item stands in a box with no padding** (`inBox` in `render.ts`):
a row, or a column in a flex column, as large as the item. One in a line of words stays in
the line (`line`, as 0141's boxes): it is placed by the line's `text-align`. Backpack's disabled link is a
block with a line of words in it, where the others are flex rows. The item keeps its margins
there, which the report names as not carried, as before 0141.

## What it costs

A few lines in `inBox`, and a test with a prop that turns a margin to `auto`.
