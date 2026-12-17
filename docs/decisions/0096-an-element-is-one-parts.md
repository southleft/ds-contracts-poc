# 0096: An element is one part's

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth real system read from a clean start. Not read by the
owner yet.

## What was seen

The system's Button has a layer for its edge in one of its four variants, before
the element that holds its words. The edge has no class of its own, so its part
is found by its place: the third `span`. In the three variants without an edge
the third `span` is the element that holds the words. Two parts then read the
same element, and every set of those variants was drawn with its words twice,
with "0 differ".

A second fault stood behind it. The element that holds the words has other
classes in the other variants. A new contract matched it to the first element
it shared a class with, which was the edge: every element of the system shares
one class, a reset. The words then got a part under the edge too.

## Decision

**An element is one part's.**

- A part found by its place (`span:nth-of-type(3)`) that lands on the element of
  another part of the same box, one found by a tag or a class, is not there in
  that combination, with everything in it. It reads as not displayed, as an
  element that is not there does (0084), and has its other values from the
  nearest combination that shows it.
- It holds only where some combination has the two apart: two parts a person
  wrote onto one element stay as they are.
- In a new contract, an element whose classes changed with an option is the one
  it shares the most classes with, and no longer the first it shares one with.

## What it does not do

- Two parts both found by their place can still meet on one element.
