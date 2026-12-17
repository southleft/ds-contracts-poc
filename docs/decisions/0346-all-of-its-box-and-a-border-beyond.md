# 0346: All of its box, and its own border beyond it

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`full and bordered`. A part told `width: 100%` (or a height) under `box-sizing: content-box` with a border or padding of its own is
larger than its box by those: the browser lays it out past the room it fills. The reader read "fill" and then, seeing it laid out
larger than the room, said it could not compare (0046, rule 10). The run that drew the set then gave the contract what Figma had
drawn where it said nothing: 2px. Geist UI's toggle has its track so, 30px in a label 28px wide, and the set had a bar 2px wide with
the knob beside it in 20 of 20 variants. The pictures said so in 15.

## What was decided

Where a part read as "fill" is laid out larger than its room by just its own paddings and borders along that size, under
`content-box`, it is the size it is laid out at, in pixels. A layer in Figma that fills takes its border inside, so "fill" would draw
it 2px smaller than the browser does, and a fixed size draws it as the browser does, past its frame.

## What it costs

Such a part no longer follows its box in Figma: where the box is resized, the part stays as wide as it was.
