# 0202. Six thousand mounts

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`reading its look takes 5952 mounts and the limit is 4000`. A kit's Badge (744 variants) and its Button
(1,152 combinations) got no component: what is written is proved by a render, and the reader refused
to render that many. Nor was anything written for them in a list item that holds both.

A contract made from code gets a reach where it passes the limit (0056). For a set a designer drew that
is the wrong way out: two props away from rest is 228 of the Badge's 744 variants, and what goes is the
high contrast of each color, which the designer drew.

## What was decided

- The limit is 6,000 mounts, as it is for the combinations of a look. The record 0056 measured 6,240
  mounts as read in 194 seconds with 1.9 GB, and since then the reader takes them back a hundred at a
  time.
- The reader asks the page once for the elements a state is asked of, and sends all the states
  together. It asked for each mount by itself and waited for each answer, and each time the browser went
  through, or styled, the whole page again. A status of an Icon Button with 2,880 mounts took 98
  seconds and takes 18. A Badge with 5,952 did not answer within 327 seconds and takes 17.
- A contract that has a reach keeps it. A new one from code gets one only past 6,000.
- Past that a contract from Figma is still named and waits for a person to give it a reach.
