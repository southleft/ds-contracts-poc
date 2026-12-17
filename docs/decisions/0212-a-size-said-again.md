# 0212. A size that has to be said again

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

Two faults in the stylesheet of a new component, both found on a kit's scroll bar and scroll area.

- `change height of scrollbar-thumb from 64px to fill (orientation=horizontal)`. The thumb stands out of
  the layout, held to the top and the bottom. Its resting rule says 64 pixels, and the rule for
  horizontal said nothing of the height, since two stated sides make it. The 64 pixels stayed.
- `change height of slot-container from fill to hug (scrollbars=horizontal)`. The box around it is a row
  and turns into a column. `flex: 1` gives a width in the row and a height in the column. The contract
  says nothing new of the height there, so the stylesheet did not either.

## What was decided

- A rule that gives a part out of the layout a size that its sides or its content make says
  `width: auto` or `height: auto`.
- A rule that gives a component in this one its own size or color back says what that is at the options
  the component is given there. Before, only a component with one such value had it said (0203).
- Where a rule turns a box from a row to a column or back, each part in it that hugs or fills has its
  size said again in that rule, as the new direction has it. So a size is no longer left by hand where it
  takes more than one prop to tell the directions apart (0204). It is proved by a render in the
  combinations it is for, as every declaration is.
