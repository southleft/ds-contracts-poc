# 0252. A variable that stands for another

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`a-variable-that-stands-for-another`. Radix Themes names its brand color twice. In code, `--accent-9` is
`var(--indigo-9)`; in the kit, the variable "Accent/9" is an alias of "Indigo/9". A Badge given `color="indigo"`
reads `{indigo-9}` in code, and the kit's indigo Badge is bound to "Accent/9", which reads `{accent-9}`. A Button
with no color reads `{accent-9}` on both sides. The setup's table (`figma.variables`, 0058) maps a variable to a
token by its name, so one table pairs one of the two components right and the other wrong: 90 values of the Badge
differed, and sync asked a person to change code from `indigo` to `accent` for the same color.

## What was decided

1. **A variable that is another's alias says both looks.** Where Figma's value names the token of a variable whose
   first mode takes its value from another variable, the same value with that variable's token is a second word
   for the look (`also`, 0211). The contract's word stands where it is one of the two, as for code.
2. One step only: an alias of an alias says the first two.
3. Nothing new crosses the bridge: the plugin sends each mode's alias since 0161.

## What it does not do

Code's side is not told the same: a token whose value is another token (`--accent-9: var(--indigo-9)`) is still
one word in code. Where the contract says `accent` and code `indigo`, they differ, as before.
