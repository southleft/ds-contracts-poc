# 0027. A grid of one row or one column

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

A box with `display: grid` read `can't compare` for its direction and for where its items
sit ("its layout is not a row or a column"), and its gap read `0px`. In Figma its frame
got no auto layout, so its parts lay on top of each other. Much of the grid in component
styles is one row or one column: `display: grid; gap: 8px` for a stack,
`grid-template-columns: auto 1fr auto` for a row, `place-items: center` to put one thing
in the middle.

## Decision

**A grid whose items stand in one row or in one column is read as that row or column.**
The contract gets no new field and Figma no new kind of frame: such a grid is a box with
`flex-direction`, `justify-content`, `align-items` and `gap`, and its items have `width`
and `height`, as a flex box's do. In Figma it is an ordinary auto layout.

It is one row or one column when all of this holds, in the styles as they are stated:

- **Every item is placed in its turn**: no line, no name, no span, no `order`, and the
  grid has no named areas.
- **The tracks the flow fills first are one**, so each item starts a new track (no
  `grid-template-columns`, or one column; with `grid-auto-flow: column`, no rows or one),
  **or there are as many of them as items**, with no second row of them.
- **No track is empty.** An empty track still takes its gap.
- **Every track is one the look has a size for**: `auto` or `max-content` (the item in
  it hugs), `1fr` or `minmax(0, 1fr)` (it fills), or pixels (it is that large).
  `repeat(3, 1fr)` is three tracks.

Then:

| The look | Read from |
|---|---|
| `flex-direction` | `column` where each item has a row of its own, `row` where each has a column |
| `gap` | `row-gap` for a column, `column-gap` for a row, with the items' margins added, as in a flex box |
| An item's size along the direction | its track: `hug`, `fill` or pixels. A size the item states itself goes first. |
| An item's size across | `fill` where it stretches (`justify-items`, `align-items` or the item's own `-self` is `normal` or `stretch`), else `hug`. An image or a drawing does not stretch. |
| `align-items` | where the grid puts an item in its cell, across: `justify-items` for a column, `align-items` for a row |
| `justify-content` | `flex-start` where a track fills. Else where the grid packs its tracks (`align-content` for a column, `justify-content` for a row). Where that is not said and there is one item, where the item is put in its cell: that is `place-items: center`. |

## Outside the decision

Reads `can't compare` for the direction and where the items sit, with the reason. The
frame then gets no auto layout, as before:

- **A grid with more than one row and more than one column.** Figma has a grid of its
  own for this, with tracks, two gaps and spans. It would need new fields in the contract
  (the tracks, the second gap, an item's span) and a second kind of frame in the plugin.
  Not built here; sized for the owner's coordinator.
- Named areas; an item placed by a line or a name; a span; an `order`.
- A track that is anything else: `2fr`, a percent, `min-content`, `fit-content()`,
  `minmax()` with a least size, `repeat(auto-fill, ...)`.
- A track with no item in it.
- An item that does not fill a track of pixels or of `1fr`: it has a size of its own, or
  is not stretched, or is an image or a drawing. The room left in its cell has no word.
- A grid whose one row or one column does not span the box: a column of `200px`, or one
  that `justify-content: center` packs in the middle.

Reads `can't compare` for `justify-content` alone:

- **Columns that share the room that is left**: more than one item, a column sized by
  what is in it, no `1fr`, nothing said about packing, and a box that does not hug its
  width. A browser then widens every such column by the same amount. Figma has no word
  for that.

Not read, and listed under "Known limits":

- **A grid that is higher than its rows need**, because a neighbor is higher or it
  states a height and says nothing about packing. A browser shares the room among the
  rows. It is read as rows that are as high as what is in them, from the top. Where the
  grid states its height and has more than one item, `justify-content` reads `can't
  compare`.
- **`justify-self` or `align-self` on one item**: only whether the item stretches is
  read, as with `align-self` in a flex box.
- **A `1fr` track is never smaller than what is in it** in a browser. In Figma a layer
  that fills can be.

## Changing it

A new numbered record in this folder.
