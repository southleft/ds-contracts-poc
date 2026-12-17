# 0047. A part that is not displayed is carried: the layer is hidden in exactly those variants

Date: 2026-12-06. A piece of its own on the owner's coordinator's word, after the fourth
review round, as a pull request on top of the stack so that it can be dropped whole. The
coordinator's terms are marked. What is not marked is the agent's call, listed in
`docs/design.md` under "Calls the owner has not confirmed". The owner has not read this
record.

## What was wrong

A component hides a part with a class under an option or a state: `.root[data-tone="b"]
.more { display: none; }`. The element is still in the page, so it has a part. The fourth
review found that its fields read as if it were shown, while Figma drew the layer in
every variant and counted it in the frame's layout. Every fact still read as a match.

Since that round the case is named: the part's fields, what is in it, and the gap of the
box around it read can't compare. Nothing is said to match, and nothing is carried.

## Decision

**A part has a field `display`, with two words: `shown` and `none`** (the coordinator's
term: carry it, the layer hidden in exactly those variants).

- `shown` is its resting value, so a contract says it only where a rule has to say it over
  a `none`.
- **In code** a part reads `none` where its own element computes to `display: none`, and
  `shown` anywhere else. A text with no element of its own reads `shown`: its box's
  element is the box's.
- **In Figma** a part reads `none` where its layer is hidden, and a write of `none` hides
  the layer in the variants the rule holds for. Figma leaves a hidden layer out of its
  frame's auto layout, as a browser leaves the element out, so the box around it is laid
  out alike on both sides and its gap is compared again.
- **A layer that a true/false property shows** (`visible` in the contract) is hidden by
  that property wherever the property is off. That is no `display: none`: such a layer
  reads `shown`, and the plugin never writes its visibility. The property decides.
- **The other values of a part that is not displayed read as it would show them**, and so
  do the values of the parts in it. The part is hidden on both sides, and Figma's hidden
  layer keeps its values too. Most of them a browser computes for an element it does not
  display. How the element lays out what is in it, and how it stands in its box, hang on
  its `display`, which is `none` there: for those it is asked as it is displayed in the
  nearest mount that shows it. So a contract gets one rule for a hidden part, `display:
  none`, and no rule that says "nothing here" for forty fields.
- **The nearest mount that shows it** is the one in the same state, with the same prop
  switched where there is one, and with the most values alike. So a part that one option
  hides has the look it would have with every other option as it is: an icon that is
  larger in the large size reads that size where it is hidden in the large size. (First
  built as "the first mount that shows it", which gave every hidden combination the look
  of one. Found on 2026-12-07 while closing the case below.)
- **What an element that is not displayed cannot say, because only the layout says it,
  is read in that mount too.** A corner in percent of a part that is as large as what is
  in it is a share of a size the browser does not give where the part is hidden. Read as
  can't compare there, the contract said "nothing here" for four corners, Figma's hidden
  layer had `0px` for each, and the second sync took those into the contract: the first
  try's fault again, for one field (the coordinator had the case run on 2026-12-07). Now
  any field of a hidden part that reads can't compare there is read in the nearest mount
  that shows it. One function does that, and every comparison of parts asks it: the
  combinations, and what a true/false prop changes.
  (The first try kept those values at can't compare, as the fourth round named them. It
  was taken back: the contract then said "nothing here" for each, Figma's blank hidden
  layer had a value for each, and the next sync took those blank values into the
  contract.)
- **An image or a drawing that is not displayed** is laid out at no size, and it comes
  with the size it is laid out at. So it is read as the part's layout is: at the size it
  has in the nearest mount that shows it, with everything else that is read from its
  laid-out size (whether its picture has its shape, a corner in percent), handed over in
  one place. Not displayed means by itself or with what holds
  it: an icon inside a hidden part has a `display` of its own and no size all the same.
  One helper answers "is this displayed" for a part and for everything in it. Where no
  mount shows it, its width and height read can't compare, with that reason. (First
  built as can't compare wherever its own `display` was `none`; one inside a hidden part
  then read `0px` as a fact. Changed in the closing read of the fifth round, 6z1-2.)
- **What is watched on a part and not carried** (a margin, a transform) is watched only
  in the mounts where the part shows. One place says where that is.
- **The report's words** are the look's ordinary ones: `display of more (tone=b): the
  contract has "none", code has "shown", Figma has "none"`, and for code a `By hand` line
  like any other change of styles.
- **A new component's stylesheet** writes `display: none;` in the rule that says `none`,
  and the proof by render reads it back like any value. The part's other declarations
  read back where it is hidden too, so they are kept.

## Not built, and named

- **A variant's own frame cannot be hidden in Figma.** A root that is not displayed in a
  combination stays shown there, and the report says Figma cannot follow.
- **The room of white space inside a part that is not displayed** is not measured: a
  browser lays out no line there. Its gap reads without that room in those combinations.
- **A part that is displayed in no mount** is read as its element is, with no display to
  ask it by.
- **`shown` said over a `none`** (a part hidden at rest that a rule shows) in a new
  stylesheet: the writer does not know which `display` the element had, so that line is
  left `By hand`.
- **`visibility: hidden`**, which keeps the element's room: named under `not carried`,
  as before.
- **A part hidden by a class and also shown by a true/false property**: the property
  decides in Figma, and a `none` for it differs there until a person chooses one way.
