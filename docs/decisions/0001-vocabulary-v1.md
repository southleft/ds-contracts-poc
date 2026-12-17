# 0001. Vocabulary, version 1

Date: 2026-12-05. Decided by the owner, by approving the restart plan.

## Decision

A contract can carry exactly this:

- Layout: rows and columns with gap and padding; hug, fill or fixed size.
- Paint: one solid fill and one stroke; corner radius; drop shadow; opacity.
- Text: color, family, size, weight, line height and letter spacing; text content.
- Show and hide.
- Properties: variant, true/false, text, instance swap and slot.
- States, drawn in Figma as variants. The list is closed: hover, active, focus-visible,
  disabled.

Style names are CSS longhand names.

## Outside the vocabulary

Anything a reader sees that is not on this list is reported once, by name, as
`not carried`. It is never dropped silently.

## Changing it

Widening the vocabulary takes a new numbered record in this folder, signed by the owner.
