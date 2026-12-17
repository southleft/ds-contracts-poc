# 0041. A part's hug and fill in a new component's stylesheet

Date: 2026-12-06. This goes on from [0040](0040-the-look-of-a-new-component.md), on the
owner's coordinator's word, as a pull request of its own. The coordinator's terms are
marked. What is not marked is the agent's call, listed in `docs/design.md` under "Calls
the owner has not confirmed". The owner has not read this record.

After 0040 the stylesheet says a size only where it is a length. How a part hugs or
fills is left for a person, and worse: the contract makes a box a row or a column, and a
part that filled it as a bare block then hugs. On the fixture that changed 8 values of
an alert and 6 of a toast that were right before the stylesheet was there.

## Decision

**A part's size is written as the reader reads it, on both axes, in a row and in a
column, and proved by a render like the rest** (the coordinator's term). **The
declarations are the ones a person would write** (the coordinator's term).

### How the reader reads a size

The writer says nothing the reader does not read. For an element in a flex box, which
is what every box of a new component is:

- A `width` or `height` that is a length is that size.
- With none, along the box's direction the part fills where it grows, and hugs where it
  does not.
- Across the direction it fills where it stretches, and hugs where it does not.
- The root fills where it is a block of its own, and hugs where it is an inline box.

The reader does not change for this.

### What is written

| The contract says | Where | The stylesheet says |
|---|---|---|
| a length | anywhere | `width: 24px;` (as in 0040) |
| `fill` | along the direction of the box above | `flex: 1;` |
| `fill` | across it | `align-self: stretch;` |
| `hug` | anywhere, in the part's own styles | nothing: a bare item hugs |
| `fill` or `hug` | on the root | `display: flex;` or `display: inline-flex;` (as in 0040, now in a `when` rule too) |

A `when` rule says the whole size, because it may be taking any of it back: the length
or `width: auto;`, and with it `flex: 1;` or `flex: 0 1 auto;` along the direction,
`align-self: stretch;` or `align-self: auto;` across it. A part's own styles leave out
what a bare item has.

### Why these declarations

- **`flex: 1` and not `flex-grow: 1`.** It is what a person writes, and what the
  fixture's own stylesheets have. The reader reads both as `fill` and has no line for
  either, so a render cannot tell them apart. They differ where two parts fill one box:
  with `flex: 1` they share the box's room from nothing, with `flex-grow: 1` alone
  each keeps what is in it and they share what is left over. Figma draws layers that
  fill evenly. Seen on 2026-12-06, through the plugin, in a set removed again: two
  layers that fill a frame 400 wide came out 200 and 200, with texts 14 and 185 wide in
  them, and so did two texts that fill.
- **`flex: 0 1 auto` to take it back.** It is what a bare item has. `flex: none` would
  also stop the item from getting smaller, which nothing in the contract says.
- **`align-self: stretch` and not `width: 100%`.** The reader takes `100%` for `fill`
  too. But `100%` is the width of the box above: it leaves no room for a margin, and
  along the direction it would take the whole row. Stretching is what a person writes
  on an item to fill across.
- **Nothing for `hug`.** The box above always says where its items stand
  (`align-items` is never "stretch" in a contract), and an item does not grow by
  itself.

### Which direction

Whether a size lies along the direction or across it comes from the contract: the
direction of the box above, in the combinations and states where this rule gives the
size.

- Where that is one direction, the declaration follows from it.
- Where it is a row in some of them and a column in others, **nothing is said of hug
  and fill**. A length is still written. No guess: the rest is `By hand`.

### What stays `By hand`

- **A root that fills in height.** What it would fill is outside the component.
- **A size under one rule whose box is a row here and a column there**, as above.
- **A part out of the flow.** Where it stands is not written yet (0040), so in the new
  component it is still in the flow, and its size is written as for any part. The piece
  that writes where it stands takes that back.

### Proved, and nothing changed

- A size's declarations are one declaration of the contract's value. They are kept only
  if the reader reads back exactly that value in every combination and state where the
  rule gives it, like any other (0040).
- **On the fixture the stylesheet changes no value any more**: not on the Alert made
  from its contract, and not on the Toast. A test holds that (the coordinator's term).
- The rule of 0040 for a value the stylesheet changes stays. A test keeps one such
  value: a part that fills, under a box the contract makes a row in one option and a
  column in another.

## Outside the decision

- **A least or greatest size** is a length and was written before (0040).
- **A size that follows an `aspect-ratio`** is a length in the contract, and is written
  as one. The ratio itself is not.
- **How an item shrinks** (`flex-shrink`) has no field. Nothing is written for it.

## Changing it

A new numbered record in this folder.
