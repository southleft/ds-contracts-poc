# 0282. True by default in every combination

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

0279 says a true/false prop with no default written is true by default where the component
with it left out looks like it on and not like it off. It asked one combination, the one at
rest. Backpack's input has `valid`, which has three looks: left out (neither), `true` (a tick
at the right end) and `false` (a red border). At rest the input's clear button is always shown,
and the stylesheet then covers the tick ("set background to override any validity icons"),
so there left out looks like `true`. 0279 made `valid` true by default, and the status of a
set that agreed said its 2,880 combinations differ in 5,591 values.

## Decision

**A prop is true by default only where the component with it left out looks like it on in every
combination that has both mounts** (`trueByDefault` in `code-look.ts`), and not like it off at
rest. One combination where they differ leaves the prop as it was: no default, left out at rest
(0121). The third look of such a prop stays in the known limits.

## What it costs

A few lines in `trueByDefault` and a test.
