# 0065: the family Figma draws for a family it does not have

Date: 2026-12-10. The agent's call, under the goal for a private beta. Not read by
the owner yet.

## What was seen

The first system's text is set in a list of system fonts that starts with
`-apple-system`. Figma has no font of that name, so the first real component with a
text could not be drawn as code has it: `"-apple-system" is not a font this Figma
file can use`, and every text differs. Any system whose first family is a system
font meets this on its first sync.

## Decision

1. The setup file can say which family Figma draws in its place:
   `"figma": { "fonts": { "-apple-system": "Inter" } }`. The left side is the family
   as the report names it; the right side is a family the Figma file can use.
2. It is applied in one place, where the CLI takes from the plugin and sends to it
   (`asFigma` and `asCode` in `sync.ts`). Core and the plugin never see the table,
   as with `figma.variables` (0058). Sent to Figma, the family and a variable made
   for its token carry the stand-in. Read from Figma, a layer in the stand-in reads
   as the family it stands for.
3. The line that says Figma cannot use the font now names the key.

## Why not the others

- **Pick the next family of the list that Figma has.** The list is for a browser:
  what comes next is `BlinkMacSystemFont`, `Segoe UI`, `Roboto`. Which one a team
  draws in is theirs to say.
- **Let the variable in Figma say it.** That needs a person to make the variable in
  Figma before the first sync.

## What it does not do

- Code is still laid out in the font the browser picks for the list. What hugs is as
  wide as that font makes it, and the report says so, as before.
- A family that is named as a stand-in cannot also be used as itself in the same
  system: read from Figma, it is taken for the family it stands for.
