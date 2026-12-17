# 0307: A margin back to the middle

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

PrimeReact 10's switch draws its knob as the slider's `::before`: `top: 50%` and `margin-top: -0.625rem`, half of its
height of `1.25rem`. A side at 50% stays as it is stated, for the middle, and `inset` in core read the middle only where
a translate takes half the element's size back. The margin went unread: the knob's top read can't compare, the margin
stood under "Not carried", and the set had the knob at the top of its track, half a knob too high. The pictures said
so ("2 of 4 variants look the same"); the facts said 0 differ.

## The decision

A side at 50% is the middle where what takes it back along that side, a translate and a margin together, is half the
element's size (`inset` in `code-look.ts`). The margin is then carried there, as an auto margin that centers is.

## Costs

Two lines in `inset`, one in the watch of what is carried, and a row of the case table.
