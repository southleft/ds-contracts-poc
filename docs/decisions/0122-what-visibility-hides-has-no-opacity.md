# 0122: What `visibility: hidden` hides is drawn at no opacity

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), seen on the first real system after
[0121](0121-a-true-false-prop-with-no-default-is-left-out.md). Not read by the
owner yet.

## What was seen

The first system's Spinner, given children, keeps them in the page for their
size and hides them with `visibility: hidden`; the ring of leaves stands in
the middle of that room. `visibility` that hides was "not carried", by part
(`docs/design.md`, the table of what the look has no field for). So the set
drawn from the contract showed the word "Children" with the ring over it.
"0 differ"; the line under "Not carried" was the only hint. The same pattern
hides a button's label while it loads.

A layer that is hidden in Figma takes no room in an auto layout. A layer at no
opacity keeps its room and is not seen: the same as `visibility: hidden`.

## Decision

**An element whose `visibility` is not `visible` reads `opacity: 0`,** and the
line under "Not carried" goes. The reader's page says it, where it says what
is not displayed (0086, 0102, 0104); nothing in core knows it.

**Not where something in it shows again.** A hidden element with an element in
it that sets `visibility: visible` has no layer that says the same: opacity
holds for everything in a layer. It stays "not carried", as before.

## What it does not do

- An element in a hidden one reads `opacity: 0` too, since its own
  `visibility` is hidden as well. In Figma that is the same picture.
- A shape inside a drawing that its styles hide is taken out of the drawing's
  markup, as before (0082).
- On a contract that exists, the part read `opacity: 1` and the contract took
  that. The new value comes as a change in code, or as a conflict where the
  sides have not agreed on it before; `--prefer code` settles it.
- A true/false prop that hides another part this way cannot carry it as a
  property in Figma, as with any other value it changes: the report says to
  make it a variant.

## How it is held

One row of the case table changes (`M42`: the hidden span reads `opacity: 0`)
and one is new (a hidden span with a visible one in it stays "not carried").
The first system's Spinner, drawn again, as a picture beside the browser's.
