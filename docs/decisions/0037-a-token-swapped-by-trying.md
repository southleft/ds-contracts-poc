# 0037. A token swapped in a CSS Module, by trying

Date: 2026-12-06. A piece of Stage 3 as `docs/design.md` plans it ("A token swap in CSS
Modules where it is provably safe"). Built by the agent in the order the owner's
coordinator set. The way of deciding (try it, and write only what a render proves) went
to the coordinator with its size before this record. The details below are the agent's
calls, listed in `docs/design.md` under "Calls the owner has not confirmed".

Until now code's styles were never edited. Every change of the look that code had to
follow was a `By hand` line. The most common such line names one token where code has
another: a designer bound another variable, or someone changed a token in the contract.

## Decision

**Sync changes a stylesheet in one case: one token for another, in a CSS Module, where a
render shows that the look is then what was asked and nothing else moved.**

- **What it looks for.** Among the changes code has to follow, those that go from one
  token to another. For each, the places in the component's CSS Modules where the old
  token is used: `var(--old)`, with no fallback, outside comments.
- **Which stylesheets.** A file named `*.module.css` that is in the component's bundle
  and styles this component alone, as far as the project shows:
  - the component's own file is the only file of the TypeScript project that imports
    it,
  - that file exports nothing else (a second component there may use the same classes),
  - and no other imported stylesheet names it.

  Anything less styles something the trial did not render, and what the change does
  there is not seen: the stylesheet of a component inside this one, one that two files
  import, one that two components of one file share. Nothing is tried there, and the
  report says which stylesheet, on which lines, and why. The global stylesheets the
  setup file names are never edited.

  (The first words here were "that exactly one file of the TypeScript project imports".
  They let the stylesheet of an inner component through, and one shared inside a file.
  A review found it on 2026-12-06; the owner's coordinator set the rule above: nothing
  is written into a stylesheet that styles a component the trial did not render.)
- **Places are counted in the text they were proved on.** Where another write of the
  same run has changed the file since (two contracts that name one component), nothing
  is written from them: the file is read again, and the next run tries again.
- **A trial.** For each place by itself: the stylesheet with that one token changed, in
  memory, and the whole component rendered again, every combination and state. Nothing
  is written for a trial.
- **A trial passes** when every value of the look that changed is a value code was
  asked to change, and is exactly what was asked; at least one value changed; and
  nothing that could be read before can no longer be read. One value that moved without
  being asked, anywhere in the component, and the trial fails.
- **A trial that moves nothing proves nothing.** The old token may stand under a media
  query, in a state the reader does not force, in a rule that never wins. Changed alone
  there, nothing that is rendered moves, so the place is not swapped. (A use inside a
  comment is no place at all.)
- **What could not be judged is named** (asked for by the coordinator on 2026-12-06):
  the file and the line of a place whose trial moved nothing, and of every place where
  there are more than eight, with the reason. Not the places whose trial moved
  something nobody asked for: those are rightly left alone.
- **What is written.** The places that pass, once they also pass together in one more
  trial. Where they do not pass together, only the first. Then code is read again, as
  after any edit. What is still to change stays a `By hand` line.
- **In a run without `--apply`** the trials run too, since they write nothing, and the
  report says what would be swapped. `dsc status` and `dsc check` run none.
- **At most eight places for one component in one run.** With more, none is tried, and
  the lines stay `By hand`.

**Everything else stays by hand**: a plain value for a token or a token for a plain
value, a new declaration, one taken away, a `var()` with a fallback, a token in a
stylesheet that is not a CSS Module, and any other way of styling.

## Why by trying

Reading CSS to prove which declaration gives which element its value means doing the
cascade again: selectors, order, specificity, shorthands, states. The browser already
does that, and the reader already asks it. So the tool does not reason about the
stylesheet. It changes one token and looks at the whole result. A place is the right
place when the result is exactly the target.

The cost is one more render of the component for each place, in one browser.

## What a trial does not see

A trial sees what the reader sees: the plain light look, at one width, in the states
the reader forces. The declaration that is changed may hold elsewhere too: under a media
query, in dark mode, in a state the reader does not force, for an attribute no prop
sets. What the swap does there is not seen. So "proves" means: proves for the look the
contract carries. It is listed in `docs/design.md` under "Known limits the tool does not
report".

## Outside the decision

- **A stylesheet that another stylesheet builds on** (`composes: x from`, `@import`).
  Where a stylesheet that a file of the project imports names it, it is not edited.
  Where something else builds on it (a file reached by a path alias, a stylesheet no
  project file imports), that is not seen: a listed limit.
- **Formatting.** Only the token's name changes. Nothing else in the file is touched.

## Changing it

A new numbered record in this folder.
