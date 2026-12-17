# 0223. A button in the line

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`inline-on-a-button`. `display: inline` on a `button` is what a browser treats as
`inline-block`: the button keeps its least height, and its padding takes room. The reader took
the word as stated, and a box in the line has no least height. A link drawn as a large button
(Skyscanner's, 8 of 288 variants) was 25px high in the set and 48px in the browser, with
"0 differ".

## What was decided

The reader's page gives `inline-block` for a `button` that computes to `inline`. A field, a
drawing and an image are read by their own rules already.
