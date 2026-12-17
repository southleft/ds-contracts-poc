# 0243. A color token in a shadow

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0007](0007-shadows.md), which says "never a token"

## What is wrong

`a-shadow-that-stays-light`. A list item marks itself with `box-shadow: inset 3px 0 0 var(--color-brand)`. The
contract had `inset 3px 0px 0px 0px #2563eb`, the set in Figma had that plain color, and a new
component had it too. Where the brand color changes, or the page is dark, the mark kept the old one. Figma can bind the
color of a shadow to a variable.

## What was decided

1. **A shadow's color can be a token:** `inset 3px 0px 0px 0px {color-brand}`, where the color is the
   token's whole value. Its lengths are plain values.
2. **Code** says the token where the color of the shadow is that token and nothing else. A color mixed from
   one (`color-mix`, a transparency of its own) stays the plain color, as in any other field.
3. **In Figma** the color of the effect is bound to the token's variable, and read back as it. A variable is made where
   there is none, as for any other color.
4. **A contract that exists keeps its plain color** where that is what the token is worth: both words are true
   of code ([0211](0211-where-two-words-are-as-true.md)). Put the token into the contract by hand, or make
   the contract again, and sync binds it.
5. A new component's stylesheet, and a change sync writes to one (0241), say `var(--color-brand)`.

## What it does not do

- A token for a shadow's length, or for a whole shadow (`--shadow-md`), is still the plain value, and the
  report names the first. Figma has no variable for a whole shadow.
- The color of a gradient's stop is still the plain value.
