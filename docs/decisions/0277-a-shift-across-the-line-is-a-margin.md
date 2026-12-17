# 0277. A shift across the line, inside it, is a margin

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly's check box stands at the start of its row and is moved down by
`transform: translateY(4px)`, to sit in the middle of its label's first line. A transform
is not carried, so the set had the box 4px higher than the browser, and every one of its
pictures looked different. Only "Not carried" said why.

## Decision

**An item of a flex row (or column), or of a grid whose items stand in one row, moved across the line by a translate alone, standing at
the start of the line, and still inside the line once moved, is read as having that much
more margin on the start side** (`nudged` in the page of `render.ts`), and no transform. Its
margin box (0164) then holds it where the browser shows it. A shift along the line, a turn,
a scale, an item in the middle or at the end of the line, or a shift that leaves the line
stay not carried, as before.

A grid whose items stand in one row is read as a row for every margin too, as a flex row is
(`roomsOf`): its items' margins are carried (0164), where before they were not. PatternFly's
check box is such a grid (`auto 1fr`).

## What it costs

A dozen lines in the page and a row of the case table.
