# 0259. A gradient sized in pixels, and a piece that shows nothing

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`a-gradient-sized-in-pixels`. Radix paints its Switch's track with a gradient four and a half tracks long, the
accent at one end and nothing at the other, and slides it: the checked track shows the accent piece, the unchecked
one the empty piece. 0181 reads the piece a gradient shows where its size is in percent. Radix gives the size as a
`calc`, which the browser answers in pixels (`72px 100%`), so the track's paint read can't compare. Settled for code,
the checked track would have been drawn gray.

## What was decided

1. **A gradient's size in pixels is the share of its box those pixels are**, and is then read as 0181 reads one in
   percent.
2. **A piece that is transparent all along draws nothing** and is left out, as a layer sized at nothing is (0154).

## What it does not do

A piece of one opaque color stays a gradient of one color: drawn so in Figma it looks the same, and a kit that
paints it as the box's fill reads as differing there.
