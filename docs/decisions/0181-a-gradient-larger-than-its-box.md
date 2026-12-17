# 0181. A gradient larger than its box is the piece of it that shows

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`shimmer`. The bar of a progress bar with no value, and the light that runs over a skeleton, are a
gradient twice as wide as its box (`background-size: 200% 100%`), which an animation moves. It read
can't compare, and the set had an empty bar. Seen on the first system's ProgressBar.

## What was decided

Where a gradient runs straight across or straight down, and is larger than its box along that line
and as large as it the other way, its value is the piece that shows, as a gradient of the box: its
stops are moved to where they stand in the box, and the two ends get the color the line has there.

A gradient smaller than its box, at an angle, or around the middle and larger than its box stays
can't compare, with the reason it has today. What an animation does over time is not carried, as
before: the set shows the component as it stands at the start.
