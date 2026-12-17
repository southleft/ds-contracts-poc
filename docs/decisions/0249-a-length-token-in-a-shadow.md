# 0249. A length token in a shadow

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0243](0243-a-color-token-in-a-shadow.md), which carried a shadow's color alone

## What is wrong

`a-ring-as-wide-as-a-token`. A focus ring is often a shadow: `box-shadow: 0 0 0 var(--focus-ring-size)
var(--focus-ring-color)`. Since 0243 the color is a token in the contract and a variable in Figma, and the
width is not: the contract has `2px`, the set's spread is 2 with no variable, and the report says "a token in
a shadow is not carried". Where the system makes its rings wider, Figma keeps the old ring. Figma can bind a
shadow's offsets, its blur and its spread to variables, each by itself.

## What was decided

1. **Each length of a shadow can be a token:** `0px 0px 0px {focus-ring-size} {focus-ring-color}`, where
   that length is the token's whole value.
2. **Code** says the token where the token's marker stands in that place and the token is worth what the
   styles have there, as for the color (0243).
3. **In Figma** the offset, blur or spread of the effect is bound to the token's variable, and read back
   as it. A variable is made where there is none, as for any other length.
4. **A contract that exists keeps its plain lengths** where that is what the token is worth: both are true
   of code ([0211](0211-where-two-words-are-as-true.md)). Make the contract again, or write the token in
   by hand, and sync binds it.
5. A new component's stylesheet, and a change sync writes to one, say `var(--focus-ring-size)`.

## What it does not do

- The spread of an inner shadow in a box with a border stays its plain value: Figma starts an inner shadow at
  the frame's edge and CSS inside the border, so the plugin adds the border to it as it draws ([0165](0165-an-inner-shadow-starts-inside-the-border.md)),
  and a variable would be worth the one without it. The report names it, as before.
- A token for a whole shadow (`--shadow-md`) is still the plain shadow. Figma has no variable for a whole shadow.
