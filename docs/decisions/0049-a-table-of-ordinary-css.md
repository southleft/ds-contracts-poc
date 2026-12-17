# 0049. A table of ordinary CSS, and what it made the reader say

Date: 2026-12-07. The last piece of the fifth review round, on the owner's coordinator's
word, as commits on the pull request for the older pieces. What is marked "the agent's
call" is listed in `docs/design.md` under "Calls the owner has not confirmed". The owner
has not read this record.

## What was wrong

Four readers listed 100 cases of ordinary CSS the code reader was likely to get wrong.
With 68 more from the work itself they were run in a real browser, a component a case:
153 rows. 74 failed. In 38 a fact was read that is not what the browser shows. In 36 a
property the look has no field for changed what shows and got no line.

## Decision

1. **The table is a test.** All 153 rows are in the CLI's tests, the ones that passed
   too: they hold what works. Each fix since added its rows; it had 169 when the round
   closed. A row is a stylesheet, the markup, and what the contract
   and the report must say. A change to how CSS is read starts with a row.
2. **A font that is not on the machine is said, once per family, first.** A browser lays
   words out in the next font of the list and says nothing. The reader now asks: words
   set in the family, with another font behind it, are measured against the words in that
   other font alone, for two different fonts behind. As wide both times: the family is
   not there. Each such family gets one line at the top of the report of `status`,
   `sync`, `check` and `generate`, before anything else that is not right. What was
   measured from letters in such a font reads can't compare, with that reason: the room
   white space takes, and a corner in percent of a box whose size comes from words in
   that font: it has such words in it and leaves a size open that no `aspect-ratio`
   closes. A box that holds only an image, or is sized by its paddings, reads as it did.
   A size that hugs still reads `hug`: that is a word, not a number. Each thing is asked
   for its own family, a pseudo-element too: an icon font that only `::before` names
   gets its line.
3. **What the look has no field for is watched.** One entry per property, with what it
   rests at. Where a part's element has another value, the report says
   `<part>: <property> is not carried (<value>)`. A property that is handed down
   (`white-space`, the font's finer settings) is named on the part where it starts, not
   on every part under it.
4. **`fill` and `hug` are held against the layout**: a tenth rule of 0046.
5. **Carried, each in a line or two:** a `pre` whose words have line breaks is not cut
   off after one line; a table cell that places its words by `vertical-align` reads
   can't compare for where they stand; the words of `content` before a slash are the
   words; a row written right to left reads as a reversed row does; a part held to the
   middle by two equal sides, a size and auto margins reads `center`.
6. **Named, each with a line of its own:** a list item's marker; an inline box that
   breaks into several pieces; `display: contents`; a token inside a shadow; a child
   placed against a box that holds it without a position of its own (a transform, a
   filter, `contain`), whose reason was not true before.
7. **Tried in Figma, then carried.** Figma's import of a drawing follows `<use>` on a
   symbol inside it and keeps the paint written on the `use`; it makes a text of
   `<text>` and keeps its paint; it follows `preserveAspectRatio="none"`. So the markup
   keeps a `use`'s and a `text`'s paint and that attribute. It drops an `<image>`:
   named in the design's limits.

## One rule for what leaves the watch (the last read of the fifth round)

Some lines leave the watch because a fact carries what they would name: an auto margin
where a side reads `center`, a shift where the sides have it in them, a text kept on one
line where `line-clamp` reads 1. **A line leaves the watch only where the call that
reads the carrying fact says, there, that it carries it.** Three places had judged that
by a test of their own and were wrong where the fact reads otherwise: a box with
`nowrap` and an ellipsis whose words are in a child with an element of its own (no part
reads that clamp); auto margins on the component's own element (it has no sides);
a part held to the middle by its margins and shifted besides, which now reads can't
compare for that side, with the reason, and whose shift is named. A shift counts as
carried where, along each way it moves, the part's sides read values and one of them is
stated: the agent's first form of that test took a part with no stated side (the
component's own element) as carrying it, and its own re-read caught that. A token in a shadow is
found value by value: one whole color or length of the shadow is the token's marker.

## The agent's calls

- **The line about a font does not change how a command ends.** It is the first thing
  said, like the line about Figma. A machine without the font is not a difference
  between the sides.
- **Whose font a room of white space is measured in** is taken from the row: the box and
  its items. The reader does not hand on which element the white space lay in.
- **An inherited property is named where it starts.** A `white-space: nowrap` on a
  button would otherwise get a line for every part in it.
- **`white-space` is named for `nowrap` and `pre`** where no ellipsis takes it (that is
  a cut-off text, which is carried). `pre-wrap`, `pre-line` and `break-spaces` keep line
  breaks and wrap, as a text in Figma does with the same words.
- **The fonts are waited for** before the look is read: a font the page loads is there
  when the words are measured.

## Not built, and named

In the design's list of known limits: the looks the reader never brings up (a state it
does not force, an attribute a component sets by itself, a width it does not render
at); a placeholder's words; what a browser draws for a form control; viewport units;
`<br>`; an `<image>` in a drawing; two decorations on one text; `ch` and `ex`, which
are measured from letters before the reader sees them; an animation, which is switched
off before the look is read; binding a shadow's color to a variable in Figma.
