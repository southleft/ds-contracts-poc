# 0198. Selected is a prop

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`not one of hover, active, focus-visible, disabled`. A kit draws a tab that is selected, or a card that
is checked, as an option of its state property, beside hover and disabled. In code those are no states
of the pointer: they are a prop. The tool knew the four states and left every other option out, with
its variants. So a tab written from the kit could not be selected, and the Tabs, the Segmented Control
and the Radio Cards had no item that was. Seen on 2026-12-13.

## What was decided

- An option of the state property that is no state and not the resting one is a true/false prop, drawn
  as a variant: `selected`. Its name is the option's words.
- An option made of a state's words and another such option's is both: `disable checked` is disabled,
  with `checked` on.
- The contract says where it is in Figma as a variant says it: `"property": "state=selected ✓"`. No
  property can have that name, since Figma takes no `=` in one.
- A property with that name and neither the resting option nor a state among its options ("open" and
  "closed", or the eight numbered frames of the kit's spinner) holds no states. It is an option prop as
  any other (0200 has its name in the contract). Until now it was left out.
- The combinations the set does not draw (selected and hovered) are said under "Can't compare", as for
  every set that does not draw them all.
- An instance is read the same way: a selected tab in a set is given `selected`.
- Nothing is changed about such a property by the tool: an option of it that only code has is a line to
  do by hand. A new set made from such a contract gets a property of its own for it.
- A state's own label is known from the setup file, the contract and the last agreed copy, so a state a
  designer renames stays that state.
