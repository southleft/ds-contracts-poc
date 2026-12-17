# 0120: An empty word among a prop's words, and a prop whose look left out is its own

Date: 2026-12-13. The agent's call, under the goal set on 2026-12-12 ("both
directions, finished"), on the eighth real system read from a clean start. Not
read by the owner yet.

## What was seen

The eighth system's Input has `status`, typed `"warning" | "error" | ""`. The
empty word is the system's way to say "no status", which is also what leaving
the prop out gives. The reader took the empty word as an option, and a contract
has no option with no name: `generate` ended with `the contract would not be
valid after the merge: props.status.type: an enum needs at least one option,
each a non-empty string`, and the Input got no contract and no word on what to
do.

With the empty word taken out, the prop is one more of a kind that is known
([0055](0055-a-default-that-is-seen.md), "a look of its own"): left out, the
component looks like none of the prop's options, and a contract has no word for
"left out". Its contract rests at the first option, so the set's Input has a
warning's color in every variant. The reason stood under "Can't compare", among
the defaults.

## Decision

1. **An empty word among a prop's words is no option.** The prop is a choice of
   its other words, and it may be left out.
2. **A prop that, left out, looks like none of its options is said in the first
   lines of the report**, with what the set shows and what to do: `Input: left
   out, status looks like none of its options, and a contract has no word for a
   prop that is left out: the set rests at one of them. To draw the component
   without it, name it in the setup file (code.attributes).` The line under
   "Can't compare" stays.

## What it does not do

- The contract still has no word for "left out". Named under `code.attributes`
  the prop is not carried at all: the set is the component without it, and its
  options are not drawn. A word for it in the contract (an option the tool adds,
  mounted by leaving the prop out) would carry both; it changes every contract
  that has such a prop, and is not decided here.
- A type whose only word is the empty one is not a choice.
