# 0139. A part that is another drawing in some combination has a drawing for each

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and not in `main`.** The source is at its cap of 11,000 lines.
This is built on the branch `a-drawing-for-each`, to count it and to see it in
Figma. Taking it into `main` needs the owner's word on the cap. This record was
written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

A check box draws nothing, a check, or a bar. An alert draws another mark for
each severity. A part of a contract has one drawing (`svg`), so the set had
that one in every variant: the empty box where the box is checked, the "i" on
an error. 0115 said so in the first lines of the report and carried nothing.
After twelve systems this is four of the ten sets that do not look like their
component (the seventh system's Checkbox, the eleventh's Alert, the twelfth's
Alert and its Checkbox): the largest single cause.

## Decision

**A drawing has one more field of its look, `drawing`: which drawing it is in
a combination.**

- Its resting value is `auto`: the part's own `svg`. Any other value is the
  markup of the drawing shown there, written as `svg` is. As every field, it
  is said in the contract only where it is not at rest, in rules by the props
  and states that change it.
- **Code** says `auto` where the shapes it draws are the part's, else the
  markup of what it draws there.
- **Figma**: a drawing the tool makes keeps the markup it was made from, as a
  note on its layer (`dsc-drawn`, the eleventh note). Read back, the layer
  says `auto` where that is the part's `svg` or where it has no such note (a
  set drawn before this, or a drawing a designer made), else the markup.
- **A write** of the field makes the layer's drawing again: the plugin takes
  the old one out, makes the new one in its place, and every field of the
  part is written to it in that combination.
- A report names the field and does not print markup: it says "another
  drawing".
- The line of 0115 at the top of a report, and its line under "Not carried",
  are gone: what they said is now a value that differs and is written.

## What it does not do

- A drawing a designer made (0082) is read as one drawing, as before: the set
  of a kit whose variants hold other drawings gives a contract with one.
- A true/false prop that changes a drawing is drawn as a variant in a new contract,
  as one that changes a color is: another drawing counts as a change of the look
  (`differs` in `code-look.ts`). On a contract that exists, where the prop is a
  true/false property, the line under "Not carried" says it changes the drawing
  and to make it a variant.
- A new component written from a contract (0039) still gets one drawing in its
  markup, the part's `svg`. Where the contract has others, code differs there
  and the lines say so.
- The size of a drawing stays a fact of its own (`width`, `height`).

## What it does to a contract that exists

Each part that code draws another way in some combination shows as changed in
code (or as a conflict, settled with `--prefer code`), and `sync --apply` makes
those drawings again in the set.

Every other contract with a drawing shows, once, "values only in code and
Figma; sync adds them to the contract" for the part: the field is new, and the
last agreed copy has no word on it (0019). A sync settles it and writes nothing
to Figma. Until then `status` and `check` end with code 1 in such a folder.

## What was seen (2026-12-13, on the branch)

- **Lines.** Source is 11,005 with it: 5 over the cap.
- **Tests.** 760 of 760. Four tests changed: three pinned a count or the line
  of 0115, and one found a fault of the first build, a drawing that a true/false
  prop changes and that no line named.
- **The twelfth system's Checkbox and Alert**, the two sets that were wrong:
  with the branch build a sync with `--prefer code` made the drawings again in
  the sets that existed (12 and 9 variants), "0 differ", and both look like the
  browser's: an empty box, a check and a bar; a mark for each severity. A first
  build put a drawing made again last among its layers, and the Checkbox then
  differed in the order of its parts in 12 combinations: it now takes the place
  the old one had.
- **The eleventh system's Alert**, as a second set from a contract made afresh
  (the set that exists was left alone): 60 variants, a mark for each status as
  in the browser. The second set was removed through the plugin after.
- **The seventh system's Checkbox**, the same way: a second set of 360 variants
  from a contract made afresh, "0 differ", with an empty box, a check and a bar
  where the browser has them. Removed through the plugin after. With these, all
  four sets that were wrong by 0115 are seen right with this build.
- **Status in thirteen folders.** Seven are the same bytes as with `main`'s build
  (clean, the first system, three rehearsals and two more with no drawing that
  changes). In the six others every changed line is of this field: a conflict
  where code draws another drawing (the second system has eight such parts in
  six components, the tenth one, the seventh one, the eleventh one), and the
  "sync adds them" lines above.
- The folders are back on `main`'s build after: the two sets of the twelfth
  system were removed through the plugin and drawn again from contracts made
  with the packed CLI.
