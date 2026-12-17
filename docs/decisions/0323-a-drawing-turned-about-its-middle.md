# 0323: A drawing turned about its middle

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Atlassian's spinner is a circle whose dashes show a fifth of it, in an `svg` turned 230 degrees about its middle by an
animation that rests where it ends. A turn counts in the layout only where both sides leave the same room (0233), so
this one was "can't compare" and the transform "not carried": the set drew the arc unturned, at the lower right, where
the browser shows it at the top. The picture check said 41 of 100 variants of the Button looked different.

## The decision

An `svg` turned about its middle by a turn and nothing else, whose shapes all stay within the circle the drawing's
view leaves (so the corners the browser cuts with the turned box cut nothing), is the same drawing with its shapes
turned: the markup holds them in a group turned about the view's middle, and the element has no turn. A circle is
measured as one, an ellipse by its larger radius, any other shape by the corners of its box, each with half its stroke.
Said by the page (`turnOf` in `render.ts`, asked by `read` and `svgOf`). A drawing that is turned another way, or that
reaches past that circle, is as before. On a contract that exists the markup comes as a conflict, settled with
`--prefer code`.

A turn by a multiple of 90 degrees stays the part's `rotate` (0233): a contract that exists carries it so.

## Costs

Some lines in the page and a row of the case table.
