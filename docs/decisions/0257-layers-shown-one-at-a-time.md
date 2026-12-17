# 0257. Layers a kit shows one at a time for one part

- **Date:** 2026-12-15
- **Decided by:** the agent, under the goal of 2026-12-12, during the evaluation of starting from both
- **Status:** decided

## What is wrong

`layers-shown-one-at-a-time`. Radix's Checkbox has one element for its mark, drawn as a check or as a dash. The kit
has two layers in the box, "Abstract / check" and "Typography / dash", and hides the one not wanted. Paired with
the check, the 72 indeterminate variants read the mark as not displayed, and settling code's way would have shown
the check over the dash.

## What was decided

1. **`bindings.figma.layer` can name several layers with ` | ` between them** (`"Abstract / check | Typography /
   dash"`). In each variant the part is the first of them that is shown, else the first that is there.
2. A write goes to that layer, by its own name. The others are left as they are.
3. The tool makes no layer for such a part.

## What it does not do

A person writes the names. Which drawing each layer is is not compared: code's drawing is its own (0139).
