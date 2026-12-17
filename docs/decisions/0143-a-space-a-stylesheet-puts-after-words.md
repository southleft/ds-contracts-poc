# 0143. A space a stylesheet puts after an element's words

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 3. It is on the branch `space-after-its-words`,
seen in Figma and held by tests. Taking it into `main` needs the owner's word
on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

The thirteenth system's Alert (2026-12-13) has its title in a `span`, and a
stylesheet puts a space after the title's words (`::after { content: " " }`), so
the words that follow stand a space away: "Title Children". The reader gave
that space as a part of its own, a text of one space. A text in Figma that is
as wide as its words drops a space at its end, and a text of nothing but a
space is 0 wide: the set had "TitleChildren", with "0 differ" and no word of it
in the report. It was seen only once the Alert's grid was read as a row (0142)
and the set was looked at beside the browser.

The reader already knows the room white space takes between two parts of a
line, and carries it as room, not as words: where the white space lies in the
element's own text, between two of its text nodes, or at the edge of an inline
child's words. It did not look at what a stylesheet puts there.

## Decision

**White space a stylesheet puts at the end of an inline element's words
(`::after`), or before them (`::before`), is white space at that edge of the
element: the room it takes in the line is carried as the room between the two
parts, as for white space in the text.** And what a stylesheet puts there that
is nothing but white space, in the line, is no part: it has no box and no
words.

## What it does not do

A stylesheet's content that has a box of its own (not in the line) stays a
part, whatever its words. Content with words and a space at its end stays a
part with those words; the space at its end is room, by the rule above.

## What it does to a contract that exists

A contract with a part for such a space finds no element for it. In the
fourteen folders walked that is one contract, the thirteenth system's Alert,
which is made again for 0142 in any case.

## What was seen

The thirteenth system's Alert as a second set, with the six other parked
fixes, removed through the plugin after: "0 differ, 750 match", the box of
its words with a gap of 3.53px (a space in that font), no part for the space,
and "Title Children" in the picture as in the browser's.

Checks: three rows of the case table (`M143`, `M143b`, `M143c`; the first two
failed first); `pnpm test` 760 of 760 on the branch; status in the thirteen
older folders the same bytes as with `main`'s build.
