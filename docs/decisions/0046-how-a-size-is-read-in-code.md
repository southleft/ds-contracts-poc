# 0046. How a size is read in code: nine rules and one table, and a tenth

Date: 2026-12-06. A piece on the owner's coordinator's word, in the fourth review round, as
commits on the pull request for the older pieces. The nine rules are the coordinator's,
word for word in substance. What is marked "the agent's call" is listed in
`docs/design.md` under "Calls the owner has not confirmed". The owner has not read this
record.

## What was wrong

`size()` in the code reader says what a part's `width`, `height` and their minimums and
maximums are. It was patched in the second round (0043), in the third (an image's size, a
size of 0, an item that grows or shrinks) and had six findings in the fourth. Each patch
left the next:

- An image's minimum and maximum lost their paddings and borders, because the patch that
  kept its width from counting them twice covered every size field.
- An item laid out larger than it states, with no `flex-grow`, was said to shrink.
- A part beside the one being read counted as growing when it stood at exactly the size
  it states, because its stated length was held without its paddings against a laid-out
  length with them.
- A block-level `button` read `fill`, though a button is only as wide as what is in it.
- A drawing's and an image's size was read from the rectangle on the screen, which a
  `transform` scales and turns.

## Decision

`size()` is written again from these rules, and one table of cases in a real browser
holds them. A change to how a size is read starts with a row of that table.

1. **A length is the whole box** (0008). Under `content-box` the paddings and borders are
   added, once, for every size field: width, height, minimum and maximum.
2. **An image or a drawing**: its width and height as the layout gives them, once. Its
   minimum and maximum as for any element.
3. **Only a minimum of 0 is none.** A width or a height of 0 is the whole box: its
   paddings and borders.
4. **Sizes come from the layout, before any transform.** The reader asks the computed
   size, and measures the room of a space with every transform in the page switched off.
5. **Along a flex box, the length an item states is its `flex-basis`** where that is not
   `auto`, and otherwise its width or height. A basis of `0%` is 0. A basis of `content`
   states no length. A basis the tool cannot say in pixels (another percent, a
   calculation) reads can't compare, by its name.
6. **A stated length reads as stated where the layout shows it after the element's own
   minimum and maximum.** Those are facts of their own, and they explain the difference.
7. **Where it does not**: `fill` where the item grows and fills alone, the rule of 0043
   where several fill, and otherwise can't compare with the true reason and both
   numbers: `it states 600px and is laid out at 300px: it shrinks in its box, which a
   layer in Figma does not`, or `it states 20px and is laid out at 64px: what is in it
   keeps it larger than that`.
8. **With no stated length: fill or hug by what the browser does for that element
   there.** An element that is only as wide as what is in it hugs, whatever its
   `display`: one whose width is `fit-content`, `max-content` or `min-content`, wherever
   it stands and unless it grows along a flex box; and a form control (`button`, `input`,
   `select`, `textarea`) in a plain block. Across a flex box and in a grid a form control
   is stretched like any other item, so it fills there.
9. **Whether a part grows is judged like for like**, whole box against whole box after
   its minimum and maximum, for the item and for the parts beside it, by one helper.

## A tenth rule, added 2026-12-07

From the table of CSS cases (0049), on the coordinator's word:

10. **`fill` and `hug` are held against the layout**, as the table does. A part reads
    `fill` across its box only where the browser laid it out as large as the room the box
    has inside its paddings and borders, the part's margins counted. A part reads `hug`
    for its width only where what is in it does not stick out of it. Where the layout
    says otherwise: can't compare, with both numbers
    (`it would fill its box, and is laid out at 232px in a room of 200px`) or with what
    happened (`what is in it is wider than it is: it shrinks in its box, which a layer in
    Figma does not`). An item whose auto margins across a flex box keep it from being
    stretched hugs.

The agent's calls in it: the check of `fill` is not made along a flex box (rules 7 and 9
judge that), in a grid, out of the flow, for the component's own element, where the part
states a minimum or a maximum on that side, or in a box that scrolls, whose scroll bar
takes room the styles do not say. The check of `hug` is made for the width only: a line
of text is often a pixel higher than its line height, and would read as sticking out.
And `hug` is held against what lies in the part's flow (the last read of the fifth
round, 7w1-2 and 7w2-1, found by two passes apart from each other). The reader makes the
number: how far what lies in the part's flow runs past its right edge, inside its border,
asked with every transform off, as the sizes are. What is out of the flow stands where it
likes, and so does what a `position: relative` or a margin below zero moves; none of it
is in the number, and what a child cuts off does not run past it. A badge on the corner
of a button is the row. First the reader gave the browser's own scroll width, which
counts all of those, and core guessed which parts to leave out: two places answered one
question. Core now only reads the number. Not in it: the words of a pseudo-element, which
the browser gives no place for.

## The agent's calls

- **Where rule 6 looks at the layout.** A stated length is held against the layout only
  along a flex box. That is the one place where the layouts the tool reads give an
  element another size than it states. In a block, across a flex box, in a grid track
  and out of the flow a stated length stands, after its minimum and maximum.
- **A form control out of the flow that both sides hold** is read as the browser lays it
  out there: the table has the row, and the rule follows what Chrome did.
- **A `flex-basis` in pixels no longer gets a `not carried` line**: it is read, as the
  length. A basis the tool cannot read still gets its line.
- **The table lives in the CLI's tests**, because it needs the browser. It mounts one
  component that has every case in a box of its own, 300px wide, and checks each `fill`
  and `hug` against what the browser laid out as well: a part reads `fill` only where it
  is as wide as its box.

## Not built, and named

- A size in a percent other than 100%, or a calculation: can't compare, as before.
- A table cell, whose `width` is a hint: tables are no layout the tool reads.
- The order of a row's items where the text runs right to left.
