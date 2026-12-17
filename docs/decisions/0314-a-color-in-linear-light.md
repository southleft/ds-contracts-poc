# 0314: A color in linear light

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

rsuite works out the color of words on a background in the stylesheet itself: a relative color, `color(from var(--bg)
srgb-linear calc(1 - clamp(0, sign(r * 0.2126 + …), 1)) …)`, white on a dark background and black on a light one. Chrome hands
the result back as `color(srgb-linear 1 1 1)`, which the tool did not read: the text color of the primary Button and of most
Tags read can't compare, and the sets were drawn with Figma's default black.

## The decision

`cssColor` reads `color(srgb-linear r g b / a)`: the three are light as it is, and are given the curve a screen has, as
oklab's linear red, green and blue are.

## Costs

A few words in `cssColor` in core's `look.ts`, and a line of its test.
