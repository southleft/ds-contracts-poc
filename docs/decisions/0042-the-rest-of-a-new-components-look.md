# 0042. The rest of a new component's look

Date: 2026-12-06. This goes on from [0040](0040-the-look-of-a-new-component.md) and
[0041](0041-a-parts-hug-and-fill.md), on the owner's coordinator's word, as a pull
request of its own. The coordinator's terms are marked. What is not marked is the
agent's call, listed in `docs/design.md` under "Calls the owner has not confirmed". The
owner has not read this record.

After 0041 a new component's stylesheet leaves six things the contract carries for a
person: where an out-of-flow part stands, the order of layers, a text cut off after
some lines, gradients, shadows, and pictures. On the fixture that is one line for the
Button, one for the Alert and nine for the Toast.

## Decision

**The stylesheet says the rest of the look the contract carries, with the same proof: a
declaration is kept only where a render reads back exactly the contract's value**
(the coordinator's term). **A picture is written only where the contract names its file**
(the coordinator's term). **The aim: each of the four fixture components, made from its
contract alone, ends with nothing `By hand` but what has no element** (the
coordinator's term).

The reader does not change for any of it.

### Where an out-of-flow part stands

| The contract says | The stylesheet says |
|---|---|
| a side that is a length or a token (`right: {space-3}`) | on the part: `position: absolute;` and `right: var(--space-3);` |
| `top: center` or `left: center` | `top: 50%;` and `translate: 0 -50%;` (for the left: `-50% 0`; for both: `-50% -50%`) |
| a side back at `auto`, in a `when` rule | `right: auto;` |
| any side of a part | on the box above it: `position: relative;` |

- **The box above gets a position of its own**, because the reader tells a part's sides
  from the box it is in, and so does a browser only then.
- **Held to the middle** is half of the box in and half of the part's own size back.
  The way back is one `translate` for both directions, so it is said with the top and
  with the left, from what the contract has for both where the rule gives the side.
  Where that is not the same in all of the rule's combinations, the side is written
  with no way back: the other side's rules have to give it, and the render tells
  whether they do. No guess.
- **`translate` and not `transform`.** The reader reads both (0038). `translate` says
  only the shift and leaves `transform` to a person.
- **The size of an out-of-flow part.** A length is written. Nothing is said of hug and
  fill: out of the flow a part is as large as what is in it, and it fills where two
  sides hold it. This takes back what 0041 wrote for such a part.

### The order of layers

- The contract has the order on the box: its parts, bottom first, or `auto` where they
  lie in their own order.
- **Each part of that box gets its place in the order as its `z-index`** (1 for the
  bottom one). Every box of a new component is a flex box, where an item's `z-index`
  counts with no position.
- **They are written only where the order needs them.** The order mostly follows from
  where the parts stand: a part out of the flow lies over the parts in it. So after the
  proof the stylesheet is tried once more without any `z-index`. Where every order
  still reads as the contract has it, none is written. A person would not write them
  either.

### A text cut off after some lines

```css
display: -webkit-box;
-webkit-box-orient: vertical;
-webkit-line-clamp: 2;
overflow: hidden;
```

The same four lines for any number, also for 1. In a `when` rule that takes it back:
`-webkit-line-clamp: none; overflow: visible;`.

### Gradients and shadows

- The contract writes both the way CSS does, but for a color with alpha
  (`#0f172a/16%`). **The declaration is the contract's text with each color as CSS has
  it** (`rgb(15 23 42 / 16%)`).
- The order is the contract's: the first background, and the first shadow, is on top.

### A picture

- **Written only where the contract names its file, and the file is in the setup
  file's folder** (the coordinator's term). The contract's file has the path before the
  `#` of the picture's hash. The stylesheet says the way to it from itself:
  `url("./pattern.png")`.
- A picture that repeats needs no more. One that covers its box or fits in it also
  gets `background-size`, `background-position: center` and
  `background-repeat: no-repeat`, said for every background of the box in their order.
- **A contract made from Figma has the picture's hash and no file.** No file is
  written from Figma (0025). Then the whole background of that part stays one `By hand`
  line, with its gradients: half a background would be a near miss. The report says
  what a person does (the coordinator's term): put the file in the folder and name it
  in the contract before the component is written, or write the background into the
  stylesheet afterwards.

### A path a person writes into the contract

Record [0025](0025-pictures.md) had the path a contract has always be the one code has
now, and a picture code does not have written with no path. That took out a path a
person had written for a picture code does not show yet, without a word, and it is what
the report tells a person to do. So (the coordinator's terms):

- **While the hash it stands with is still the contract's, the path stays.** Where code
  shows the picture, the path is code's, as before.
- **Code's side is a `By hand` line that names the file:**
  `change background-image of root from none to ..., url(src/pictures/pattern.png#<hash>) repeat`.
- **When the hash changes, the path goes**, as before: a picture a designer swaps comes
  with its hash and no path.

The same contract file and the same code still give the same bytes.

### What stays `By hand`

- A background with a picture the contract names no file for, or a file that is not
  there.
- A side held to the middle whose way back no rule gives for all its combinations.
- Whatever a render does not read back exactly, as before.
- What has no element: a drawing (0039).

## Outside the decision

- **A stylesheet is still written once.** A file named in the contract after the
  component was written does not get the background written: there the person writes
  the stylesheet.
- **A picture shown by an `img` element.** The contract has it as a background, and it
  is written as one.

## Changing it

A new numbered record in this folder.
