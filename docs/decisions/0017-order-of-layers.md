# 0017. Which part lies over which

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator asked for this piece on that day: "Carry what CSS itself fixes (a
positioned element paints above what has no position, and `z-index` changes that) as the
order of layers, and name what cannot be told."

Since [0015](0015-out-of-flow.md) parts can lie over each other. Figma draws layers in
their order, the last one on top, and the tool made them in the order of the parts. A
browser does not draw in the order of the elements: an element with a position is drawn
over one with none, wherever it stands, and `z-index` moves it further. So a `::before`
that lies over its element's words in code lay under them in Figma.

## Decision

**A box carries one more field, `z-order`: the order its parts are drawn in, bottom
first.** It is `auto`, which is the order of the parts in the contract, or the names of
all its parts in another order, with a space between them.

```json
"styles": { "z-order": "div actionLabel before button" }
```

**In code** the order is worked out from what CSS fixes, for the elements of a box's
parts:

1. An element with a `z-index` below zero.
2. An element with no position, in the order of the elements.
3. An element with a position (`relative`, `absolute`, `fixed`, `sticky`) and no
   `z-index`, or one of `0`, in the order of the elements.
4. An element with a `z-index` above zero, the lowest first.

`z-index` counts where CSS lets it: on an element with a position, and on an item of a
flex box or a grid.

**In Figma** the order is the order of the layers, and for layers in an auto layout that
is also where they stand. So only a part that is out of the flow can change its place in
the order. The parts in the flow keep the order of the elements, and each part that is
out of the flow goes right over the last part that lies under it.

- The plugin moves a box's layers into the order it is told. A layer that is no part of
  the contract keeps its place.
- The order is read from Figma as the layers stand, so a designer who moves a layer has
  changed it.
- The order is a value like any other: it can differ by option and by state, and a rule
  can set it.
- A part that is not there in a combination (hidden by a true/false prop) keeps its
  place among the parts.

## Outside the decision

- **A part that lies under something in the flow that comes before what it lies over**
  cannot be drawn so: its one place in Figma's order cannot be both over the second and
  under the first. It is drawn over both and named `not carried`.
- **Two parts in the flow whose `z-index` puts the later one under the earlier.** They
  keep the order of the elements. Parts in the flow do not overlap in anything the tool
  carries, so nothing shows.
- **Elements deeper down.** Each box orders its own parts. In CSS an element without a
  stacking context of its own lets what is in it mix with what is around it. Listed
  under "Known limits".
- **Other things that make a browser draw an element later**: `opacity` below 1, a
  `transform`, a filter. Listed under "Known limits".
- **The CSS property `order`**, which changes where an item of a flex box stands. Not
  read. Listed under "Known limits".

## Changing it

A new numbered record in this folder.
