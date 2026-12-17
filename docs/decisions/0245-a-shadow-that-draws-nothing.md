# 0245. A shadow that draws nothing is left out

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Follows:** [0211](0211-two-words-for-one-look.md), [0243](0243-a-color-token-in-a-shadow.md)

## What is wrong

`a-shadow-of-four-nothings`. Tailwind builds every shadow from five slots, and the empty ones are said as `0 0 #0000`. A
contract made from such a component has `0px 0px 0px 0px transparent` four times over beside the one shadow that shows, and Figma gets a layer
effect for each. A component with none has five that show nothing, where a person would say `none`.

## What was decided

1. A shadow that has no token and no opacity, or no offset, blur or spread at all, draws nothing. It is left out of what either side says.
2. **No contract that exists moves.** The full list is a second true word for the same look (0211): where the contract has it, it stands.
3. A second word also stands where the last agreed copy has it. Without that, a shadow a designer changes in an older contract
   was a conflict: the contract had moved, and code's shorter word read as a change of its own. Seen on shadcn/ui's Badge, in the check that
   writes a change, builds and reads again. The rule is now one for every look that can be said in two words.

## What it does not do

- A shadow with a token is always kept, also where the token is transparent today: in another mode it may not be.
