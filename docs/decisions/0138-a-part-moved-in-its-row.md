# 0138. A part that code moves from its place in the flow

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and not in `main`.** The source is at its cap of 11,000 lines,
and this reading needs lines. It is built on the branch `moved-in-its-row`, to
count it and to see it in Figma. Taking it into `main` needs the owner's word on
the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The eleventh system's Switch (2026-12-13) keeps its knob in the flow of its
track and moves it from there: a `translate` where the switch is on, a `scale`
of 0.8 in one look, `top` on `position: relative` in the other. None of the
three is carried for a part in the flow: a shift is carried in the sides of a
part that is out of the layout (0100), and a scale only where it is to nothing
(0102). The set had the knob at the near end where the switch is on, as large
as the track in one look, hanging under it in the other, with "0 differ". The
report named the three under "Not carried" and nothing in its first lines.

## Decision

**An element that is alone in its box, in the flow, and moved or scaled from
its place there is said by the reader's page as the browser shows it: out of
the layout, at the place and the size it is seen at, in a box that holds it by
a position.**

- Moved or scaled: a `translate`, a `scale`, a `transform` that is a shift and
  a scale and no turn, or a side stated on `position: relative`.
- Alone in its box: its box has no other element and no words. Then taking it
  out of the layout moves nothing else, and its box reads the size it is laid
  out at (0097).
- Only in a box with a height of its own (stated, not "auto"): a box that hugs
  the element would stop hugging it. And not for a transform that moves
  nothing (a scale of 1) or that scales to nothing, which is not displayed
  (0102).
- The place is the distance from the box's padding edge to where the element
  is seen; the size is the size it is seen at. Its `translate`, `scale` and
  `transform` are then said as none.
- Nothing in core knows it: a stand-in look in a core test has to say the
  position, the sides and the size itself.

## What it does not do

- An element that is not alone in its box stays as it is: out of the layout it
  would give its room to what stands beside it.
- A turn is not read this way: what a turned box is seen at is not its box.
- What a scale does to a corner in pixels, a border or a shadow is not said: a
  scaled part has them at their written size.
- A part a stylesheet draws before or after an element (`::before`) is not read
  this way.

## What was seen with it (2026-12-13, on the branch)

- **The lines: 5** (two of comment, three of code, all in `read` in the page of
  `render.ts`). `pnpm size` on the branch: 11,005.
- **The case table:** four rows (M138 to M138d): a `translate`, a `scale` of 0.8,
  `top` on `position: relative`, and one that is not alone in its box and stays
  as it was. 2 of 2 tests. The component's own element is left out: three older
  rows (L04, L09, W09) changed until it was.
- **A first form said the place as the browser gave it, to the last digit.** The
  Switch then gained three states (hover, active, focus-visible): each mount
  stands elsewhere on the page and gives another last digit. The place and the
  size are said to a hundredth.
- **The eleventh system's Switch, written to the set that was there** (`sync
  ChSwitch --apply`, code 0, 192 values changed in code, then "0 differ"): beside
  the browser on the same gray, all 64 variants are as the browser's. The knob
  is at the far end where the switch is on, smaller than its track in the solid
  look, and in the middle of its thin track in the raised look.
- **Status in the eleven older folders with the branch's build: eight the same
  bytes, three components changed.** The first system's Progress (63 differ)
  and the third's ProgressBar (168 differ): the bar code scales along its track
  now has the width it is seen at. The sixth system's Button (its press scales
  what is in it, and its icon is lifted by a side on `position: relative`): the
  boxes those were alone in no longer hug, and read the size they are laid out
  at. None of the three was written or looked at.
- **Narrowed the same morning, and the three no longer change.** The two
  bars were a scale of 1 or of nothing in every combination: nothing a person
  sees moved. The Button's boxes hug what is in them. With the two lines of
  the decision that hold the reading to a box with a height of its own and
  leave out such transforms, status in the three folders is the same bytes as
  with `main`'s build, and the Switch gets the same 192 values as the build
  that was drawn and seen. `pnpm test` on the branch: 760 of 760. Still 5
  lines.
- After the try the Switch's set was removed and drawn again with `main`'s
  build.

## What it does to a contract that exists

The part's position, its sides and its size come as changes in code, and the
set is written to on the next `sync --apply`.
