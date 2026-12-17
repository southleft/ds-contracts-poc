# 0123: Options whose order is not written out are in the alphabet's order

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the eighth real system. Not read by the owner yet.

## What was seen

The eighth system's Card types its `size` with a type made from another
(`'default' | Exclude<SizeType, 'large'>`). The reader gives a prop's options
in the order they are written, where it can follow the type to its words
(a union of words, an alias of one). Where it cannot, it took the order
TypeScript's checker has them in, and that order changes with what the
checker looked at before: read with the four other components the Card's
sizes came as `default, small, medium, middle`, and read alone with another
order.

Since [0119](0119-defaults-seen-with-the-others-left-out.md) the default of a
prop for which several options look the same is the first of them. So
`dsc status` for all five components said "all in agreement", and `dsc status
AntCard` said `default of size: the contract has "default", code has
"medium"`. The same files gave two readings.

## Decision

**Where the reader cannot follow a prop's type to its words in the order they
are written, the options are in the alphabet's order.** The same files give
the same options in the same order, whatever else is read in the run.

Options that are written out keep the order they are written in, as before.

## What it does not do

- It does not follow more types to their written order (`Exclude`, `Extract`,
  a mapped type's keys). Such a prop's options are no longer in the order a
  person would write them: `lg, md, sm`. A person changes the order in the
  contract; a contract is never made again.
- A contract that exists keeps its options in the order it has, and its
  default: where several options look like the component with the prop left
  out, the one the contract has is the default while it is among them
  (0119, as amended with this record). Without that, the first system's Link
  and TextArea read a changed default the day this was built.

## How it is held

A test of the reader: a size typed `Exclude<All, "xl">` gives `lg, md, sm`.
Status in the eighth system's folder gives the same counts for one component
named as for all five.
