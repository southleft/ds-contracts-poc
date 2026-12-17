# 0224. A gradient that starts outside its box

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`stop-outside-the-box`. `linear-gradient(black -15%, transparent, white 120%)`: a color whose
place is under 0% or over 100%. The box shows the piece between. The gradient read can't
compare, and the second layer of a system's "classic" buttons was missing in 48 of 120
variants.

## What was decided

The piece that shows is cut out as it is for a gradient larger than its box
([0181](0181-a-gradient-larger-than-its-box.md)): the colors at 0% and at 100% are worked out, and
what lies outside is left away. A color that was worked out has no token.
