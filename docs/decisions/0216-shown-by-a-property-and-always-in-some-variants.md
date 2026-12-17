# 0216. Shown by a property, and always in some variants

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

A kit's table cell has a badge that a property shows beside the text. In the variants of type badge the badge
is the cell, and no property hides it there. The contract's part said `"visible": { "prop": "badge" }` for
all of them, so the written cell of type badge was empty until that prop was given. The facts said
`0 differ`, since a part a property shows is read with the property on. Only the pictures showed it.

## What was decided

- `visible` can say where the part is shown whatever the prop says:
  `"visible": { "prop": "badge", "always": { "type": ["badge"] } }`. It names one option prop (an
  enum) and the options of it.
- A contract made from Figma says it where every variant of an option has the layer shown with no
  property on it. A new component asks for either: `badge || type === "badge"`.
- A new layer in those variants gets no property.
- Where the layer is shown with no property in variants the contract does not name, the report says so
  under "Not carried", with the line to write. It is not told from code: there such a part reads as one
  the prop shows.
