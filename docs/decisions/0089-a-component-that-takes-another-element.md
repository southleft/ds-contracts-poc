# 0089: A component that takes another element through `as`

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the fifth real system read from a clean start (CSS Modules; its
components take `as`). Not read by the owner yet.

## What was seen

Two of the first five components of that system were read wrong, both through
the type that lets a component be another element (`as="a"`):

- One had **no props at all** in its contract, and was drawn as one empty pill.
  Its type has two call signatures: a generic one first, whose props depend on
  what `as` is given, and the plain one React's `forwardRef` gives. The reader
  took the first, and TypeScript knows no props of it until it is used.
- One had **no text**, and was drawn as an empty frame. Its type has the generic
  signature alone, and there TypeScript gives `children` the type `any`. The
  reader said `children: typed any or unknown` and did not carry it.

Nothing in either report said the component was read short: the first said
`as: an object or mixed type` under "Not carried", and "0 differ".

## Decision

1. **A component whose type has several call signatures is read from the first
   one that is not generic.** Where every one is generic, from the first, as
   before.
2. **`children` typed `any` or `unknown` is content**, read as React's own
   `children` is ([0064](0064-children-that-react-gives.md)): a text prop,
   kept in a new contract only where a mount shows its sample text. Any other
   prop typed `any` or `unknown` is not carried, as before.

`as` itself is then a prop like any other, typed as the one element it stands
for (`"span"`). It is no text and no choice: a system names it under
`code.attributes` ([0063](0063-a-prop-that-is-an-attribute.md)). The tool names
none itself.

## What it does not do

- It does not read what a component looks like as another element.
- A contract that exists is not changed by the first point until it is made
  again: its props are merged in as new ones, each with its line in the report.
