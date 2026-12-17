# 0244. What a change brings with it is held, and what stays by hand says why

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0241](0241-a-line-for-one-variant.md), [0242](0242-a-class-for-one-variant.md)

## What is wrong

The edits a designer makes first (padding, letter size, weight, colors, line height, gap, opacity, a border, a shadow), each on one
option, were tried on the components of five beta folders. Of 121 that ran, 47 ended by hand, most of them where the
styles are the component's own. Three faults, by name:

- `a-size-that-moves-its-line`. `font-size: 18px; line-height: 1`. The designer asks for 17px and leaves the line at 18px.
  In the stylesheet the line follows the letters, so the trial moved a value nobody asked for, and the change was left.
- `a-name-behind-a-colon`. A build makes `disabled:opacity-50` and no plain `opacity-…`, so the tool did not know what
  a class for the opacity is called. And a form that is marked by an attribute has its classes as `data-[size=sm]:gap-3`,
  which was no place for a new one.
- `by-hand-without-a-word`. The report said what is left, and not why.

## What was decided

1. **Held.** Where a trial moves other values of the same part in the combinations asked for, it is tried once more with
   those said as they were: `font-size: 17px; line-height: 18px`. The proof is the same: nothing unasked may move.
2. **The name of a class** is learned from the classes with a word before a colon as well.
3. **A word before a colon** counts for a combination where its rule's selector says an option or a state the reader can tell:
   `hover:`, `data-[size=sm]:`. It is taken from a class the stylesheet has.
4. **A value that another rule speaks over** (`.button:disabled` after the new `.outline`) is said again there, in a narrower rule of
   its own: `.outline:disabled`. A change for a part that a longer-reaching property sets is also tried on the component's own element
   (a text's color or font), and a held size comes with `box-sizing: border-box`.
5. **Options told by the element.** A rule's attributes are held against the ones the element has in each combination
   (`[data-size="sm"]`, `[aria-checked="true"]`), and a part can be told by a mark in it (`:has([data-selected])`).
6. **Two forms for a class.** `code.classes` is a text or a list of two: one with `{name}` and one with `{property}`. With
   `["{name}-[{value}]", "[{property}:{value}]"]` every property Tailwind can say has a class, also where the project has none for it yet.
   A token that has a class of its own name is said by it: `border-primary`.
7. **A name is taken from a class only where the rule bears it out**: `text-primary` with `var(--primary)`, `p-4` with `* 4`. A library's
   `alert-warning` sets a color too, and no build makes `alert-[#7a1f5c]`. Such a class is never taken out either.
8. **Layers count.** Which of two rules wins is told by the layer before it is told by the order, so a new class's rule is tried
   in the layer it will be built into.
9. **What a component only wraps** (`forwardRef(Plain)`, `memo`) is the component, so its stylesheet is its own.
10. **Why.** A change that was tried and left is named with the first thing it would have moved:
    `border-width of root was tried in the component's own files and not written: it would also change width of root from 48px to 54px.`

## How it was checked

Each change was written to the real files, the project's own build was run, and the component was read again. On a Tailwind system
and on a class-name library over Tailwind, every change that was written came back as the contract says it. That check found one fault no
trial could: see [0245](0245-a-shadow-that-draws-nothing.md).

## What it does not do

- A value held is a plain line. `line-height: 1` is not turned into another share of the letters.
- What moves on another part is not held. A padding that makes a child narrower stays by hand.
- A class that a project's own merge drops or a size's class speaks over (shadcn/ui's Button) stays by hand: its sizes are set by another prop.
- An option that no class and no attribute tells (a check box that is checked by the browser alone) stays by hand.
