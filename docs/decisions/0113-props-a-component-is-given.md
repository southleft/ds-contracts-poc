# 0113: Props a component takes from React or from a package

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system. Not read by the owner yet.

## What was seen

The seventh system's Checkbox is built on an `<input>` and takes `checked`
from React's own types. The tool reads the props a component declares in the
project and leaves the rest out (the design's point 12: some fifty attributes
on every set otherwise). So the set of a checkbox had no checked variant, and
nothing a person could write brought one: only `children` (0064) and the prop
named in `code.disabledProp` are read from outside the project. A component
that wraps one from a package (the fourth system's way) is in the same place
for every prop the package declares.

## The decision

`code.props` in the setup file lists props to read though the component does
not declare them in the project: `"props": ["checked"]`. A prop named there is
read on every component whose props type has it, as one the component declares
itself would be: true/false, a choice, a text or a number. It is declared,
never guessed: the tool names none itself.

## What it does not do

It is one list for the whole system: a prop named there is read on every
component that has it. Where that is one component too many, the contract of
that one can keep the prop on code's side (`"only": "code"`, 0054).

A prop the component only passes on to its element does what the element does
with it: `checked` without a handler makes React warn in the reader's page,
and renders.
