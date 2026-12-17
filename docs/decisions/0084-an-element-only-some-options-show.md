# 0084: An element that only some options show is a part, not displayed where it is not there

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), part A: sets drawn from code that look like the component. Not read by
the owner yet.

## What was seen

The second system's inline loading shows a ring while it is active, a green check
when it is finished and a red mark on an error. Its set was drawn with the same
ring for all four statuses, at "0 differ". Two lines stood in its report, far down:

    93 values of the look (code: nothing in code matches "div.cds--inline-loading__animation")
    an element has no part: svg.cds--inline-loading__checkmark-container

The parts of a new contract come from the component at rest, and from each
true/false prop switched on. An element that another option of a choice brings got
no part. And a part whose element is not there in a combination had no reading
there at all, so Figma's layer stood as it was drawn. The same two lines stand in
the reports of the text input, the number input and the checkbox (their warning
and invalid icons), and they are what a status icon in any system reads as.

0078 already says it for Figma: a part whose layer a variant does not have is not
displayed there, where some variant has it.

## Decision

1. **In code, a part whose element is not there in a combination, and is there in
   another, is not displayed in that combination** (`display: none`). Its other
   values are read where it shows, in the nearest combination that has it, as for
   an element the styles hide (0047). A part whose element is in no combination
   still reads `nothing in code matches`, which is a selector to correct.
2. **A new contract gets a part for an element that one other option of a choice
   brings**, read with every other prop at rest. It is told from the elements
   beside it by a class of its own; one that has none is left without a part, and
   the report says so as before (`an element has no part`). A drawing whose markup
   is another one is another element.

## What it does not do

- A drawing that changes its markup with an option and keeps its classes (an icon
  for each kind of a notification) is still one part with the drawing at rest.
- A text that shows one prop in one combination and another prop in another (a
  toggle's "On" and "Off") is still one part bound to the first.
- A contract that exists gets no new part: a contract is never made again. Its
  parts that are missing in a combination now read `display: none` there, and
  sync hides the layer in those variants.
- An element two options away from rest (there only where two choices are both
  off their rest) gets no part.
- A part that a true/false prop shows, and every part in it, keeps its reason
  where it is not there (`nothing in code matches`): a layer in Figma that a
  property shows cannot also be hidden in a variant. Seen the same day on the
  second system's checkbox, whose warning icon is gone while it is disabled: read
  as not displayed, the contract and Figma could not agree.
