# 0238. The wait for pictures

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

The browser has 30 seconds for a component and 50 milliseconds more for each mount. Holding a set's
pictures against the component counted as that. A picture that looks the same is settled in a tenth of
a second. One that does not is held in every way there is, which took 0.6 seconds. So a set of 64
variants that all looked wrong ran out of time, and its report read `not compared: the browser … did not
answer within 33.2 seconds`. The sets the check is for were the ones it gave up on.

## What was decided

Each picture adds three seconds to the wait. A set that looks right takes as long as before: the wait
is how long the tool puts up with silence, not how long it takes.
