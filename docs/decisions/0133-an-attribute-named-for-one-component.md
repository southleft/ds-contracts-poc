# 0133. A prop can be named an attribute for one component

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it. It is listed in `docs/design.md` under "Calls the owner has not confirmed". This
record was written before any code for it.

## What was wrong

`code.attributes` in the setup file (0063) names a prop by its name alone, so it
holds for every component that declares the prop. Two things seen say that is too
wide:

- On the second system (2026-12-10), `type` is an attribute in one component and
  its color in another. Named, the second lost its colors; not named, the first was
  mounted with a sample text for an attribute.
- On the tenth system (2026-12-13, a system styled by one stylesheet of class
  names, walked from a clean folder), the check box draws its own box and label
  only while it is given no `children`: with children it renders the children and
  nothing else. Every text prop is mounted with a sample text, so the set was the
  word "Children" in 48 variants, with no box in any. The report says so in its
  first lines (0108), and the guide's remedy is to name the prop under
  `code.attributes`. But `children` is the label of the system's Button, Badge,
  Alert and Card: named there, all four are drawn with no words.

  The same folder had a second case. Its Card has no background color while `bg`
  is left out, and a contract has no word for a prop that is left out (0120), so
  the guide says to name `bg` under `code.attributes` to draw the plain card. The
  Badge's `bg` is its color and has a default: named, the Badge lost its eight
  colors.

An outside person who follows the guide is stuck there: each choice breaks another
set.

## Decision

An entry of `code.attributes` that is a component's file, a colon and a prop's name
holds for that component alone:

```json
"attributes": ["className", "href", "src/FormCheck.tsx:children", "src/Card.tsx:bg"]
```

The file is written as `code.components` finds it and as `dsc generate` is given
it (the path from the setup file's folder). An entry with no colon is a prop's name
and holds for every component, as before.

A prop named this way is not carried and gets no sample text, as any attribute: the
report lists it under "Not carried" with the same words.

## What it does not do

- `code.samples` (0092) stays by the prop's name alone: a value an attribute is
  mounted with holds for every component that declares it.
- It gives no word for a prop that is left out (0120). A person still chooses
  between the look with the prop left out and the looks of its options.
- The tool names none itself, for one component or for all.
- A contract that exists keeps the prop until it is made again: delete the contract
  and its copy in `contracts/.base/`, and generate, as the guide says for 0063.

## Tests

`packages/cli/test/read-props.test.ts`: the case for 0063 holds that a prop named
with another component's file is carried, and with its own file is not.
