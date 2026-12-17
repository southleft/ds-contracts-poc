# 0175. Fixed words that a combination does not show are hidden there

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided
- **Widens:** [0124](0124-a-part-a-variant-shows-and-a-text-with-no-words.md), which says this of a text prop's words,
  and [0064](0064-children-that-react-gives.md)

## What is wrong

`words-that-stay`. A number input shows `0` while its type is `number` and nothing while it is
`text`. The contract had the `0` as fixed words of the field, and a text in Figma has one set of
words for all variants, so 32 of 96 variants showed a `0` that the browser does not. Nothing
said so but the pictures.

`children-of-a-text-area`. A component that hands what it does not know to a `<textarea>` got
a `children` property. React puts such content into the area as its value, so the sample text
showed, and the tool took the prop for content.

## What was decided

1. Words that are no prop's are not displayed in a combination where their element has no words,
   as a prop's are (0124). Words that only change from one combination to another stay one line
   under "Not carried", as before.
2. `children` that a component has from React's own types is kept where a render shows its text
   in anything but a text area.
