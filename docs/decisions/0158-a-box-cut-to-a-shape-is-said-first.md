# 0158. A box cut to a shape is said in the first lines

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

## What was wrong

The sixteenth system's check box draws its check as a dark box cut with `clip-path`
and turned. A contract has no word for the cut. The set has the whole box: a dark
square, turned, where the browser shows a check. The report said `clip-path is not
carried` far down, under "Not carried", and ended with "all in agreement". The goal
asks that a set which does not look like its component says so in the first lines.

## Decision

**A component with a part that `clip-path` or a mask cuts is said in the first lines of
the report, as a gradient that does not fill its box is (0131):** "code draws a box cut
to a shape, which Figma has no word for. The set does not show it as code does."

A mask counts where it is made from a picture (an icon drawn as a mask over a color). A
gradient does not: the fifth system has an opaque one on its Toggle, which cuts nothing
and is there for an old fault of one browser. A gradient that does cut stays under "Not
carried" alone.

The line under "Not carried" stays, with the part and the value. Nothing is compared,
written or drawn differently. The report knows it by the words of core's line, so the
two wordings go together.

## What it does not do

It draws no cut shape. Figma could hold one as a vector made from the polygon; that is
a drawing of its own, and is not built.
