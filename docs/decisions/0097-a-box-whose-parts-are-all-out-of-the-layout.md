# 0097: A box whose parts are all out of the layout

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the sixth real system read from a clean start. Not read by the
owner yet.

## What was seen

The system's Divider is a box with no height and a line in it that is out of the
layout. Code read the box's height as "hug". In Figma a frame that hugs nothing
keeps the size it was made at, and the report said `height of root: the contract
has hug, Figma has 0px`, in every run.

## Decision

**A box with nothing in its layout reads the size it is laid out at.** That was
the rule for a box with nothing in it at all (a field to type in). It now holds
as well where every element in the box is not displayed, or is out of the layout
with a side that is read, and the box has no words of its own.

- "A side that is read" is what puts a layer out of the layout in Figma (`lift`
  in the plugin): one distance to a side is enough. An element out of the layout
  whose sides are all can't compare (none stated, or held to an element further
  up) is drawn in the layout there, and the box around it hugs it, as before.

## What the first build got wrong (the same night)

The first build took every element out of the layout, whatever its sides. The
second system's Search has its icon in such a box, held to an element further
up; the box read 0px, and with that applied the icon was drawn under the field
and could not be seen, with "all in agreement". It was found by looking at the
six sets the new build changed, beside the pictures they were judged by, and
put back: those pictures are the same pixel for pixel now.
