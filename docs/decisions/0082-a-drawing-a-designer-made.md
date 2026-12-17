# 0082: A drawing a designer made, of one color, is a drawing

Date: 2026-12-12. The agent's call, under the goal set that day ("both directions,
finished"). Not read by the owner yet.

## What was seen

Ten sets of a kit were made into React components. With 0077 to 0081 all ten
read "0 differ", and seven looked like their set. The three that did not lack
what they are known by: a checkbox with no check mark, a callout with no icon,
an avatar with no person. Each is an instance of an icon, named when the
contract is made: `"Abstract / check" (it is not a frame or a text)`.

The look has a drawing already: an inline SVG whose color is the text color at
it, with a size and an opacity. Until now only code could have one; in Figma a
drawing was a layer the tool itself drew from code's markup.

## Decision

1. The plugin reads a layer that is not a frame, a text or a rectangle (an
   instance, a vector, a group, an ellipse and the like) as **a drawing**, where
   everything in it that is painted shows **one color**: the same plain paint,
   with no gradient, no picture, no blend mode, and no text in it. It gives the
   drawing's markup (Figma's own SVG of the layer, with that color as
   `currentColor`), its size, its color with the variable it is bound to, its
   opacity and whether it is displayed.
2. A contract made from Figma gives it a part: a drawing with that markup.
3. A new component is written with the drawing in it, as an inline `<svg>` with
   the part's mark, in the color and at the size the contract says. The contract
   then holds the markup as code shows it, which is how a contract made from
   code holds a drawing.
4. **The tool writes nothing to a designer's drawing**, as to a rectangle
   (0079): where a difference would be written to one, sync names the part and
   says it is changed in Figma by hand.
5. A layer with more than one color in it, or with a text, a picture or a blend
   mode, gets no part, as before, and its line says which.

## Why not the others

- **Carry every instance as a drawing.** An instance of a button would become a
  picture of a button, its text as outlines. One color is what an icon is, and
  it is what the look's drawing can say.
- **Carry more than one color.** The look's drawing has one color, the text
  color at it, so that a token can change it. A drawing with its own colors in
  the markup would be a second kind of part.
- **Leave it by hand.** Three of ten components then do not look like their
  set, with "0 differ".

## What it does not do

- The markup in Figma is not compared with the contract's after the contract is
  made, as for a drawing the tool drew: color, size and opacity are.
- One layer name is one drawing: where another variant has another icon under
  the same name, the component shows the first.
- An icon a person chooses (an instance swap property) is not a prop.
- A spinner is written as it stands: it does not turn.

## What building it showed (2026-12-12)

Tried on the same ten sets, read only. Four things the record did not have:

- **A paint that shows as nothing is no color.** The kit gives each icon a white
  fill at a thousandth of a percent, for the pointer to hit. A paint under half a
  percent does not count as a second color. Figma's markup keeps it, as it is.
- **Only a paint at the drawing's own opacity becomes the text color.** The same
  color at another opacity in the markup stays as written: a white check mark
  would else have taken its white hit area along, at full strength.
- **A drawing is as large as it stands, also where it fills or hugs.** That is
  how code's reader gives one. A check mark that fills its box read `fill`, and
  code could not follow.
- **A layer's name with slashes in it.** The kit names its icons
  `Abstract / check`, and a slash in `bindings.figma.layer` is a path (0059). A
  layer that has the whole name is now that layer, read and written; else the
  name is a path as before.

A new stylesheet says `flex-shrink: 0` beside a drawing's size: in a full row a
browser shrinks an `svg` to the size its markup has, and no layer in Figma
shrinks. A drawing whose markup has a style or a class of its own (Figma writes a
mask with one) is left by hand, with its mark.

Counted after: all ten sets "0 differ" with nothing by hand, and nine of ten look
like their set (seven before). The tenth, the avatar, shows its initials and its
icon; the photo of its default variant is a picture on a frame, which a new
component does not get.
