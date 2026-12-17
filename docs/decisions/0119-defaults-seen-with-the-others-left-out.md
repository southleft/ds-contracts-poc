# 0119: Defaults that depend on each other are seen with the others left out

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the eighth real system read from a clean start. Not read by the
owner yet.

## What was seen

The eighth system's Button has six option props and writes a default for none
of them. Three stand in for each other: `type` is used where `color` and
`variant` are not both given, and `color` alone is not used at all. With nothing
given the Button is the plain outlined one.

The reader sees a default by mounting the resting combination without the prop
([0055](0055-a-default-that-is-seen.md)), with every other prop given, and the
rest of a prop with no default seen is its first option. So `type` was left out
with `color` and `variant` given, and looked like all of its options; `color`
looked like two; `variant` like none. [0090](0090-a-default-that-depends-on-another-prop.md)
sets right a default that was seen alone, and none was. The contract rested at
the first option of each: a red link, small. With a reach of two
([0056](0056-how-far-a-contract-reaches.md)) the set would not have held the
plain Button at all. "0 differ", and the reason stood under "Can't compare".

## Decision

**Where two or more option props have no default written, each is seen with the
others left out: its default is the option that, given alone, looks like the
component with none of them given.**

- Where several options do (two names for one size), the default is the one
  the contract has where it is among them, and else the first of them: they
  are the same look. (The contract's own was added on 2026-12-13, with
  [0123](0123-options-not-written-out-are-in-the-alphabets-order.md): a new
  order of the options moved the default of two contracts that exist to
  another name for the same look.) So also for a component with one such prop
  (0055), where it read can't compare and the contract rested at the prop's
  first option, whatever that looked like.
- Where the combination those defaults give still does not look like the
  component with nothing given (a prop that is not used alone), 0090 goes on
  from there: the default is the one option every mount that does look like it
  has. A prop for which several options do keeps the one it was seen with,
  where that is among them.
- Where no option of a prop alone looks like it, the prop has the option of
  the one combination that does (added on 2026-12-13, with the sixth system's
  Button: no tone given is a ghost button, and a tone alone makes it solid, so
  no tone alone is the bare button; the first build stopped there and said
  "looks like none of its options"). Where no combination that was mounted
  does, the default reads can't compare, as before.

A component with one such prop is read as before (0055). One with more gets a
mount for each option of each such prop in place of one for each prop, and its
rest can move twice: code is then read a third time in the same run.

## What it does not do

- A default that depends on a true/false prop or on a text is not looked for.
- Where the look with nothing given needs three or more props away from the
  defaults seen, and the contract has a reach of two, it is not found, and
  nothing says so.
- A contract that exists keeps its defaults: where code's default is now seen
  as an option that looks like another one than the contract's, the report
  says the two differ.
