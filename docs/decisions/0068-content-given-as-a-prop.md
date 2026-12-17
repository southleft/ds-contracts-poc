# 0068: Content given as a prop

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first"). Not read by the owner yet.

## What was seen

With the 26 beta sets drawn in a file of their own, the agent looked at them, set by
set. The second system's form fields have no label: a text input is a bare box, a
radio button a bare circle, an inline loading shows no words. The first system's
Avatar is an empty square. Every one of these reported "0 differ".

The reports did say why, under "Not carried": `labelText: content other than
children`. These components take what they show as a prop of their own (`labelText`,
`helperText`, `description`, `fallback`), typed as what React can show. Only
`children` was read as content. In the twenty, 21 such props were left out over 8
components.

A set drawn without its label is not the component. For the beta's promise (code
first, the tool draws the set) it is the next thing in the way after 0064.

## Decision

1. A prop that takes a text, a number and true/false alike is content, whatever its
   name: it is read as a text prop, mounted with a sample text made from its name
   like every text prop, and drawn in Figma as a text property.
2. A prop that takes a text or a table of values (a margin that takes one step, or a
   step for each screen width) stays not carried, with the reason it has today.
3. Nothing else changes. A content prop no mount shows gets the line every text prop
   gets ("no combination shows its text"). A person who does not want one drawn (a
   slot for a badge, an icon) names it in the setup file (`code.attributes`, 0063),
   as for any prop Figma need not have.

## Why not the others

- **Name such props in the setup file.** A first user would have to find them in
  every component before a first set looks right. The type says it already.
- **Only where the prop's name ends in "text" or "label".** That is guessing from a
  name, and `fallback` and `description` have neither.
- **Leave them out and draw an empty slot.** Figma's slots are not carried at all yet.

## What it does not do

- It does not put an element into such a prop. A prop meant for an icon gets a text
  in the mount, and the drawn set shows the text until a person names the prop in
  `code.attributes`. Seen on the second system: `decorator` and `slug`.
- It does not read a prop that only some shapes of the props type have (a union):
  the second system's Tag still has no text.
- Each such prop is one more text property on the set. Text props do not multiply
  the variants.
