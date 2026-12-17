# 0075: No contract for a component that does not render

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"), on the owner's word of the same day ("Please move forward with whatever
your recommendations are"). Not read by the owner yet.

## What was seen

In the third rehearsal round the first `generate` of a Button could not render it:
first a value its build puts in was missing (0074), then the theme around it
(`code.wrapper`). Both times `generate` wrote the contract all the same, with the
props and nothing else: no look, no state, no reach. With the setup put right, a
second `generate` said `already has a contract. Nothing to generate.` and ended
with code 0. `sync` then found 161,280 values only in code for it: the Button has
eight true/false props, and a contract gets its reach
([0056](0056-how-far-a-contract-reaches.md)) only when it is new.

## Decision

1. `generate` writes no contract for a component that does not render (it does
   not build, or throws when it is put on the page). The report says, under
   "Needs attention":
   `Button: no contract is written for it: Button could not be rendered: .... Put that right and run dsc generate again.`
   The command ends with code 1.
2. Where a component throws on the page and the setup file names no wrapper, the
   line ends: `If it needs a theme or a provider around it, name that under
   code.wrapper in dsc.config.json`.
3. Where the reader itself could not read (no browser), the contract is written
   as before, and the command ends with code 1.

## Why not the others

- **Give the contract its reach in a later run.** The reach is the person's to
  change after the first write (0056); a tool that writes it later would write
  over a choice.
- **Let `generate` write over a contract that has no look.** A contract is never
  regenerated: a person may have written in it.

## What it does not do

A contract that was written with no look by an earlier version stays as it is.
Delete it and its copy in `contracts/.base/`, and generate again.
