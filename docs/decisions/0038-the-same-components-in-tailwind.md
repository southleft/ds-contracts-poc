# 0038. The same components styled with Tailwind, read against the CSS Modules fixture

Date: 2026-12-06. A piece of Stage 3 as `docs/design.md` plans it ("The same components
styled another way (Tailwind) give the same facts"). Built by the agent on the terms the
owner's coordinator set that day. The terms are below, marked as the coordinator's. What
is not marked is the agent's call.

The reader looks only at what a browser computed, so the styling method should not
matter. Nothing had checked that. This piece checks it.

## Decision

**A second fixture, `fixtures/ui-tailwind`: Button, Badge, Alert and Toast again, with
the same props and the same markup, styled with Tailwind's utility classes and the same
tokens. A test reads both fixtures and compares what the reader finds.**

- **The dependency** (the coordinator's terms). Tailwind is a devDependency of the new
  fixture only, at an exact version. Nothing new in `packages/*`. TypeScript stays at
  6.0.x. Its stylesheet is built in the test run, and nothing built is committed.
- **Tailwind's own package alone** (`tailwindcss`, which depends on nothing). Its
  command line package was tried first and left out: it brings 41 more packages, among
  them one that the test runner's bundler takes up as an optional part of itself, so
  the install would have changed how packages already there are put together. The
  fixture's `build.mjs` calls Tailwind's compiler itself. Which classes the components
  use is read from their sources there: every run of characters that could be a class
  is offered to Tailwind, and it keeps the ones it knows.
- **The engine does not learn the word.** What the tool has to know is declared in the
  fixture's setup file, as for any system: its built stylesheet under `code.styles`.
  The reader has no branch for it.
- **The same tokens.** The fixture has a copy of `fixtures/ui/src/tokens.css` and of the
  Alert's picture, so that a copy of the fixture stands by itself. A test holds that
  they are the same bytes. A class names a token the way Tailwind writes a custom
  property: `gap-(--space-2)`, `[padding:var(--space-2)_var(--space-4)]`.
- **With Tailwind's reset** ("preflight"), as a Tailwind project has it: the stylesheet
  is `@import "tailwindcss"` and the tokens. The reset changes what an element is
  before any class is on it (every box sized by its border, no margins, buttons that
  inherit their font). On these four components it changes no fact: tried with and
  without it, with the same result.
- **What is compared.** For each component: the contract `dsc generate` makes from each
  fixture, as facts. Its props and states, its parts by name, and every value of its
  look in every combination and state. Not compared: where a part is found in code
  (`bindings.code.selector`: a class of a CSS Module there, a place among its siblings
  here), and the path of a picture (its hash is compared).
- **The test holds the comparison.** A difference that is the tool's is named first, in
  `docs/design.md`, and the test lists it by name. No difference is patched over in
  the fixture to make the count come out.
- **No style edits for Tailwind** (the coordinator's term; the design lists them as not
  planned). The token swap of 0037 looks at CSS Modules only, and finds none here.

## Outside the decision

- **The numbers** (how many values match, differ and cannot be compared, and what the
  test run gained in seconds) go to the coordinator and into the PR. They are not
  committed: nothing measured is.
- **A second way to write the same thing.** Tailwind often has a named utility where
  this fixture writes the property out. Tried on 2026-12-06, each in place of the
  written-out form: `truncate`, `line-clamp-2`, `px-` and `py-`, `text-(length:...)`,
  `border` with `border-dashed`, `size-`, and `bg-`, `text-` and `border-` with a
  variable. All gave the same facts. One did not: `-translate-y-1/2`, which holds the
  Toast's close button to the middle. Tailwind writes it with the `translate` property,
  where the CSS Modules fixture has `transform: translateY(-50%)`. The reader knew the
  middle only by `transform`, so the button's `top` read can't compare, and `translate`
  was named as not carried. That difference had its name already ("Named gaps"). It is
  small and exact to carry, so the commit after the fixture carries it: a shift by the
  `translate` property counts like one by `transform`, in pixels or as a share of the
  element's own size. The Tailwind Toast is then written the Tailwind way, and the
  test holds it.
- **What this does not show.** A real Tailwind system names its values in a theme of
  its own (`bg-primary`, `p-4`), and those compile to Tailwind's theme variables, not
  to these tokens by name. What the reader finds there is for Stage 4.

## Changing it

A new numbered record in this folder.
