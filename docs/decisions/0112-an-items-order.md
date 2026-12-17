# 0112: An item's order in a row or a column

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system. Not read by the owner yet.

## What was seen

The seventh system's Checkbox puts its label on the left by giving the box
`order: 2` and the label `order: 1`. The reader named `order` under "Not
carried" and read the items as they stand in the markup, so the 60 variants
with the label on the left were drawn with the box on the left, as the other
60, and the report said "0 differ".

## The decision

The items of a flex box stand in the order their `order` gives, and where two
have the same, as they stand in the markup. Everything that asks where an item
stands gets that: the gap between two items, which is first and last, and the
order of the parts (`z-order`), which in Figma is the order of the layers. In
a reversed box (0105) that order is then reversed. `order` is no longer named
under "Not carried".

## What it does not do

An `order` in a grid stays `can't compare` for the grid's direction (0027). A
part out of the layout has no place among the items, so its `order` says
nothing.

Contracts that exist: a component with an `order` gets another `z-order` in
some combinations, which comes as a change in code.
