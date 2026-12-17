# 0069: A prop that only some shapes of the props have

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"). Not read by the owner yet.

## What was seen

The second system's Tag is drawn as six empty pills. Its props type is a union of
four shapes (a plain tag, one that can be dismissed, one that can be selected, one
that opens something), and the reader took only the props every shape has. The
tag's text (`children`), its color (`type`) and nine more were "only some shapes of
the props have it (the props type is a union), so it is not read".

A props type that is a union is common: a component that is a link in one shape
and a button in another, or one that takes another element's props (`as`).

## Decision

1. A prop that only some shapes have is read, as a prop that may be left out, where
   every shape that has it gives it the same type.
2. The report says so under "Not carried", once a prop: "only some shapes of the
   props have it (the props type is a union): read as a prop that may be left out".
3. Where the shapes give it different types it is not read, as before, with the
   reason "the shapes of the props give it different types (the props type is a
   union), so it is not read".
4. A prop every shape has is read as before, with the union of its types.

## Why not the others

- **Read the first shape only.** TypeScript does not keep the order a union was
  written in, so "first" would be the compiler's, and the same component could read
  differently after an unrelated edit.
- **A key in the setup file that names the shape.** A first user would have to know
  the tool had left the text out before they could fix it.

## What it does not do

- It does not know which props go together. A component is mounted with props of
  several shapes at once, which the types forbid and the browser does not. Where a
  component throws on that, its report says the mount did not render.
- Each prop read this way is one more property on the set, and an option or a
  true/false prop multiplies the variants. Name what Figma need not have under
  `code.attributes` (0063).
