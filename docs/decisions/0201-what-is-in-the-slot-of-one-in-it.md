# 0201. What is in the slot of a component in another

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`Property 'icon' is missing`. A component in another is given its options and its words (0167). What is
given to a slot of it was no part of that: a list item with an icon button in it was written with no
icon for the button, which does not pass the type check, so no list item was written at all. The other
way, a component that code gives an icon had no part, and was drawn as plain layers. Seen on the kit's
Data List on 2026-12-13.

## What was decided

- A part that is a component says what each slot of it is given, beside its options:
  `"prop:icon": "false"` for nothing, `"true"` for the component the slot is shown with, and the id of a
  contract for any other.
- In Figma that is the instance's true/false property and its instance swap. In code it is the element,
  or the component, the prop is given.
- A component no contract in the folder is for can't be compared, and the line names it.
- In a new component it is written as the element: `icon={<CaretRight />}`.
