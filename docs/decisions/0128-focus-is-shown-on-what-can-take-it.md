# 0128: Focus is shown on what can take it

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the ninth real system. Not read by the owner yet.

## What was seen

The ninth system's base stylesheet has a rule for everything that has the
keyboard's focus (`:focus-visible { outline … }`), as many systems have. The
reader asks for the focus state by telling the browser that the component's
own element has the focus, whatever that element is. So the Badge, a `span`,
got a state "Focus visible" with a ring around it, and so did the Card, a
`div`: two variants no person can ever bring about. The Checkbox, whose own
element is a `label`, got a ring around the label and its words; in a browser
the ring is on the box, because the `input` in the label is what takes the
focus. The same fault, the other way round, is in every folder walked before:
an input inside a wrapper was never shown with the focus, because the wrapper
was told it had it and nothing changed.

## Decision

**Where a component has a field in it, the focus state is asked of the first
field**: an `input` that is not hidden, a `select`, a `textarea`, an element
that is `contenteditable`, or one with the role of a field (`switch`,
`checkbox`, `radio`, `slider`, `combobox`, `textbox`, `spinbutton`), not
disabled. The component's own element is then told that the focus is within
it. **With no field in it, the state is asked of the component's own element,
as before.**

Hover and press are asked of the component's own element, as before.

## Why a field, and not anything that takes the focus

This record had two forms before this one, both tried on real folders the
same night.

The first gave a component with nothing that takes the focus no focus state.
Status in the nine folders walked before showed what that takes away: a link
is mounted with no address, and a tag, a card or a badge is styled for the
focus it has once a person gives it a `tabindex` or renders it as a link.
Four systems lost a state their code writes on purpose.

The second asked the first element that can take the focus, a button or a
link too. The tests showed what that adds: the fixture's own Alert and Toast
gained a "Focus visible" state from the button that closes them, and their
sets twice the variants. That ring is the button's state, not the Alert's: a
designer's kit has it on the button.

A field is the case where the component is the control and its own element
is only what holds it: a label around a checkbox, a box around an input.

So the ninth system's Badge and Card keep the state they have from a rule for
everything: it is in the list of known limits.

## What it does to a contract that exists

A component with a field in it (a checkbox, a text field, a toggle, a number
input) gains the state the field shows. It comes as `state focus-visible:
only in code` in `dsc status`, and `dsc sync --apply` adds the variants.

## What it does not do

A component with two fields is shown with the focus on the first. A control
that is a `button` in a box (a switch with no role) is not found: its focus
is asked of the box, as before. A focus the component moves itself, in a
script, is not followed.

## How it is held

A test: a `span` under a rule for everything keeps its state; a `label` with
an `input` in it has the focus state from the input's own rule and from the
label's `:focus-within`.
