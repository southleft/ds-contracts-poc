# 0147. What a stylesheet draws alone in a box, with a margin round it or moved

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 7 lines. It is on the branch
`drawn-alone-in-its-box`, counted, tested and seen in Figma. Taking it into
`main` needs the owner's word on the cap. This record was written before any
code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The fourteenth system's Switch (2026-12-13) draws its knob as `::before` of its
track: a block 12px wide and high with a margin of 2px on every side, and
`transform: translateX(100%)` where the switch is on. The track has a width and
a height of its own and nothing else in it.

A margin is carried as the space between two items, or across a row (0141, on a
branch). This one is neither: it is the distance of the one thing in a block
from the block's edge. And a shift is carried in the sides of a part that is out
of the layout (0100); 0138 (on a branch) says an element alone in its box that
way, and leaves out what a stylesheet draws, which has no box to measure.

The set had the knob in the top left corner of its track in every variant, with
"0 differ". "Not carried" named the margin and the transform; the first lines
said nothing.

## Decision

**What a stylesheet draws before or after an element's content, alone in that
element, in a block's flow, with a margin or a shift, is said by the reader's
page as out of the layout: at the place its margin gives it, in a box that
holds it by a position.**

- Alone: the element has no element and no words in it, and the stylesheet
  draws nothing on its other end.
- In a block's flow: it is `display: block`, has no position of its own and
  does not float.
- Only in a box with a height of its own (stated, not "auto"), as 0138: a box
  that hugs what is drawn would stop hugging it.
- Only where the margin above it stays inside the box: the box has a border
  or a padding at its top, or is no plain block. Else the browser lets that
  margin out of the box (margins collapse), and the place would be wrong.
- The place is the box's padding and the margin the browser used, in pixels,
  so a margin of `auto` is the pixels it came to. Its margins are then said
  as none.
- Its shift stays as it is written. Core already tells the shift of a part out
  of the layout with its sides (0100), so nothing in core changes.
- Nothing in core knows it: a stand-in look in a core test has to say the
  position and the sides itself.

## What it does not do

- A margin of an element (not drawn by a stylesheet) alone in a block is not
  read this way. It has a box, and 0138 reads its shift from that; its margin
  stays "not carried". One fault, one fix: this one is for what was seen.
- A scale is not read: it stays "not carried".
- What is drawn in a row or a grid (a flex box) keeps its margin as it is read
  today.
- With something else in the box (words, an element, a second thing drawn),
  nothing changes: out of the layout it would give its room away.

## What it does to a contract that exists

A contract with such a part gains a position on the part and on its box, and
two sides. On a contract that exists these come as conflicts ("have not agreed
on it before"), settled with `--prefer code`, as every reading that lets code
say what it could not before (0084).

## What was seen with it (2026-12-13, on the branch)

- **The lines: 7** (two of comment, five of code, all in `read` in the page of
  `render.ts`). `pnpm size` on the branch: 11,007.
- **The case table:** three rows (M147 to M147c): a block 12px wide drawn as
  `::before` with a margin of 2px in a box with a border (it reads left 2px,
  top 2px), the same moved by `translateX(100%)` (left 14px, top 2px), and one
  with a word beside it in the box, which stays in the flow with its margin
  "not carried". The first two failed before the code with the two lines the
  Switch had.
- **The fourteenth system's Switch,** with this and the ten parked fixes: the
  knob stands in its track with its margin round it, and at the far end where
  the switch is on, at rest, pressed, focused and disabled: as the browser's
  (seen, as a second set beside pictures of the real component, removed
  after). "0 differ, 1,904 match, 33 can't compare."
- **What else it says there:** the track reads a row where it read a column
  (a box with nothing in its flow), and the hidden field the library keeps
  beside the track now gets a line under "Not carried" (`in code it lies under
  div, and Figma can only draw it over`): the track has a position, so the
  browser draws it over the field. The field is not displayed, so nothing is
  seen of it. On the contract that exists the sides come as a change in code
  that a sync writes, not as a conflict.
- **Every other folder:** status in all fourteen older folders with the
  branch's build reads the same bytes as before.
- **Checks:** typecheck clean, `pnpm test` 760 of 760 on the branch; with the
  ten other parked fixes (`eleven-parked`) 763 of 763 and `pnpm loop` 17 of 17.
