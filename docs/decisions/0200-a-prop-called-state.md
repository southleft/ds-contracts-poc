# 0200. A prop called state

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`takes no part in the look, because rules use "state" for the state`. In a contract's rules the word
`state` is hover, pressed, focused or disabled. A prop of that name was left out of the look and said
so. A kit's spinner has its eight frames under `state`, and many code bases have `state="open"`. The
spinner written from the kit took only its first frame into account: 3 of its 24 variants were
compared, and the loading button showed another frame than the kit's. Seen in a picture on 2026-12-13.

## What was decided

- A contract's name for a prop is its own, beside the name in code and the label in Figma. A new prop
  that would be called `state` is called `stateProp` in the contract. In code it is `state`, in Figma it
  has the label it has, or `State prop` where the tool makes it.
- A contract that has a prop named `state` keeps it, with the line that says it takes no part. Renamed
  in the contract by a person (its bindings kept), it does.
