# 0131: A gradient that does not fill its box is not read as one that does

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system. Not read by the owner yet.

## What was seen

The ninth system draws the line under a link as a background: a gradient of
one color, one pixel high, at the bottom of the box, not repeated
(`background-size: 100% 1px`). The reader looks at `background-size` only for
a picture. It read the gradient as one that fills the box, and the set had a
black bar where the link's words are, with "0 differ".

## Decision

**A gradient is read only where it fills its box**: `background-size` is
`auto`, `cover`, `contain` or `100% 100%`. Any other size reads can't compare,
with the size in the line: Figma places a gradient over the whole frame.

**The report says it in its first lines**, by the component's name: the set
does not show that gradient as code does. A line under a link is a thing a
person sees is missing, and "0 differ" does not count it.

**The same first line for a picture (added 2026-12-13, before its code).** A
picture in a background that is not repeated and stands at a size or a place of
its own (`background-size: 16px auto`, `no-repeat`, `50% 50%`) has read can't
compare since pictures were first carried, with the reason under "Can't
compare" alone. Seen on the tenth system: the mark that closes its Alert and
the knob of its switch are such pictures, and neither set has them, with "0
differ". The ninth system's Input has its tick for a valid value the same way.
The report now says it in its first lines as it does for the gradient: the
component's name, `code draws a picture at a size or a place of its own, which
Figma has no word for`, and that the set does not show it as code does. The
line the gradient's words stood on holds both; no line of source is added.

## What it does to a contract that exists

A contract that has such a gradient keeps it, and code now has no word there:
the report names it under "Can't compare", and the set keeps the fill it was
drawn with until a person takes it out.

## How it is held

A row of the case table, and the first lines of that table's report.
