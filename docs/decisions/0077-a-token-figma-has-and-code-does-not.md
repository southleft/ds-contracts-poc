# 0077: A token Figma has and code does not

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"), on the owner's word ("Set a long-term, ambitious goal ... There's no
need to stop"). Not read by the owner yet.

## What was seen

Design first was tried on real work for the first time: ten sets of a kit a
designer drew (Button, Badge, Card, Callout, Checkbox, Switch, Avatar, Kbd, Text
Field, Progress), read with `dsc generate --from figma`, and a React component
written from each contract in a new folder with nothing but React in it.

All ten components were written. 272 lines were left `By hand`, and 267 of them
were one thing: `change background-color of root from transparent to
{Colors-Neutral-Neutral-1}`. The kit holds its colors, sizes and letters as
variables. The contract names each as a token. A folder that starts from Figma has
no stylesheet with those tokens, so no value that is a token could be written, and
the components came out with their layout and without a color or a font.

Some of the kit's variables have a space in their name (`Typography/Font
family/text`). As a token that was `Typography-Font family-text`, which no
stylesheet can name.

## Decision

1. `tokens` under `code.create` names a stylesheet for tokens:

   ```json
   "create": { "template": "...", "file": "...", "styles": "...", "tokens": "src/tokens.css" }
   ```

2. When `dsc sync --apply` writes a new component, each token its contract names
   that no stylesheet of the setup has, and that a variable in Figma gives a value
   in that run, is written into that file first: `--name: value;` under `:root`,
   with what the variable is worth on the layer that uses it. The file is made
   when it is not there. It is read with the setup's other stylesheets from then
   on, without being listed under `code.styles`.
3. A token is written once. One that is there is never changed, as a variable in
   Figma is never changed (0072 says where the two have drifted apart).
4. The report says it among what was written, with the count and the names. A dry
   run says it among what `--apply` would write.
5. A variable's name gives its token with `-` for `/` and for a space:
   `Typography/Font family/text` is the token `Typography-Font-family-text`. A
   name that is still no name for a stylesheet (it has a dot, a bracket) stays
   `By hand`, as before; `figma.variables` (0058) can give it another.

## Why not the others

- **Write the plain value into the component's stylesheet.** The design's link to
  its variables would be gone at the first write, and a change of one variable
  would be a change in every component.
- **Write every variable of the file.** A kit has thousands. Only what a
  component that is written uses is carried.
- **Keep the tokens in step afterwards.** Which side is right when they differ is
  a person's call; the report says so and writes nothing.

## What it does not do

- A variable with modes (light and dark) gives the one value it has on the layer
  that was read. Code gets no second theme.
- A token a set starts to use after its component was written is a `By hand`
  line, as any change of code's styles but one token for another.
- A run that does not read Figma writes no token: it has no value for one.
