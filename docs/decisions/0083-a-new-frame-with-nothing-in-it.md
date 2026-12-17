# 0083: A frame the tool makes with nothing in it and no size is as large as nothing

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), part A: sets drawn from code that look like the component. Not read by
the owner yet.

## What was seen

A status of the four real folders against the sets drawn from them, after 0080
(a frame that hugs nothing the tool reads is as large as it stands). Four sets
that read "0 differ" before now differ, each by the same line:

    width of div: the contract has "hug", Figma has "100px"

They are a progress bar's fill in three systems and a button's `::before`. Each is
a box with nothing in it whose size code could not state (`its width is 0%`, a
value that is a number), so the contract had no size for it. Figma makes a new
frame 100 by 100, and a frame that hugs nothing keeps the size it has: the bar was
drawn 100 wide where code shows none. Two of them were on the list of sets that
look wrong at "0 differ" (2026-12-11). Until 0080 the plugin read such a frame as
"hug", which is the word the tool had given it, and nothing differed.

## Decision

**A frame the plugin makes starts at the smallest size Figma takes**, which the
plugin reads back as 0 (as it does for a size of 0 the contract states). What is
put in it, or a size the contract gives it, makes it larger as before. A box with
nothing in it and no size from the contract is then as large as nothing, which is
what an element with nothing in it and no size is in a browser.

## What it does not do

- A set drawn before this keeps its 100 by 100 frames, and its report now says
  `Changed in Figma; sync writes "100px" to the contract`. That would write
  Figma's accident into the contract. Remove the set and draw it again instead.
- A box code gives a size the tool cannot read is still not drawn at that size.
  It is drawn at none, and the reason stays under "Can't compare".
- A variant's own frame is not changed: one with nothing in it and no size is
  still Figma's 100 by 100.
