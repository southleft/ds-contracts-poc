# 0078: A layer some variants do not have

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"). Not read by the owner yet.

## What was seen

Ten sets of a kit a designer drew were made into React components (0077). Five
agreed with their set ("0 differ"), and by eye three of the ten looked like it. The
Button came out as an empty box: its label is a layer the variants with
`loading=true` do not have (a spinner stands there), and a layer got a part only
where every variant has it. The same rule left out the Text Field's placeholder
and the focus ring of three sets. The report named each: `"Button" (it is not in
every variant)`.

A designer who wants a layer gone in a variant deletes it there. The tool's own
sets hide it instead (0047), so it never met a set where a layer is simply not
there.

## Decision

1. In a variant that is drawn, a part whose layer is not there reads
   `display: none`: it is not displayed in that combination. Its other fields
   have no value there, as before.
   This holds only where some variant of the set has the layer. A part no
   variant has a layer for is one that is not drawn yet, and its absence says
   nothing: sync draws it.
2. Where the contract says the part is not displayed in that combination (or,
   where the contract does not say, code), that is agreement: Figma has no word
   on the part's other fields there, and **no layer is made**. The report says it
   once under "Not carried", with the count and the parts.
3. Where the contract says the part is displayed there, it is a difference, and
   sync decides it as any other. A layer a designer deleted in a set that was in
   agreement is the designer's change, as a layer they hid is: the contract
   takes `display: none` for that variant, code gets a line by hand, and no
   layer is made. A contract a person changed to say the part is displayed is
   the contract's change: `dsc sync --apply` draws the layer. (Until this record
   a deleted layer was always drawn again. A person who wants that says the
   part is shown, in the contract.)
4. A contract made from Figma (`generate --from figma`) gives a part to a layer
   that some variants do not have, where it is a frame or a text in every variant
   that has it. The contract then says `display: none` for the combinations
   without it, and a component written from it does not display the part there.
5. That holds for a layer the default variant lacks too (an Avatar's initials,
   where the default shows a picture). Its part comes after the default variant's
   own, from the first variant that has it. One that cannot get a part is named
   apart: `a layer only other variants have got no part: "Glyph" (it is not a
   frame or a text)`.
6. A new component's stylesheet says `display` again where a rule shows a part an
   earlier rule hides: `inline` for a text (the writer's own span), `flex` for a
   box that is laid out, `block` for one that is not. It is read back from a
   render like every other line.

## Why not the others

- **Keep leaving such layers out.** The component is then written without its
  label and reads "0 differ".
- **Draw the layer, hidden, into the variants that lack it.** That edits a
  designer's set to fit the tool, in a run that was asked to read it.

## What it does not do

- A layer that has another name in some variants reads as not there in those,
  and the layer of the other name is said to have no part.
- A part the tool itself draws is still drawn hidden where the contract says it
  is displayed in some combination of a new variant; only a layer that is already
  missing, where the contract agrees it is not displayed, is left alone.
