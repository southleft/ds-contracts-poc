# 0343: A switch that brings a part and changes another that stays

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`restyles inside`. 0336 draws a true/false prop that brings or takes an element as a variant where it also changes the
component's own element. Where it changes an element further in, and leaves the root as it was, it stayed a property, and a
property in Figma can only show and hide. Semi Design's check box brings its tick with `checked` and fills the box behind it
blue: turned on in the set, a white tick stood on the near-white box. Its button's `loading` brings a spinner and moves the
words into a new span beside it: turned on, the set showed the spinner and the words twice. The report named the changes under
"Not carried" and asked a person to make the props variants; the facts agreed and the pictures, which show no property that is
off, passed.

## What was decided

Such a prop is drawn as a variant where switching it changes any element that is there both with it and without it: the root, as
in 0336, or an element further in. The elements of the two mounts are paired under each pair already made: a child with the same
tags and classes all through it, else one with the same tag and the same classes, else the one of the same tag that shares the most classes with it, else none (it is what the prop
brings or takes). A pair changes where what the look is made of differs on the element itself, or where it has words of its own
in one mount and none in the other (they moved).

It is proposed once, for a new contract, as `restyling` is. A contract that exists keeps its kind. A prop that only brings an
element, and changes nothing that stays, stays a property.

## What it costs

The set has twice the variants where the prop was a property. A component near the limit of combinations gets a reach sooner
(0056).
