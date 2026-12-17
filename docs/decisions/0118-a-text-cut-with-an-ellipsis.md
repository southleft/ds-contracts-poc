# 0118: A text cut off with an ellipsis is as wide as it is laid out

Date: 2026-12-12. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the seventh real system. Not read by the owner yet.

## What was seen

The seventh system's Badge, round, is a circle around a text that is kept on
one line and cut off with an ellipsis. With the sample word the browser shows
its first letter and the ellipsis. The tool read the cut (one line, 0045's
`line-clamp`) and could not read the width: the text is narrower than its
words (`what is in it is wider than it is: it shrinks in its box, which a
layer in Figma does not`). So the layer hugged its words, and the circle
showed the middle of the word, cut at both ends, in 40 of 80 variants.

## The decision

A text that is cut off after one line with an ellipsis, and is narrower than
its words, reads the width the browser laid it out at, in pixels. A text layer
of that width, cut after one line, ends in the ellipsis as the browser's does.

Every other part that is narrower than what is in it stays can't compare, with
the reason as it was.

## What it does not do

The width is the one of the mount it was read in: where the box grows with
something else in use (a wider row), the layer does not follow. On a contract
that exists the width comes as a difference to settle with `--prefer code`.
