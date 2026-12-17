# 0336: A switch that brings a part and changes the component's own look

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`brings and restyles`. A new contract draws a true/false prop as a variant where switching it changes how what is there
looks (`restyling` in `code-look.ts`), and only where it brings no element: a property in Figma can show a layer, and
before 0124 a variant could not. Orbit's Button has `loading`, which brings a spinner and also fades and recolors the
button and hides its words. It was drawn as a property that shows the spinner: turned on, the set showed the spinner
beside the words, at full color. The report named the ten changes under "Not carried" and asked a person to make the prop
a variant; the pictures passed, as they show no property that is off.

## What was decided

A true/false prop that brings or takes away an element is drawn as a variant too, where switching it changes the
component's own element (its root) in what the look is made of. 0124 already reads a part such a variant shows in each
combination's own mount and hides it where the prop is off. A prop that only brings an element, and leaves the root as it
was (a badge, an icon in a row of its own), stays a property, as before.

It is proposed once, for a new contract, as `restyling` is. A contract that exists keeps its kind. The set has twice the
variants where the prop was a property.
