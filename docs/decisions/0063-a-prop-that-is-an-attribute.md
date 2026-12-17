# 0063. A prop that is an attribute is declared, and a text nothing shows is said

Date: 2026-12-10. The agent's call, under the owner's word of that day ("I'd like to
continue on", and "Yes, 11,000" to the line cap). The owner has not read it. It is
listed in `docs/design.md` under "Calls the owner has not confirmed". This record was
written before any code for it.

## What was wrong

The tool reads every prop that takes text as a text the component shows, and mounts
it with a sample text made from its name (`href="Href"`), so that it can find the
element that shows it. The second system declares its attributes among its own props:
an address, a class name, an id, a language. Counted over its 256 contracts: 721 text
props, and a part shows about 140 of them. `className` alone is 201, `id` 41, `href`
18.

Most of those samples do nothing. Some change the component:

- `href` given a text makes its Button a link, in every combination. 3,738 of the
  Button's values then read `nothing in code matches "a"`.
- A sample text for `locale` is no language, and the component does not render (2
  components).

And every one of them is in the contract as a text prop, which Figma would get as a
text property that no layer shows.

Nothing in a report says that a prop's text is shown nowhere.

## Decision

1. **The setup file can name the props that are attributes:** `code.attributes`, a
   list of prop names (`["className", "id", "href", "rel", "target"]`). A prop named
   there is not carried, whatever it takes, and the report says so once a prop:
   `an attribute (code.attributes in the setup file), which only code can express`.
   It is in no contract, it is given no sample text, and where it takes options it
   multiplies no combinations.
2. **A text prop whose sample text no combination shows is said,** under "Not
   carried", once a prop: `no combination shows its text. If it is an attribute, name
   it in the setup file (code.attributes)`. It stays a text prop until a person
   names it. Nothing else changes for it.
3. **`dsc init` says that the key is not set,** as it does for the wrapper.

The tool names no prop itself. Which props are attributes is system knowledge, and it
is declared.

## Why this, and not the others

- **Drop a text prop by itself where nothing shows its text.** The tool sees a text
  only in the combinations it mounts. A text shown after a click, or with two
  true/false props on, would be taken for an attribute, and once it is given no
  sample it could never be seen again. A person can tell the two apart; the line in
  point 2 gives them what the tool saw.
- **Know the names (`href`, `className`, `id`).** `title`, `label`, `value` and
  `placeholder` are attributes of HTML too, and in a design system they are most
  often texts that are shown. A list in the engine would be a guess about every
  system. `locale` is no attribute of HTML at all.
- **Find out by mounting the component once more without each text prop,** and drop
  the ones that change it without being shown. It is the nearest to no person at all,
  and it costs a mount for every text prop of every component in every run, a second
  rendering of each component it finds one in, and a mark in the contract so that
  the next run does not find it again. It can come later, on top of this: what it
  would find is what a person now names.
- **`"only": "code"` on the prop in each contract (0054).** That keeps a prop out of
  Figma, one contract at a time, and says nothing about its sample text. An address
  is an attribute in every component of a system.

## What it does not do

- It does not say which of the texts nothing shows are attributes. `placeholder` and
  `value` are shown by the browser inside a field, which the look does not read as
  the element's text: they get the line of point 2, and a person leaves them.
- A text that is given no sample because it is declared an attribute is never
  checked again. Named by mistake, a shown text goes from the contract with the
  line of point 1 as the only word on it.
- It changes nothing for a prop declared outside the project: those were never
  carried.

## What it cost

11 lines of source (10,257 to 10,268): the key in the setup file's reader, one line in
the React reader, six in the look for the line of point 2, one in `dsc init`. Three
tests, written first and seen to fail: the reader, the look (a text shown in one
combination alone, or inside other words, gets no line; where nothing rendered, no
prop does), and the command on a component whose address makes it a link.

## Measured after, on the second system (2026-12-10)

The agent played the person and named fourteen props from the lines of point 2 and
from what it knows of HTML: `className`, `id`, `href`, `target`, `rel`, `role`, `dir`,
`autoComplete`, `pattern`, `aria-label`, `aria-labelledby`, `aria-describedby`,
`aria-current`, `locale`. It left `type` out: in that system it is an attribute of
the Button and the color of the Tag. One system, read from code alone, not proof.

- 377 props are not carried for it, over 275 contracts. 168 text props still get the
  line of point 2 (`placeholder`, labels for screen readers under other names, texts
  that show after a click).
- The Button is read as a button: `nothing in code matches "a"` is gone, and its
  can't compare went from 9,528 to 5,787.
- Of the two components a sample `locale` stopped, one is read now. The other did
  not finish in five minutes, so nothing is known about it yet.

## Not checked

Nobody who owns that system has looked at the list of names.
