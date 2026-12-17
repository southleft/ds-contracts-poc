# 0010. Icons

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This is the second piece of what still made a drawn set look different from code. An
inline SVG was proposed as a box, with a box for each shape in it, and drawn as empty
frames. An image was drawn as an empty frame with no size.

[0001](0001-vocabulary-v1.md) lists instance swap and slot properties, which is how a
library lets a designer change an icon. This record does not build those. It carries the
drawing itself.

## Decision

**A third kind of part: a drawing.** Beside a box and a text, a part can be a drawing. It
has `svg`: the markup of an `svg` element, the way a text has its words.

```json
"icon": { "svg": "<svg ...>...</svg>", "styles": { "color": "{color-info-fg}", "width": "16px", "height": "16px", "opacity": "1" } }
```

- **Fields.** A drawing carries `color`, `width`, `height` and `opacity`. `color` is the
  text color at the drawing, which is what `currentColor` stands for.
- **In code** the markup is the `svg` element as the browser has it, made to stand on its
  own: each shape is given the paint the styles compute for it (fill, stroke, line width
  and the like, where they are not what SVG starts with), classes and inline styles are
  taken off, and the root gets its laid-out width and height. A fill or a stroke that
  follows the text color is written `currentColor`; the reader finds those by changing
  the text color and seeing what changes with it.
- **Its size** is the size it is laid out at, fixed. That goes for an `img` too.
- **In Figma** the plugin draws the markup with Figma's own SVG import, as a frame of
  vector shapes, and marks the frame and the shapes that take the color. Writing `color`
  sets or binds the fill or stroke of those shapes.
- **Proposed once**, like the other parts: an `svg` element is proposed as one drawing,
  not as a box with a box for every shape.

## Outside the decision

- **A drawing that changed after it was drawn.** Like a part's fixed words, the markup is
  written to Figma when the part is first drawn, and not compared or written after that.
  When the markup in code is no longer the contract's, a line under `not carried` says so.
- **A designer's own icon.** A layer that is not a drawing the tool made (an instance of
  an icon component, a vector) reads `can't compare`, as a layer of another kind did
  before. Putting an instance in its place, and swapping it, is the instance swap of
  0001, which is not built.
- **An image's picture.** An `img` keeps being a box, now with its size, so the layout is
  right. Its picture is named `not carried`. A picture is content, most often a prop
  (`src`), and carrying it means sending the file's bytes to Figma for every draw.
- **A shape that is drawn from somewhere else** (`<use href="...">` on a sprite outside
  the element) is not in the markup, so it is not drawn.
- **Colors other than the text color** in a drawing are plain values inside the markup.
  A token that gives one is not named.

## Changing it

A new numbered record in this folder.
