# 0388: A loader never gone

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`dots that are never gone`. Thumbprint's loader dots are clear at rest (`opacity: 0`) and pulse forever between 0.2 and 1. The reader runs
every animation to its end (0264); one that does not fill forwards then falls back to its rest. Thumbprint's own set came out right (its
dots read 0.2 there), but the same dots in a plain stylesheet read clear: a loader drawn empty on both sides, which the pictures would pass.

## The decision

An element clear at rest whose animation never makes it clear stands at the animation's last frame (one loop in `MIDWAY` in `render.ts`, run
before a reading and before pictures, beside 0319's dashes). Only opacity: other properties keep 0264's reading.
