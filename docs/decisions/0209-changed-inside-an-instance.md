# 0209. What is changed inside an instance

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's menu has items with a check box in each. The item's own component has the check box hidden, and no
property shows it: in the menu of check boxes the designer opened each instance and showed it there. The
report said `0 differ` and 20 of 24 pictures were wrong, with no line that says why. A table's header row
has another fill given to its cells the same way.

## What was decided

- An instance is held against its component, layer by layer. Where a layer in it is shown or hidden, has
  another fill, border, effect or other words, or a component in it stands at other options, and no
  property of the instance says so, the report has a line under "Not carried":
  `Figma: a change inside it that no property of it says ("Radio" is shown) on "item #1"`.
- It is not carried. In code a component is told things by its props alone. The way to carry it is a
  property on the component: which one, and what it is called, is the designer's to say.
- What a property of the instance says is no such change, and neither is the color around its drawings
  (0169), which is carried.
