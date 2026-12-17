# 0090: A default that depends on another prop

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the fifth real system read from a clean start. Not read by the
owner yet.

## What was seen

A counter of that system has two option props with no default written, and one
stands in for the other: `variant`, and an older `scheme` that is used where
`variant` is left out. With neither given the counter is the light one
(`secondary`).

The reader sees a default by mounting the resting combination without the prop
([0055](0055-a-default-that-is-seen.md)), with every other prop given. So
`variant` was left out with `scheme` given at its first option, the counter was
dark, and the contract said `variant` rests at `primary`. The set drawn from it
has the dark counter as its default, where the component with nothing given is
light. "0 differ", and nothing said so. Set right by hand, sync offered to write
the default into the component's parameters.

## Decision

**Where two or more option props have no default written, the component is
mounted once more with all of them left out, and that mount is held against the
defaults seen one prop at a time.**

- Where it looks like the combination those defaults give, nothing changes. So
  also where that combination was not mounted (a reach,
  [0056](0056-how-far-a-contract-reaches.md)).
- Where it does not, a default that was seen for one of those props alone is
  taken from this mount instead: the one option that every mount that looks like
  it has, with the other such props at any option. Where there is no one such
  option the default reads can't compare, and the line says that it depends on
  the other props.

One more mount for a component that has two such props; none for any other.

## What it does not do

- A prop whose default was not seen alone stays as it was (the older `scheme`
  reads can't compare, as before).
- A default that depends on a true/false prop or on a text is not looked for.
