# 0059. A part's layer can be named by its path

Date: 2026-12-09. The agent's call, under the owner's word of that day ("You don't have
to stop to ask me these questions ... set a goal or something so that you can continue
on through this and not stop"). The owner has not read it. It is listed in
`docs/design.md` under "Calls the owner has not confirmed". This record was written
before any code for it (commit `a032d5f`) and built the same day. Its first guess of how
much a path would settle was too high, and is corrected below.

## What was wrong

Record 0057 named it and built nothing: a part whose layer in Figma sits at another
depth than its element in code. `bindings.figma.layer` names a layer under the layer of
the part above, and nothing deeper. The first real kit puts a checkbox's box in a frame
of its own (`checkbox-container / checkbox`), and a slider's thumb inside its range.

## What was measured first

By values this time, each line of a report weighed by the combinations it stands for
and the sums held against the report's own counts (one system, one kit, 2026-12-09,
24 components, outside the repo, not proof). Of 341,153 values that could not be
compared:

| Why | Values | Share |
|---|---|---|
| Figma has no layer for the part | 134,415 | 39% |
| Figma has no variant for the combination | 87,885 | 26% |
| The mount limit (closed that day, 0056 point 10) | 69,836 | 20% |
| Code: a place or a size the tool does not read (in the flow, a percentage) | 44,328 | 13% |

Of the 134,415, the agent first wrote here that about 80,000 were parts at another
depth. Paired by hand, part by part, it is otherwise:

| What the part needed | Values |
|---|---|
| Only its layer's name (`bindings.figma.layer`, carried since Stage 2): the Slider's track and range, the Progress's indicator | 41,796 |
| A path (this record): the box of the Checkbox, the Radio and the Switch | 21,672 |
| To be kept in code (0057): the Avatar's inner element, the overlays, the pseudo-elements | 68,112 |
| A root at another depth: not carried | 2,835 |

So two thirds of it needed no new code, only a person. A path is the smallest part.

## Decision

**`bindings.figma.layer` can be a path: names with `/` between them, from the layer
of the part above down to the part's own layer.**

```json
"before": { "bindings": { "figma": { "layer": "checkbox-container/checkbox" } } }
```

- Each name is found as a name is found today: the layer that carries it as the
  tool's mark, else the first with that name.
- **It is read and written like any other layer.** A value goes to the layer at the
  end of the path.
- **The tool makes no layer at a path.** Where the layer is not there (a new set, a
  new variant), the part is not drawn, and a line under "Figma cannot follow yet" says
  so. The layers on the way are a designer's, and the contract does not say what they
  look like.
- **The layers on the way stay what they were:** layers that are no part of the
  contract, said once as such.
- **Under a layer at a path that is there, a missing layer is made** like any other.
  Under one that is not there, nothing is.
- A person writes it. The tool never proposes a path.

## Why this, and not the others

- **Parts for the layers on the way**, kept in Figma (0057). That is the full answer
  for a team that wants those frames carried. It is there already, and it does not
  help here: a part's layer is still looked for under the layer of the part above it
  in the contract, which is code's order of things, not the kit's.
- **Find the layer anywhere under the set by its name.** Guessed: a kit has the same
  name at many depths (`root` twice in the first one).

## What it does not carry

- **A root that is not the set's own layer** (the first kit's text field is a column
  with a label, and the field is a frame in it). The root is the variant itself in
  too many places. Named in `docs/design.md`.
- **A layer above the layer of the part above** (a path that goes up).
- **The order of the parts in a box**, where one of them is at a path: it is told by
  where the first layer of its path stands.

## What it cost, and what it showed

6 lines of source (10,212 to 10,218 of 10,300), all in `figma-look.ts`: the walk down
a path where a layer is found, the place of such a part among its neighbors, the path
in a write, and the refusal to make a layer at one. Three tests. Two were written
first: a label a designer moved into a frame of its own is read and written there and
the frame is left as it was; a new set drawn from such a contract leaves the part out
and says so. The third came with a fault the agent found reading its own build: a
layer missing under a layer at a path that is there was not made and nothing said so.
It is made now, like any other.
The plugin needed no change: it already walks a write's path a name at a time.

Six components of the first real system, their parts paired by hand (`layers.mjs`
outside the repo plays the person), and the Avatar and the Heading read with the reach
0056 now gives them. Nothing written to the kit:

| | Differ | Match | Can't compare |
|---|---|---|---|
| The 24 components before | 61,817 | 2,416,049 | 346,988 |
| With parts paired and the two given a reach | 78,007 | 2,524,978 | 142,915 |

204,073 values fewer can't be compared. 108,929 of them match and 16,190 differ: they
are compared now, and that is what they say.

What still can't be compared, by values: 78,597 are combinations the set has no
variant for (of them at least 33,000 are the `focus-visible` state, which the kit
does not draw: that much was checked for four components), and 44,304 are places and
sizes in code the tool does not read.

## Not checked anywhere yet

- **A write to a layer at a path, in real Figma.** The first real kit is read only.
  Two tests hold it against the stand-in, whose walk down a path was written to do
  what the plugin's does. The plugin marks each layer on the way as it goes
  (`dsc-part`), a designer's frames too: not seen in Figma.
- **A path with an empty step** (`a//b`): it finds no layer, and nothing says the path
  is at fault.
