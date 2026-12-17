# 0135. A picture a background shows once is a part of its own

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it. It is listed in `docs/design.md` under "Calls the owner has not confirmed".

**It is decided and not in `main`.** The reading was built at its smallest in a
working tree to count its lines: 24 lines of source, with 1 left under the cap of
11,000. No honest 23 lines were found to take out (see "The lines" below), and the
cap is the owner's. The code is on the branch `picture-as-a-part`, with its tests.
This record was written before any of that code was committed.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

A picture in a background that is not repeated and stands at a size or a place of
its own has read can't compare since pictures were first carried: Figma fills a
frame with a picture that covers it, fits in its middle, or is tiled from the top
left, and has no other word. The set then has no picture there, with "0 differ".
Since 2026-12-13 the report says so in its first lines (0131, added to).

It is how a stylesheet draws a small mark on a control. Seen on real systems:

```css
.btn-close { background: transparent url("data:image/svg+xml,...") center / 1em auto no-repeat; }
.form-switch .form-check-input { background-image: url("data:image/svg+xml,..."); background-position: left center; background-size: contain; background-repeat: no-repeat; }
.bpk-input--valid { background: url("data:image/svg+xml,...") no-repeat right 8px center / 16px 16px; }
```

The mark that closes the tenth system's Alert, the knob of its switch (48 of the
check box's 144 variants), and the tick in the ninth system's valid Input. Three of
the six sets that do not look like their component wait on it.

## Decision

**Such a picture is a part of its own, under everything in its element.** The
reader's page says it, and nothing in core or the plugin knows a new thing:

- The page works out the rectangle the browser draws the picture in, from the
  picture's own size, the element's inner size (inside its border), and the stated
  `background-size` and `background-position` (pixels, percent, `auto`, `cover`,
  `contain`, and a `calc()` of a percent and pixels, which is what `right 8px`
  computes to).
- It gives the element a child at that rectangle: out of the layout, held to the
  top and the left, as large as the picture is drawn, with a `z-index` under zero
  so it is drawn under the element's words and parts. The element itself is left
  with no background picture, and is said to hold the child by a position, as
  0134 does for a float's box.
- A picture that is a PNG, a JPEG or a GIF fills that child and covers it: the
  word Figma has. A picture that is an SVG is given as a drawing with its markup,
  as an `svg` element in the component is: Figma takes no SVG as a fill, and
  before this such a picture was can't compare wherever it stood.
- The part's selector step is `::picture`. It is no CSS: it says what the part
  is, the way `::before` says what that part is. A contract's selector takes it
  as one step. The part is named `picture`.

It is done only where all of this holds, and the picture stays can't compare with
its reason, and its line at the top of the report, where one does not:

- one background, and it is a picture of the bundle;
- `background-repeat: no-repeat`;
- `background-origin` is the padding box, which is what a stylesheet gets when it
  says nothing;
- the picture is drawn wholly inside the element's inner box. A sheet of pictures
  moved to show one of them (`background-position: -16px -32px`) is clipped by its
  element, and a part of its own would not be;
- it is not already a picture Figma has a word for (covering or fitting, in the
  middle): those stay a fill of the element, so no contract that carries one
  changes.

## What was seen with it

Drawn with the branch's build on 2026-12-13, through the plugin, in the beta
file, from contracts made again:

- The tenth system's check box: code 0, "0 differ", 144 variants. Beside the
  browser each of the 48 switch variants has its knob, at the near end of the
  track, pale where it is disabled. The knob is blue in a browser where the
  switch has the focus, and the set's is the resting gray: one part has one
  drawing, and the report says so in its first lines (0115).
- The tenth system's Alert: code 0, "0 differ". The mark is in a button that a
  true/false property shows, so no picture of the set has it. Read through the
  connector: a layer `picture`, 16 by 16, in the middle of its 48 by 56 button,
  with the cross in it.
- The ninth system's Input: status names the part (`an element has no part:
  ::picture`), so the reading takes its tick. The set was not drawn again.

After that the two sets were removed and drawn again with `main`'s build, so the
beta folders stay as `main` reads them.

## What it does to a contract that exists

A contract made before has no part for the picture: status says `an element has no
part: ::picture` under "Can't compare", and the element's `position` comes as a
difference. The contract is made again from code (the set removed through the
plugin first), as for 0134.

## What it does not do

- A pseudo-element with such a picture (`::before { background: url() no-repeat
  center / 16px }`) gets no part: a pseudo-element has no children here. It stays
  can't compare.
- Two or more backgrounds on one element stay can't compare.
- The picture's part is drawn under the element's words and parts, and over the
  element's own color and gradient, as in a browser. But the element is said to
  have a position, which among its own box's parts puts it over those with none
  (the smaller fault, as in 0134).
- An SVG picture with a shape painted in `currentColor` is black in a browser (a
  picture inherits nothing) and would take the text color as a drawing. Not seen.
- An SVG with no size of its own and `background-size: auto` is drawn by a browser
  as if it were told to fit. Here it gets the size the browser reports for the
  picture alone. Not seen.
- A new stylesheet (design first) writes no background for a part named
  `::picture`: a contract made from Figma never has one.
- A designer's change to the picture's size or place in Figma is a `By hand` line
  for code.

## The lines

24 lines of source: 5 to load each such picture before the page is read (its own
size, and an SVG's text), 18 in the page's walk over elements, 1 for the styles of
a blank box that the part starts from. Core changes by one word in a pattern
(`::picture` as a step) and no line.

Looked for, by measure, to take out first: locals and parameters nothing uses (the
compiler finds none), exports no source file uses (none), definitions with the
same body (four were found and taken out for 0134; no more), and whole lines that
stand twice (30, each a statement in its own place, where a shared name would
cost the line it saves). Joining the reading's own lines, or leaving out its
comments, would be gaming the cap and was not done.

## Tests

`packages/cli/test/cases.test.ts`: M62 (the picture at its own size, held to the
near side, which read can't compare before), M135 (a size in pixels, held to the
far side less a distance, in a box with a border), M135b (fitted into an input,
held to the near side), M135c (as wide as a letter, in the middle, under the
element's words), M135d (a sheet of pictures moved to show one: can't compare as
before, with its line at the top of the report).
