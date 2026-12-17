# 0183. What is clipped to nothing is not displayed, whatever its size

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`clipped`. A screen reader's element is told by its size: a pixel wide and high at most, and clipped
([0086](0086-an-element-hidden-from-sight.md)). The first system's ProgressBar hides its label and
its track that way, and both have a least width of their own, so they are 48px wide. The set had a
thin line where code shows nothing, and 48px of empty room before its bar.

## What was decided

An element out of the layout whose `clip` is a rectangle with nothing in it
(`clip: rect(0, 0, 0, 0)`) is not displayed, however large it is laid out. The rule of 0086 stays
beside it for the ones that are clipped another way.
