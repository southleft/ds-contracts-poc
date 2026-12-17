# 0197. Two properties with one name in code

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`its code name is already used by another prop`. A kit names the switch of a text and the text alike:
`subtitle` is true/false, and `⮑ ✏️ subtitle` has its words. In code both are `subtitle`. The first was
taken and the other was left out, so a card written from the kit had a subtitle that could be shown and
not written. Seen on the kit's cards, menu items and table cells on 2026-12-13.

## What was decided

- Where a true/false property and one of another kind give the same name, the true/false one is called
  `show` and the name: `showSubtitle`, beside `subtitle`.
- Where the contract has the true/false prop under the plain name already, the text gets `Text` after
  it: `subtitleText`. A contract is not renamed by the tool.
- Two of one kind stay as they were: the second is named under "Not carried".
