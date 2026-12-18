# 0378: A pointer over the field

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`hover taken from a field inside`. NAV's Aksel styles its switch's and check box's hover on the inner input
(`.aksel-switch__input:hover ~ .aksel-switch__track`). The reader forces hover and press on the component's own element alone, so the
input was never hovered: no hover state was read, the sets have none, and no line says so.

## The decision

A pointer over a component with a field stands over that field too: in a browser the input under the pointer is hovered, and so is a
field whose label is (HTML's labeled control). Hover and press are forced on the component's own element, as before, and on its first
field (the one 0128 asks focus of), where there is one. With no field nothing changes. Said in the loop over `forced` in `renderJob` in
`render.ts`.

On a contract that exists, a component whose field is styled on hover gains the state or more values in it: `only in code`, or a
conflict settled with `--prefer code`, and `sync --apply` adds the variants.
