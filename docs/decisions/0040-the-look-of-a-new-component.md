# 0040. The look of a new component: a stylesheet written from the contract

Date: 2026-12-06. This goes beyond the design's words. The design plans "a new component
from a template" ([0039](0039-a-component-from-a-template.md)); that a new component
also gets its styles is the owner's coordinator's call, made for fidelity. So this piece
is a pull request of its own, on top, and can be dropped by itself. The coordinator's
terms are marked. What is not marked is the agent's call, listed in `docs/design.md`
under "Calls the owner has not confirmed". The owner has not read this record.

After 0039 a new component has no styles. Every value of its look is a `By hand` line:
22 lines for a small chip, 76 for an alert.

## How it reads the owner's rules (the coordinator's terms)

- **Rule 1, one writer per side.** The stylesheet is written by the one code-side writer,
  the one that writes the component's file and swaps a token (0037, 0039).
- **Rule 6, no second emitter.** Nothing is written but what the setup file and the
  system's own template name: the component's React file and its CSS Module.

## Decision

**With a new component, `dsc sync --apply` writes its stylesheet from the contract.
Every declaration a render proves is written. A declaration is kept only where a render
reads it back exactly. The rest stays `By hand`. Nothing that comes close is written.**
(All but the first sentence are the coordinator's terms.)

### The setup file

`code.create` takes one more key, and it is not needed:

```json
"create": { "template": "component.template", "file": "src/{Name}/{Name}.tsx", "styles": "src/{Name}/{Name}.module.css", "box": "div", "text": "span" }
```

- `styles`: where the new component's stylesheet goes. It has to end in `.module.css`,
  have `{Name}` in it and stay inside the setup file's folder. It is checked like `file`:
  a mistake stops every command with code 2, before anything is written (the
  coordinator's term). Left out: no stylesheet, and the component is written as in 0039.
- The template imports the stylesheet itself, as `styles`
  (`import styles from "./{{Name}}.module.css";`). That line is the system's.

### What is in the stylesheet

- **A class for each part**, under the part's name. The writer puts it on the part's
  element (`className={styles.label}`), beside the marks of 0039.
- **One rule for each part's own styles, and one for each `when` rule and part**, in the
  contract's order.
- **A rule cannot reach another component** (the coordinator's term). Its selector is
  the part's own path from the root, class by class, each a child of the one before
  (`.root > .body > .label`). The classes are a CSS Module's, so they belong to this
  file alone. No rule names a tag or stands without the root.
- **A `when` rule's conditions stand on the root, inside `:where()`**: a prop as its
  `data-` attribute (`[data-tone="info"]`), hover, a press and the focus ring as
  `:hover`, `:active` and `:focus-visible`, the disabled state as
  `[data-disabled="true"]`. `:where()` gives them no weight, so of two rules the later
  one wins, which is what the contract says.
- **A value is the contract's value.** A token is `var(--name)`, with no fallback. A
  plain value is written as it stands.
- **One declaration on a line, and one for each side and each corner.** The stylesheet
  says more than a person would, and that stays (the coordinator's term): a declaration
  for each side is what lets the token swap of 0037 take one side alone.

### What the writer can write

A field is written only where the CSS property has the field's own name and takes the
contract's value as it is: the alignment and the gap, the paddings, a size in pixels
and the least and greatest sizes, the fill color, each border side's width, the border's
color and style, each side's color, the corners, the outline's width, color and
distance, clipping, opacity, and for a text its color, family, size, weight, slant, line
height, letter spacing, case, decoration and alignment.

Three things go along, because the fields above mean nothing without them:

- A box with a direction is a flex box: `display: flex` with its `flex-direction`. The
  root is `inline-flex` where the contract says it hugs.
- Every box starts as the contract's resting box: `box-sizing: border-box`, and a border
  of no width, solid and transparent.
- An outline's width comes with `outline-style: solid`.

**Not written, so `By hand` from the start:** where a part stands when it is out of the
flow (`top`, `right`, `bottom`, `left`) and which part lies over which (`z-order`), a
gradient or a picture (`background-image`), shadows, a number of lines a text is cut off
after, and a size that hugs or fills other than the root's. Each needs more than one
property set the right way around, and is left for a person until it can be written
exactly. Later records write them: 0041 a part's hug and fill, 0042 the rest.

### Proved before it is kept

- The stylesheet's file is made with the component's, by the same rule: only where none
  is, with the flag that fails where one exists. It is made **empty of declarations**.
- Then the writer tries, in memory: the whole stylesheet as the contract says it, and
  the component rendered with it, every combination and state. Nothing is written for a
  trial.
- **A declaration is kept only if the reader reads back exactly the contract's value in
  every combination and state where that rule gives the value.** One combination that
  reads anything else, and the declaration goes.
- What went may have held something else up, so the rest is rendered again, until a
  round takes nothing away.
- Only then is the stylesheet written, with what is left. A run that dies before that
  leaves a stylesheet with no declarations, never an unproven one.
- Where the template does not import the stylesheet the way the writer's class names
  need (as `styles`, from the path the setup file names), the component does not stand,
  and both files are taken away again, as in 0039. The reason says exactly that (the
  coordinator's term).
- **A new component is written only in a run that read its look** (the coordinator's
  rule, after the third review round). The stylesheet is written in the run that writes
  the component and in no other, so a component whose look did not come back could
  never be finished by the tool. Where no rendering came back, for whatever reason,
  nothing of it stays: no component, no stylesheet, no binding. The report gives the
  true reason: the template where the component does not build or throws on the page,
  otherwise the reader's own (no browser, the limit on mounts), and says that a run that
  can read the look writes it. It ends with code 1. This holds without
  `code.create.styles` too. A component with more combinations than the reader mounts
  can therefore never be written by the tool; that is a named limit.
- **A value the stylesheet itself changed** (the coordinator's terms). A value that
  agreed with the contract in the bare component and differs once the stylesheet is
  there is the writer's doing.
  - It is a `By hand` line like any other. Every declaration a render proved is still
    written.
  - The report names these values apart from the rest, once, when the stylesheet is
    written: the part, the field, what it read before and what it reads now, and that
    the stylesheet changed it.
  - It is never taken for a change a person made in code. It travels neither to the
    contract nor to Figma: what a component the tool has just written shows is where
    code stands (0039), with its stylesheet as without. A second sync writes nothing
    for it.
  - Nothing is called agreed that is not: a kept declaration reads back exactly.
  - The first term here was stricter: where one such value showed, no declaration was
    written at all. On the fixture that held back 216 values of an alert for the sake
    of 8, so the coordinator changed it before this record's pull request was merged.
- Rounds that do not come to rest end with no declaration at all.

### After the write

- The report counts, where it says the stylesheet was written: how many values it
  wrote, how many are left `By hand`, and how many of those the stylesheet itself
  changed (the coordinator's term).
- What was kept agrees with the contract, so `dsc status` no longer lists it. What was
  not kept is `By hand`, value by value, as before.
- The stylesheet is the component's own, and a person's from then on. **The token swap
  of 0037 can edit it** (the coordinator's term): it is a CSS Module that one file
  imports, and its tokens are `var(--name)` with no fallback.
- The tool never writes the file again, but for such a swap.

### What two reviews found, and what holds since (2026-12-06)

The coordinator's terms: no declaration is kept without having been rendered; where a
setup file's path cannot be used, the command says so before anything is written; no
text from a contract or from Figma can end a string or a rule in a file the tool writes.

- **A rule for the resting state** (`"state": "default"`) was written under the
  disabled selector. It is none of the states the contract has:
  `:not(:hover, [data-disabled="true"])`, and with no states, no condition at all.
- **Each `when` rule keeps its place in the stylesheet**, also where an earlier rule
  has the same conditions. Rules with one selector were written as one, at the place of
  the first, so a rule between them won where the contract says the later one does.
- **A declaration whose rule gives its value nowhere is not kept.** A later rule speaks
  over it in every combination, so no render shows it. It passed the proof with nothing
  to prove.
- **A trial that could not be rendered is said as that.** The browser failing, or a
  stylesheet that does not bundle, used to read as every value failing to read back:
  the report said "0 values written" and listed values the stylesheet had "changed".
  Now the report names the failure, no declaration is written, and the whole look is
  left `By hand`. One declaration that breaks the bundle still takes the rest with it,
  but with that word.
- **The stylesheet's first line says only what is so.** It said every line was read
  back from a render. The two lines every box starts with are rendered with the rest
  and are not compared, so the line now says that each value of the contract was read
  back, and that a box's first lines were not compared.
- **A path in `code.create` is written the one way**: `./src/x` is `src/x`. The trial
  finds its stylesheet by that path, and with `./` in front it never did: every trial
  rendered the empty file, and what was kept had not been rendered. A path written with
  `\` stops every command with code 2. And where the component does not load the
  stylesheet the setup file names, nothing is tried and both files go, with that reason.
- **An option is written into a rule as a string of the stylesheet**, with a quote and
  a backslash escaped and a control character by its number, so nothing in it can end
  the string: an option `12" screen` comes out as itself. It was written as it is. A
  font family is written the same way. And a contract whose option has a line break or
  another control character in it is not read.

## Outside the decision

- **A component with no stylesheet key** is written as in 0039. Dropping this piece
  leaves that.
- **States the contract has and the stylesheet could not prove** stay as they are in
  0039: code shows no change under them, and status says so.
- **Another way of styling** (Tailwind, a stylesheet that is not a CSS Module) gets no
  stylesheet. The design lists style edits for Tailwind as not planned.

## Changing it

A new numbered record in this folder.
