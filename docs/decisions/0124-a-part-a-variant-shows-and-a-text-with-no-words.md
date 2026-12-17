# 0124: A part that a prop drawn as a variant shows, and a text whose element has no words

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the eighth real system. Not read by the owner yet.

## What was seen

The eighth system's Card has a true/false prop `loading`. With it on, the
Card shows a skeleton in place of its children, in a column, and clips. The
report said, under "Not carried", that a true/false property cannot carry what
`loading` changes, and how to carry it: `"kind": "VARIANT"` on the prop. A
person who did that got two things.

1. **A difference no sync settles.** The skeleton is a part the prop shows
   (`"visible": { "prop": "loading" }`). Code reads such a part with the prop
   on, in every combination, because a true/false property in Figma shows the
   layer and the look is the layer's. With the prop drawn as a variant, the
   combinations with `loading` off are variants of their own, and their layer
   is hidden: Figma said "not displayed" there, the contract took it at the
   end of the draw, and code said "shown". 32 values, "in code it is changed
   by hand", in every run after.
2. **Loading variants that are not the component.** With `loading` on, the
   element that holds the children's words holds the skeleton and no words.
   The text part read "the element found in code does not show the children
   prop": can't compare, 640 values, and the set kept the word "Children"
   above the skeleton.

## Decision

**A part shown by a true/false prop that the contract draws as a variant is
read in each combination's own mount.** Where the prop is off the element is
not there, so the part is not displayed there
([0084](0084-an-element-that-is-not-there.md)), on both sides. The part is
also no longer one that is "held only" nearer the rest at the edge of a reach
([0056](0056-how-far-a-contract-reaches.md)): the prop is in the combination.

**A text part whose element is there and has no words of its own in a
combination is not displayed there.** A copy of the element from the nearest
mount that shows the words stands in for it, as for any element that is not
there (0084), so the text keeps the look it would have. This holds for a text
with an element of its own and for a text in its box's element; the box stays
as it is.

## What it does not do

- A part shown by a prop that is a true/false property in Figma is read as
  before, with the prop on.
- An element that shows other words than the prop's (another element at its
  place, another prop's words with no part of its own) still reads can't
  compare, with the same line.
- On a contract that exists, a text that code leaves out somewhere comes as a
  change in code: sync hides the layer in those variants.

## How it is held

A test in core for each half: a part a switch shows reads "not displayed"
where the switch is off and its fields where it is on; a text in a box that
holds another element and no words reads "not displayed" there, and its box
does not. The eighth system's Card with `loading` as a variant: all in
agreement after one sync, and its loading variants looked at beside the
browser.
