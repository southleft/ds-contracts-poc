# 0100: A part that is turned

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on one of the two sets of the 41 that still do not look like their
component. Not read by the owner yet.

## What was seen

The second system's Checkbox draws its tick as a small box with two borders,
out of the layout, turned 45 degrees (`transform: scale(1) rotate(-45deg)`,
about its bottom right corner). A turn was not carried: the report said
`transform is not carried` under "Not carried", and the set shows a corner
where the component shows a tick. A tick or a chevron made this way is in most
systems. Of the 56 components in the seven folders, 7 name a transform there:
a turn, a shift, or a scale.

A shift of a part that is out of the layout is carried already, in its sides.

## The decision

A turn is a field of a box's and a drawing's look, `rotate`: degrees clockwise,
written as CSS writes them (`45deg`, `-45deg`), and `0deg` at rest. It is never a
token.

**In code** a part is turned where its `transform` is a turn, with or without a
shift, or where its `rotate` property is an angle; one of the two, not both.
The part has to be out of the layout. A part in the layout that is turned
reads can't compare: a browser leaves the room of the unturned box, and Figma
makes room for the turned one.

**In Figma** it is the layer's rotation. Figma counts the other way round, and
turns a layer about its top left corner; the plugin turns it about its middle,
as Figma's own panel does and as CSS does unless told otherwise.

**The sides are those of the part before it is turned, about its middle.** Where
code turns a part about another point (`transform-origin`), that is the same
turn about the middle and a shift, and the shift goes into the sides, where a
shift already goes. So `left: 7px` in a stylesheet can read `left: 6.55px`.

A new stylesheet (0040) gets `rotate: 45deg`, and its render proves it.

## What it does not do

- A scale (`scale(0.95)` on a pressed button) is not carried. A part whose
  transform is more than a turn and a shift reads can't compare for its turn; its
  sides read as before. (A scale to nothing became "not displayed" the same day:
  [0102](0102-a-part-scaled-to-nothing.md).)
- A turn of a text, or of a part in the layout.
- A turn in three dimensions, a skew, a `rotate` together with a `transform`.
- A designer's turn reaches code as a `By hand` line, like every style but a
  value swapped in a CSS Module.

## What was seen once built

On the second system's Checkbox (2026-12-12): the tick read `-45deg`, with
`left: 6.55px` and `top: 10.41px` where the stylesheet has 7px and 6.5px, and came
as a conflict ("have not agreed on it before": Figma had `0deg`), settled with
`--prefer code`. The set then showed a tick, 3 px too low, and a white corner in
the empty box: the margin that pulls the tick up, and the tick that is scaled to
nothing while the box is not checked. Those are 0101 and 0102. After the three the
set matches a browser's picture of the three states.

The fixtures' Toast has a mark on its top border, a square turned by 45 degrees:
`transform: rotate(45deg)` in the CSS Module, `rotate: 45deg` from Tailwind's
`rotate-45`, and both read the same.
