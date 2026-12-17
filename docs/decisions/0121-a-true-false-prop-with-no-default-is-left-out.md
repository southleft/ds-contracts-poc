# 0121: A true/false prop with no default written is left out at rest

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the eighth real system read from a clean start. Not
read by the owner yet.

## What was seen

The eighth system's Card has `bordered?: boolean`, an older prop with no default
written. Left out, the Card has its border; `bordered={false}` takes it away. A
true/false prop that may be left out and has no default written is read as
false ([0055](0055-a-default-that-is-seen.md), "what it does not do"), and the
reader mounted it as false in every mount. So the Card was read without its
border everywhere: the contract's `variant` rested at `borderless`, and the set
would have had a borderless Card as its default, where the component with
nothing given has a border. "0 differ"; the one hint was `bordered: switching it
changes nothing the look carries`.

## Decision

**A true/false prop that may be left out and has no default written is left out
of a mount where it is at rest, and given as true where it is on.** Its default
is still false in the contract and in Figma: the two values are "as the
component is without it" and "on".

A prop with a default written (`open = false`) is given in every mount, as
before.

## What it does not do

- Where the component is on without the prop (a default of true kept in a
  table: the first system's Spinner and its `loading`), left out and on are
  one look. The prop then reads `switching it changes nothing the look
  carries`, and the look with `false` given is not read. Before, that Spinner
  was mounted with `loading={false}` in every mount at rest, rendered its
  children alone, and its set was three empty boxes; now the set is the
  spinner, and its default size is read as the component's (added on
  2026-12-13, after status in the first system's folder).

- Such a prop given as false is not mounted. Where false is a third look (the
  Card's border taken away), the contract does not hold it; the option prop
  that replaced it does.
- A contract that exists was read with the prop given as false. Where the
  component is another without it, the report shows the values that changed,
  and `--prefer code` settles them.
