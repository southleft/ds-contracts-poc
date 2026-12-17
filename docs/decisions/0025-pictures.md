# 0025. Pictures

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator set this piece's terms on that day. A picture in a contract is its
path and a hash in one value, with two conditions: "The sides compare on the hash alone,
so a file that moves with the same bytes is not a difference. And the path the writer
puts down is always the one code has now, so the same input still gives the same bytes."
A designer who swaps a picture: "nothing is written into the repo. The contract takes the
hash and code gets a line to do by hand, as with styles." And: "4 MB, as one named
constant, with a picture over it named and not sent."

This is the second half of the piece on backgrounds ([0024](0024-gradients.md)). A
picture as a background (`background-image: url(...)`) and the picture of an `img` both
end as an image fill in Figma, so they go one way. Until now a stylesheet that named a
picture file could not be bundled at all, so such a component's look was not read; and
an `img` was a box with a size and no picture.

## Decision

**A picture is one more kind of background**, in the field `background-image`, beside
gradients and in one list with them, the top one first.

```json
"background-image": "url(src/Alert/pattern.png#afd37676bdf9163b8c6d5bc1e885489603941e37) repeat"
```

- **The value** is `url(<path>#<hash>) <fit>`. The hash is the SHA-1 of the file's
  bytes. The path is the file's, from the project's folder. The fit is `cover` (over all
  of the box), `contain` (all of it inside the box) or `repeat` (again and again at its
  own size).
- **The sides compare on the hash alone.** The path takes no part in comparing: a file
  that moves, with the same bytes, is not a difference. Figma knows no paths.
- **The path a contract has is always the one code has now.** Whenever code is read, the
  writer puts down the path code has for each hash, whatever path stood there. A picture
  code does not have is written with no path: `url(#<hash>) cover`. So the same code and
  the same facts always give the same file. (Changed by
  [0042](0042-the-rest-of-a-new-components-look.md): a path that stands with a picture
  code does not show stays, while its hash is the contract's.)
- **The picture of an `img`** is read into the same field of the `img`'s box, over any
  background it has.

**In code** the reader bundles picture files into the page, so the page shows them, and
hands each back once with its bytes, named by its hash wherever a style or an `img`
shows it.

- A background reads `cover` or `contain` from `background-size`, where it stands in the
  middle of the box (`background-position: center`), as Figma puts it. It reads `repeat`
  where it has no size of its own and repeats, which is what CSS does when nothing is
  said.
- An `img` reads `cover` or `contain` from `object-fit`. With nothing said, an `img`
  stretches its picture to its box; where the box has the picture's own shape that is
  the same as covering it, and reads `cover`.

**In Figma** it is an image fill over the solid fill: "fill", "fit" or "tile". Figma knows
a picture by a hash of its bytes, and that hash is the SHA-1, seen on 2026-12-06 before
this record: the plugin made an image from the bytes of the fixture's picture and Figma
gave it the hash the reader had worked out. So nothing has to be noted in the file.

**The bytes travel one way**, from code to Figma, in the operation that draws the look,
and only for the pictures a layer is given in that operation. The plugin makes an image
from them only where the file has none for that hash yet.

- **A picture larger than 4 MB** (one named constant) is named and not sent: the field
  reads `can't compare`.
- **A designer who swaps a picture** has changed the hash. The contract takes it, with no
  path, and code gets a line to do by hand. Nothing is written into the repo.

## Outside the decision

Reads `can't compare`, with the reason:

- **A picture Figma does not take as a fill**: an SVG or a WebP file. Figma takes PNG,
  JPEG and GIF.
- **A picture that is no file of the bundle**: an address on another site, a path under a
  folder the bundler does not see. For an `img` it is named `not carried`.
- **A picture that is sized or placed another way**: `background-size` in pixels or
  percent, `no-repeat` with no size, a picture that covers or fits and does not stand in
  the middle, `object-fit: none` or `scale-down`, an `img` stretched out of its
  picture's shape. In Figma: a picture that is cropped, or tiled at
  another size than its own.

Not read, and listed under "Known limits":

- **`object-position`**, and where a repeated picture starts (`background-position` on
  one that repeats). Figma centers a picture that covers or fits and starts a tiled one
  at the top left.
- **Which picture a browser picks** from `srcset`, `picture` or `image-set()`: the one
  the reader's browser picked is the one that is carried.
- **A picture a contract names that neither code nor Figma has**: Figma cannot be given
  it, and says so.

## Changing it

A new numbered record in this folder.
