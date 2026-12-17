# 0144. A state a script marks with an attribute

Date: 2026-12-13. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-13 ("please don't stop"). The owner has not read
it.

**Status: decided and built, and not in `main`.** The source is at its cap of
11,000 lines, and this takes 9 lines. It is on the branch `a-state-a-script-marks`,
counted, tested and seen in Figma. Taking it into `main` needs the owner's word
on the cap. This record was written before any code for it.

**In `main` since 2026-12-13.** The owner raised the line cap to 11,125 that day
("Yes, 11,125"), and this went in with the fourteen others that waited, on top of
`main`: `pnpm test` 768 of 768 with all of them.

## What was wrong

A fourteenth system was walked on 2026-12-13: five of a project's own components
over React Aria Components, styled with plain stylesheets. That library does not
leave hover, press and focus to the browser. Its scripts watch the pointer and the
keyboard and set an attribute on the element (`data-hovered`, `data-pressed`,
`data-focused`, `data-focus-visible`), and the stylesheets are written for the
attribute: `.button[data-pressed] { … }`. It is not the only one that does.

The reader puts a component into a state by telling the browser the state holds
(`:hover`, `:active`, `:focus-visible`). No script hears that, so no attribute is
set and no rule matches: all five contracts had no state at all, the sets were
drawn at rest only, and nothing in a report said a state was missing. The tool
cannot know: a component with no hover look reads the same.

## Decision

**The setup file says which attribute a script sets in place of a state the
browser knows**, under `code.states`:

```json
"states": {
  "hover": "data-hovered",
  "active": "data-pressed",
  "focus": "data-focused",
  "focus-visible": "data-focus-visible"
}
```

Where the reader tells the browser a state holds for an element, it also sets
the attributes named for that state on the same element. Nothing else changes:
the same elements are asked (the component's own for hover and press, its first
field for focus, 0128), and a state is in a contract only where the look
changes, as before.

It is declared, never guessed: the engine knows no library and no attribute's
name. Without the key nothing is set.

## What it does not do

- It does not move a pointer or press a key, so what a script does on those
  beyond the attribute (a ripple it draws, a class it adds) is not seen. A
  class is not an attribute and is not set.
- It asks no element the reader does not ask today. A rule for a hovered field
  inside a component (`.input[data-hovered]`) is not met by hovering the
  component, as `.input:hover` is not.
- A library that takes the attribute away while the component is disabled does
  that in its script. The reader sets it all the same. A project whose
  disabled prop has another name than `disabled` says so in `code.disabledProp`,
  and disabled is then a state beside hover, never together with it. The guide
  did not say what that key is for; it does now.

## What it does to a contract that exists

Nothing, without the key. With the key, a component gains the states its
stylesheet has rules for (`only in code`; `sync --apply` adds the variants).

## What was seen with it (2026-12-13, on the branch)

- **The lines: 9** (five in `config.ts` for the key and its check, four in
  `render.ts`; `sync.ts` hands the key on in a line it had). `pnpm size` on
  the branch: 11,009.
- **The test:** one new test in the file of the case table: a component whose
  stylesheet has `[data-hovered]`, `[data-pressed]` and `[data-focus-visible]`
  rules and no pseudo-class. Without the key its contract has no state; with it,
  hover, active and focus-visible, each with the look its rule gives; a table
  with another word is refused with the line the setup's check gives. It failed
  before the code.
- **The fourteenth system,** with `"states": { "hover": "data-hovered",
  "active": "data-pressed", "focus": "data-focused", "focus-visible":
  "data-focus-visible" }` and `"disabledProp": "isDisabled"`: the Button's
  contract has hover, active, focus-visible and disabled; the Checkbox and the
  Switch active, focus-visible and disabled; the TextField focus-visible and
  disabled; the Meter none. Before, none had any.
- **Against a real pointer and a real key.** A page of the five components was
  put under a pointer and a key in a browser (moved over, pressed, focused from
  the keyboard), with a picture and the element's attributes at each: the
  attributes are the ones the table names, and the Button, the Checkbox and the
  TextField drawn as second sets have the same borders, fills and rings in each
  state. The sets were removed after.
- **What it does not catch, seen there:** the TextField's input is hovered and
  focused itself (its own `data-hovered`), and the reader asks the hover of the
  component's own element, so the field's darker border under the pointer is
  not a state of the set. The focus is asked of the field (0128), and is.
- **Every other folder:** status in all fourteen older folders with the
  branch's build reads the same bytes as before. No setup there has the key.
- **Checks:** typecheck clean, `pnpm test` 761 of 761 on the branch.
