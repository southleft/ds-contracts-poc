# 0194. What a component gives one in it

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`left by hand: another component's size`. A component written from a set says which options it gives a
component in it, and nothing else. In a kit the set says more on the instance: that a tab is as high as
its row, a card fills its column, an icon is 18px in a large button and has the button's color, a
spinner is there only while loading, a check box is disabled with the card it is in. All of it was a
`By hand` line. Six of the eight sets read on 2026-12-13 that hold other components had such lines, the
Icon Button 18 of them, and the component showed both its icon and its spinner.

## What was decided

In a component the tool writes, with its stylesheet:

- **Size, place and color.** The new stylesheet has a rule for the component in it, found by the mark
  the tool puts on each component it writes: `.root > .content > [data-scope="Spinner"]`. It says the
  size (a length, or that it fills or hugs), the place where it is out of the layout, and the color.
  As for every other line, only what a render reads back is kept. A component without the mark (one a
  person wrote) keeps its `By hand` line, and so do two of the same component with different sizes.
- **Whether it is there.** Where the set hides it for an option, the component is written with the
  question: `{loading === "true" ? <Spinner /> : null}`.
- **Disabled.** A component is told that the one around it is disabled, since that is a prop in code.
  Hover, press and focus stay by hand: a component is not told of those.
- A component that holds one drawing and no words has the drawing's color on its own element, and the
  drawing takes it from there. So what is around it can give it another.

## What was looked at and left

A `className` on every component the tool writes. It is how a person would do it, but it has to be in
the system's template, and templates that exist do not have it.
