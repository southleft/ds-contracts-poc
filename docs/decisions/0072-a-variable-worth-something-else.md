# 0072: A variable that is worth something else than its token

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"), on the owner's word of the same day ("Please move forward with whatever
your recommendations are"). Not read by the owner yet.

Replaced on 2026-12-13 by [0161](0161-a-tokens-new-value.md): the value is now compared and
written, and the line this record added is gone.

## What was seen

Five components of a system the tool had never read were drawn into a file that
already had a variable named `muted`, from another system, worth a slate gray.
Code's token `--muted` is a near white. The tool binds a layer to the variable that
stands for the token and makes a variable only where there is none, so the hover of
two buttons was drawn slate. Both sides read `{muted}`: "0 differ", and no line of
the report said anything.

A file of a real design system has variables before the tool comes to it. Where
one has drifted from code's token, this is what a first draw gives.

## Decision

1. Where a layer is bound to a variable that stands for a token code has, and the
   layer stands at another value than code's token is worth, the report says so
   under "Not carried", once a component, with each such token and both values:
   `the variable for {muted} is worth #6b7280 there and code's token #f5f5f5:
   2 values look different, and the tool changes no variable`.
2. Nothing else changes. The values still count as a match on the token's name,
   the tool still never changes a variable's value (design, "Tokens"), and the
   exit code is the same. This names the gap (rule 5); whether a drifted variable
   should count as a difference is a later call, and the owner's.
3. It is said only where code was rendered, as 0061 is, since it needs code's
   tokens.

## Why not the others

- **Count it as a difference.** Then `check` fails wherever a designer changes a
  variable, and sync has nothing it can write to settle it: code's tokens are not
  the tool's to edit and a variable's value is not either.
- **Write code's value to the variable.** The variable may be the side that is
  right, and other sets in the file are bound to it.
