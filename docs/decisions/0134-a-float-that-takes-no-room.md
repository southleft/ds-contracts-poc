# 0134. A float that takes no room in its line is placed by its side

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it. It is listed in `docs/design.md` under "Calls the owner has not confirmed". This
record was written before any code for it.

## What was wrong

A box with a child that floats is no row and no column to the tool: words run round
a float, and Figma has nothing like it. Its direction reads can't compare, the
variant's frame gets no auto layout, and everything in it stands at the top left.

The tenth system (2026-12-13, a system styled by one stylesheet of class names)
draws its check box, its radio button and its switch this way:

```css
.form-check { display: block; padding-left: 1.5em; }
.form-check-input { float: left; margin-left: -1.5em; width: 1em; height: 1em; margin-top: 0.25em; }
```

The box floats left and its margin under zero pulls it back by more than its own
width, into the padding its parent keeps free for it. No word of the label runs
round it: to the line it is not there. The set had the box drawn on the label in
144 variants, and every report after it listed 1,080 differences under "Differs
(dsc sync --apply settles these)" that no write settles.

Counted at its smallest in the case table before any code: a root with a padding of
24px, a box 16px wide that floats left with a margin of -24px, a label. Today:
`flex-direction of root, justify-content of root, align-items of root (code: its
layout is not a row or a column)`.

## Decision

A float whose margins along the line take back its whole width or more (its width
plus its left and right margins is zero or less) takes no room in its line. The
reader's page says it as what it then is: out of the layout, held to the side it
floats to at the distance of its parent's padding on that side, and to the top at
the distance the browser laid it out at. Its margins stay its own, and are part of
where it stands as for any part out of the layout (0101). The box it is in is said
to have a position of its own, so that the part is placed against it.

So the check box is a row with its label in it and a padding of 24px, and the box
is a layer out of the layout at the left edge, 4px down, as the browser shows it.

Nothing in core changes, and nothing in the plugin: it is a part out of the layout
with a side stated, which both sides read and write already.

## What it does not do

- A float that takes room (any other float) is as before: can't compare for its
  box's direction.
- A float that has a position of its own (`relative`, `absolute`) is not read this
  way.
- Two floats on the same side of one box are both given the padding of that side;
  where the second stands beside the first it is drawn on it. Not seen yet.
- A set drawn before has frames with no auto layout, and nothing gives one to a
  frame (0081): remove the set through the plugin, delete the contract and its copy
  in `contracts/.base/`, and generate and draw again.
- It says nothing in the report where a box is still no row and no column after it.
- The box such a float is in is said to have a position of its own, and the float
  one too. Among the parts of their own boxes both are then drawn over parts with
  no position, where code draws the box in its place in the markup and a float
  under the words of its line. Seen on no set yet; taken for the smaller fault.

## Tests

`packages/cli/test/cases.test.ts`: three rows (M134 a float to the left, M134b one
to the right in a box that sets its words to the right, M134c one that takes room,
which reads as before). Four lines in the reader's page; four lines taken out
first, of things that were defined twice (`capital`, the sides' names, and the list
of the four sides in the plugin and in code's look), so source stays at 10,999.
