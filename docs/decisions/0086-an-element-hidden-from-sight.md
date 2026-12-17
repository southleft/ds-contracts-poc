# 0086: An element that code hides from sight is not displayed

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), part A: sets drawn from code that look like the component. Not read by
the owner yet.

## What was seen

The second system's toggle keeps two elements for a screen reader that nobody
sees: its real button, and its label where the label is hidden. Its stylesheet
gives each the usual rule for that: out of the layout, one pixel wide and high,
clipped.

    position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0);

The set was drawn with both as a frame of one pixel with a text in it, standing in
the row. A variant with the label hidden was 79.5 high in Figma and 26 in the
browser, at "0 differ". The report said of their place, under "Can't compare":

    144 values of the look (code: it is placed against an element further up, not the one it is in)

Every system has this rule under some name (`sr-only`, `visually-hidden`), and it
is on a label or a real control in most form components.

## Decision

**An element that is out of the layout, no wider and no higher than one pixel,
and clipped (`overflow` that is not `visible`, with a `clip` or a `clip-path`) is
read as not displayed** (`display: none`). The reader's page says so, where it
reads the element's styles; everything after it sees an element that is not
displayed (0047): its part is hidden in Figma and takes no room, and what is in
it is hidden with it.

## What it does not do

- It does not look at a class name. An element hidden another way (moved off the
  page, `opacity: 0`, a text of no size) is read as before.
- The report has no line for it. The part is in the contract, with
  `display: none`.
- A set drawn before this keeps its one-pixel frames in the row: sync hides them
  where the contract and Figma agreed on "shown" before (a change in code), and
  the variant then has the height the browser gives it.
- A part of a contract that exists which a true/false prop shows, and which code
  hides from sight, stays a difference: the contract takes "none" from code, and
  a layer in Figma that a property shows cannot be hidden. A new contract has no
  such part (what a prop brings and the styles do not display is no part), so the
  way out is to take the part out of the contract, or to make the contract again.
  Seen the same day on the first system's button, which keeps a copy of its label
  for a screen reader while it is loading.
