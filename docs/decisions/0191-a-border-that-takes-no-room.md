# 0191. A border that takes no room in Figma

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`a border with no room`. Figma has a choice for a frame with auto layout: whether its border counts in
the layout. It does not, unless a designer turns it on, and no border of the kit does. The border is
then drawn over the padding. In CSS a border takes its own room. So a box that hugs what is in it was
larger in code, by the border on every side: an outlined badge, button or card 2px wider and 2px higher
than the set it was written from. The sides agreed with "0 differ", since both say "hug", and the
pictures allow 4px for the width of words. Measured on the kit's Code set on 2026-12-13.

## What was decided

- In a set whose part has no look yet in the contract and none in code, such a border reads as an
  outline inside the edge: its width, its color and their variables, and a distance of minus its width.
  That is what CSS has for a line that takes no room (`outline-offset: -1px`). The padding keeps its
  variables. A component written from the set has the size the set has.
- Where the contract or code has a border on the part, Figma's border is compared as a border, as
  before: a person who writes `border` in code means this border. Where the box hugs, "Not carried"
  says the box in code is larger by it.
- Where the contract has an outline on the part and no border, Figma's border is that outline. What
  sync writes to it goes into the designer's own border, as in 0189. Given another distance, the
  outline moves to the layer the tool draws outlines as.
- What the tool draws is not changed: its borders take room, as in CSS.

## What was looked at and left

Padding less the border (`calc(var(--space) - 1px)`) gives the same box, but the contract would lose
the variable of every padding, and an outlined variant would need its own padding at every size. An
inner shadow gives the same picture, but a shadow's color is no variable in the contract.
