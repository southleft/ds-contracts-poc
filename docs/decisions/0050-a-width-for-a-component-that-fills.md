# 0050. A component that fills is shown at a declared width, on both sides

Date: 2026-12-07. A piece of its own on the owner's coordinator's word, after the owner
ran the loop himself and found the Alert short in Figma. A pull request on top of the
stack so that it can be dropped whole. The coordinator's terms are marked. What is not
marked is the agent's call, listed in `docs/design.md` under "Calls the owner has not
confirmed". The owner has not read this record.

## What was wrong

An Alert is a block: it is as wide as what holds it. The reader mounts it in a page 1,280
px wide, so code's Alert was read at 1,264 px. A variant in Figma has nothing to fill, so
[0008](0008-size.md) left it hugging: about 135 px. The two sides were never held at the
same width. The parts' hug and fill, a title that is cut off and the Button's full-width
form were compared between a box of 1,264 px and a frame of 135 px, and every size the
variant had in Figma agreed with `fill`, so a width a designer gave it was never reported.

## Decision

**A box has a field `shown-width`: the width a component that fills is shown at, where
nothing holds it** (the coordinator's term: a declared width, used on both sides, never
guessed). It is pixels or a token. Its resting value is `none`.

- **The contract holds it** (the coordinator's term), in the root's styles or in a rule,
  like any value of the look: `"width": "fill", "shown-width": "320px"`. A component
  that fills under one option only (a Button's full-width form) has it in that rule.
- **The setup file gives the first value** (the coordinator's term): `code.width`. It
  is tried for a component whose contract has no parts yet, which is what `generate`
  writes (rule 7). A contract that has its parts is never given it again: its own value
  counts, and a contract that has none says so by having none.
- **The fixture declares 320px** (the coordinator's term).

Two reviews read the code. After the first, the place that decides the width was written
again from six rules. The second found twelve more faults, most of them in one idea: that
code is a side of this fact, with a width the reader measures. So the shape changed (the
coordinator's terms, on the agent's diagnosis): **the fact has two sides, the contract
and Figma. Code has no word on it. It is mounted at the contract's width and checked
there, outside the merge.** One table in `packages/core/test/evaluate-look.test.ts`
holds the rules, a row for each case and each move between them, and the roots that
cannot be as wide as their box are rows of the browser table (`W01` to `W09` in
`packages/cli/test/cases.test.ts`).

1. **Where it says something.** Only on the root, and only in a combination where the
   root's `width` is `fill`. On any other box a contract is refused, by name. So is a
   contract that has it on a root in a combination where the contract says the root does
   not fill: `"320px" is said where the root does not fill (size=sm), and a root is shown
   at a width only where it fills: take it out there, or let the root fill`. Nothing
   reads it as none, and nothing a person wrote is taken out for them. The tool takes it
   out itself in one case only: in the step where its own merge moves the root off
   `fill` (code stops filling), the same step takes the width out of the contract, and
   Figma is written back to hugging with the root's new width.
2. **Figma's word for it** is the width of the variant's own frame. A token bound there
   always is. A plain number is, wherever the contract declares a width now, or one was
   last agreed there. Else a number says nothing, like hugging, as in 0008. A size word
   says nothing of a width: a frame that hugs, or that fills its set, is not drawn at
   its width yet, which is never a change: sync draws it. Where
   Figma cannot say the frame's width, it cannot say this either, with the same reason.
   So: never declared, a designer makes it 300: agrees. Declared and drawn, a designer
   makes it 400: carried. Declared now where the frame hugs: drawn at the width. Declared
   now where the frame has that number already: agreement. Declared now where a designer
   had made it another number with nothing agreed: a conflict, settled with `--prefer`.
   A number that was agreed as the root's own width, before the root filled again, is no
   width a designer gave it: Figma is behind there, and is drawn at the declared width.
3. **Code is no side.** Every mount's box is set to the width the contract's rules give
   the root in that mount's combination, in pixels or as the token's custom property,
   once the states are forced. The reader asks nothing of the component and measures
   nothing: it hands the width back as it was told. Core then holds the root's laid-out
   width (what the browser computed for it, its paddings and borders counted, a zoom
   counted) against the declared width, a token's length included. That is one
   comparison in one place, and the two agree within the step a browser lays lengths out
   in, 1/64 px, which is one named constant.
4. **A root that is not as wide as declared is a fault with a name.** It is a `By hand`
   line, so a run ends with code 1, without `--apply` and with it: `root is declared
   320px wide (shown-width), and the component is 200px wide in a box that wide (every
   combination)`; for a token that is no length, `and the token gives no length`.
   Nothing the tool writes makes it go away: a person changes the component or the
   declared width. Nothing reads as agreement while the look differs.
5. **A look counts only where code was rendered at the widths the contract ends with.**
   One function says whether the mounts were rendered at the widths the contract an
   evaluation leaves gives them. The CLI and the tests' stand-in for a run both call it.
   Where it says no (a designer's width arrives from Figma, the setup file's width is
   tried), code is rendered again at those widths and decided again, in a run that
   writes nothing too, so a dry run says what the apply run will write. A component
   that reads differently at each width it is mounted at never settles: after three
   turns nothing is written for it, and the run says why.
6. **Taking it out.** A contract that goes from a width to none has its variant written
   back to hugging, once: the width that was agreed is Figma's word, so Figma is behind.
   A width a designer gave where none was ever declared stays the designer's. A person
   who stops the root filling in the contract takes the width out with the same edit
   (rule 1). What stood in Figma for the declared width, a number or the token that was
   agreed, stood for the last agreed `fill`: Figma is behind and is written, with no
   conflict. A token a designer bound that was never agreed is a change of Figma's.
7. **`generate` never writes a width the check would fail.** Where code's root fills,
   the setup file's width is tried: the component is rendered again at it. It is written
   where the component is that wide in every combination that fills. Else no width is
   declared, and a line under `not carried` says why: `root: the setup file gives a
   width of 320px (code.width), and the component is 200px wide in a box that wide, so
   no width is declared for it`. The setup file's width is put into the contract's form
   where the file is read (`320.0px` is `320px`), so no width is held against another as
   text in two spellings: every reading of a contract gives its values in that one form.
8. **Twice.** In every row a second sync has nothing to write.

**Where no width is declared and none was last agreed, nothing changes but one line**
(the coordinator's term). A plain size the variant has in Figma, hug or a number, agrees
with `fill`; a variable bound there is still a statement (rule 2). Where a width was
agreed and has been taken out, the frame's number is Figma's word and is written back to
hugging (rule 6). Where code's root fills too, the report says, under `not carried`:
`root: it is as wide as what holds it, and no width is declared for it (shown-width), so
code shows it as wide as the page, and Figma as wide as what is in it or as a designer
made it`.

0008's paragraph "The component's own frame cannot fill in Figma" holds only where no
width is declared.

## What is not carried

- **`generate --from figma`** reads a root with a fixed width as a fixed width, not as a
  root that fills and is shown at that width (the coordinator's term: it stays a limit,
  with no lines). Figma has no word for "fills".
- **A root that is not as wide as the box that holds it** cannot be shown at a declared
  width: one that fills up to a largest width, one with margins of its own, one that
  states `100%` and has paddings (it is wider than its box, on a page too), one out of
  the flow at `100%`, a table, an image at `100%`. `generate` declares no width for it
  and says why (rule 7). A width a person declares for it is the named fault (rule 4),
  on every run, until the component or the width changes. The tool has no other word
  for such a root.
- **A new component's stylesheet says nothing for it.** The width is where the
  component is shown, not a style of it ([0041](0041-a-parts-hug-and-fill.md)).
- **A look that changes with the width is reported as a change in code.** When a
  designer's width arrives and the component looks different at it (a title that breaks
  into two lines), the same run says so as `Changed in code; sync writes ... to the
  contract and Figma`, though nobody changed code. The words are the merge's: code's
  value moved and the contract's did not.
- **Figma has a least width for a variant's own frame.** Asked through the plugin for
  24 on the loop's Alert, Figma gave 45, and with a variable of 24 bound to the width it
  kept the variable and drew the frame 45 wide (both seen on 2026-12-07). 45 is that
  Alert's paddings and borders, which is how wide it is in code in a box of 24; that is
  one case, and the rule behind it is not known. The tests' stand-in for Figma takes
  any width. Read and not run: a contract that declares a plain width under that floor
  would be drawn at the floor, Figma's word would then differ from the contract's, and
  the next run would carry the floor back to the contract as a designer's width.
- **A largest or a least width is read as the whole box**, paddings and borders counted
  (0046). So a root with `max-width: 360px`, paddings of 20 and borders of 4 and 1 is
  405 wide at most, and holds a declared 400.
- **Where the named fault is shown live, and where not.** In runs that write nothing,
  on the loop's Alert: with a largest width of 300 in its CSS (345 as a whole box) and a
  designer's 400, in the loop's step 16; and once by hand on 2026-12-07 with a variable
  of 24 bound to the frame's width, which rule 2 makes Figma's word whatever the frame's
  drawn width is: `root is declared {space-6} wide (shown-width), and the component is
  45px wide in a box that wide`. No apply run with the fault was run in Figma.
- **A variant's own frame that fills its set was never seen in a live file.** The
  tests set that reading by hand: their stand-in for Figma never gives it, the loop's
  sets are not made that way, and making one is a person's work in Figma's own panels.
  It is on the demo page's list of checks only a person can do, with what to make and
  what to look for. Like a variant set back to hugging, one set to fill its set is drawn
  at its declared width again, and the report says the contract changed, though nobody
  changed it.
- **A first run in which the tool edits code and the render after that edit fails**
  would record the last agreed copy from a look made without code, while the contract
  was written from code's look. Read and not run, and older than this record.
- **No test holds the order of the mounts.** After a write that gives a contract
  switches, the check of rule 5 holds the plan as it is now against a look rendered
  from the plan before, mount by mount in their order, so a mount is held against
  another combination's. Checked outside the tests, with the planner's order as it is,
  for two and three true/false props, every choice of switches and every way the root
  can fill: where that comparison passes, no combination that fills was left
  unrendered. A planner that orders its mounts another way would break that.

## What was tried in Figma first

On 2026-12-07, through the plugin, on the sets the loop had drawn, with the font the
fixtures ship:

- The Alert's four variants, the Toast's three and the Button's 48 full-width ones were
  given a width of 320. Every part then had the size the browser gives it in a box 320
  wide, to under a pixel: the Alert's text 247 by 44 on both sides, the Toast's 137
  against 137.88, the Button's label in the middle.
- The Toast's long title is cut off after the same letter on both sides.
- With the Alert's true/false property on, the button stands at the right edge and the
  text takes the rest (211 by 64 on both sides).
- A write after that left the width alone, the light to the corner, the pattern and
  the border in bands were fitted to the new size, and status read every value as
  before.
- A set that grew was laid out again and moved clear of the sets beside it.
- Line breaks: of 32 paragraphs in a box 288 px wide, none broke into another number of
  lines against the browser with the same font file.

So nothing gave a reason for another number than 320.

## What building it added

- **A mount takes its width from the contract's rules for its own combination**, also
  for an option the contract does not have yet. The live loop found this: a new size of
  the Button was mounted with no width in its full-width form, and a rule took the
  width back out for that size.
- **The loop** has a step 16 for a designer's width. Nothing the tool reads of the
  fixture's four components changes between 320 px and the page's width, so the step
  uses two widths that do change something, each in a run that writes nothing: 100,
  where the Alert's title breaks into two lines, and 400 with a largest width in the
  Alert's CSS, where the Alert is not as wide as its box. A render that was not made
  again fails either check, and a comparison that passes any width fails the second;
  each was seen to fail, with the fault in a copy of the tool. At the 400 the step ends
  with, in the run that writes, the loop cannot tell whether code was rendered again.
  That `generate` renders at the declared width is held by tests, not live. Its step 9, which shows that a set
  grows with its words, takes the Toast's width out of its contract, which writes the
  variants back to hugging, and declares it again by hand at the end.

## What the reviews changed

Three reviewers that did not write it read the first build: fourteen findings, four of
them called medium, ten in the rules for the width and the tests that hold them. All
ten were true. The first build gave code the contract's value in place of a
measurement, left a drawn variant at its width when the contract took the width out,
read "none" where Figma could not say a width, made a false conflict of an agreed token,
never named a width stated where it says nothing, and asked whether a component fills
of the rectangle it shows on the screen. Six rules replaced it.

A second read of those six rules found twelve more, all true: ten in code and tests,
two in the words. The reader answered by itself whether a root fills and how wide its
box came out, so a root narrower or wider than its box read as agreement (a largest
width, `100%` with paddings, a table, an image); a width written `100.1px` came back
`100.09px` and never settled; a dry run did not say what the apply run then wrote; a
width left on a root that had stopped filling made a designer's width of what the tool
itself had drawn; and the loop's step for it had never been made to fail. Three rounds
of fixes on one shape was the fault, so the shape changed to the eight rules above: two
sides, a check outside the merge, one rule for when code is rendered again, and no state
left behind.

Making the loop's step fail found two more things. With the render rule taken out of a
copy of the tool, the loop still passed: nothing the tool reads of the fixture's four
components changes between 320 px and the page's width. And the first check written
for it leaned on a width Figma does not take (the floor above), so it failed with the
real tool too. The step now uses a width Figma takes as written.

A reader of the first commit of this shape found one fault, from core and from the CLI:
the setup file's width was held against the width a mount was told as text, so a width
spelled `320.0px` never counted as rendered, and `generate` wrote it for a component
that cannot be that wide. It takes the contract's form now where it enters (rule 7).

Three reviewers then read the whole shape: six findings, all true. A root that stopped
filling and filled again with no width declared kept the number the tool had written,
and a width declared later was a conflict with it (the third path of moves to leak in
that place, so a check now goes through every pair of a person's moves). A component
whose contract asks for too many mounts once it has its switches ended the run with an
error after contracts were written. The loop's step claimed more than its lines
observed, at 400 and in checks that could not fail. And the reason given here for not
showing the named fault live was wrong: a test already gave a root such a width through
Figma, by a token. It is shown live now, by a largest width.

One more read, of that commit alone: eight findings, two of them in its own fixes.
The guard for a contract that asks for too many mounts dropped the look the contract
had been written from, so the last agreed copy was recorded with one value of code's
look. The test for it found the copy wrong and the contract, read back beside it, whole
all the same: a field counts as held where a rule of the copy names it, and an empty
copy was written as rules that set every field to nothing. So nothing was filled in
again from a side, with Figma or without; that was an accident of how an empty copy is
written, and the test holds the copy itself now. The run keeps the look it wrote the
contract from, and says `How it looks in code cannot be read again with the contract as
this run wrote it`, with the planner's reason. And the line that takes a number left
behind as Figma's word took the word `fill` for one, where Figma reads a variant's own
frame as filling its set: a write planned on every run. Looking at that found a fault as
old as the six rules: a designer's `fill` after a width was agreed went to the contract
as a width, and the run was blocked. Rule 2 now says both size words. The other six
findings were sentences that said more, or less, of the loop than its lines show.

A check of that last commit's lines found one thing, in a test: its last check ran one
sync against Figma and could not see what a second one writes. Run with the stand-in
kept: for a component past the mount limit the second sync takes Figma's blank values
into the contract, for the combinations code was never mounted in. The same runs at the
top of the font's branch do the same, so it is older than this record. It is named in
the design's known limits, and the check is gone.

## Cost

Source 199 lines in all, of which 40 are the loop's: 69 in the first build, 33 for the
six rules, 97 for the two sides. Tests 371 lines more.
