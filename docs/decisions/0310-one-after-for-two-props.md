# 0310: One ::after for two props

**Status:** decided by the agent on 2026-12-16, under the owner's standing word to make the calls.

## What was wrong

Semantic UI's Checkbox draws its mark in the label's `::after`: no mark at rest, a check where `checked` is on and a dash
where `indeterminate` is. A new contract took the `::after` each prop brought for an element of its own, as it does for two
drawings in one box (0140), and named both by their place: `::after:nth-of-type(1)`. A pseudo-element has no place among
its siblings, so the contract was not valid, and `generate` wrote none: the component was blocked cold.

## The decision

An element has one `::before` and one `::after`. Whatever brings one, it is the same part: `mergeFlip` holds the one an
earlier prop brought as its twin. Where the props draw different marks there, the report already says what a true/false
property cannot carry, and to make the props variants; read as variants, each combination is read in its own mount (0124).

## Costs

One condition in `mergeFlip` in `code-look.ts`, and a test in `look.test.ts`.
