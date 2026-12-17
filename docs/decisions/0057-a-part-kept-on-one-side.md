# 0057. A part kept on one side

Date: 2026-12-09. The agent's call, under the owner's word of 2026-12-08 ("set a goal,
and then I give you permission to make the recommendations that you see fit"). The owner
said "Yes, go on" to "Should I go on to pairing parts with the kit's layers by name?";
they have not read what this decides, and it is not what the question named. It is
listed in `docs/design.md` under "Calls the owner has not confirmed". This record was
written before any code for it (commit `dde38b9`) and built the same day.

## What was wrong

Against the first real kit, the largest single reason a value can't be compared was
`Figma has no layer "span"`: a part of the contract that the set has no layer for. The
agent took that for names, and asked the owner about pairing parts with layers by name.
Then it measured.

## What was measured first

The 24 components paired with the kit so far (one system, one kit, 2026-12-09, outside
the repo, not proof). 11 of them have parts with no layer in their set: 57 parts,
1,119,975 values. Laid side by side with the set's own layers, they are three things:

| What it is | Where | Carried today |
|---|---|---|
| The same part under another name, in the same place | the Progress's `div` is the kit's `indicator` | Yes: `bindings.figma.layer` on the part, written by a person |
| The same part at another depth | the Checkbox's box is code's `root::before` and the kit's `checkbox-container / checkbox`; the Slider's thumb; the TextField, whose root in the kit is a column with a label above what code calls the root | No |
| A part one side has and the other does not | the Button's and the IconButton's spinner (20 elements each in code, one instance of another component in the kit: 40 parts, 980,400 values), the Card's two pseudo-elements, the Avatar's inner element | No |

So it is not names. A name is carried already. Nearly all of it is the third kind.

Such a part reads `can't compare` for every value in every combination, which buries
what really can't be compared. And `dsc sync --apply` would draw each of them into the
set: twenty layers for a spinner into a designer's Button that already has one.

## Decision

**A part can be kept on one side, with the word a prop is kept with (0054):
`"only": "code"` or `"only": "figma"` on the part.**

```json
"spinner": { "only": "code", "visible": { "prop": "loading" }, "parts": { ... } }
```

- The part, and every part under it, is that side's alone. The other side has no word
  on it: nothing is read for it there, nothing is compared, nothing is missed.
- **The other side is not given it.** No layer is drawn for a part kept in code. No
  element is looked for, for a part kept in Figma.
- **One line says so** for the other side, under `not carried`, for each part that
  carries the word: `span-3: the contract keeps this part in code alone, so Figma is
  not given it`.
- **The contract still holds the part's look**, from the side that has it, and that
  side is compared with the contract as before.
- **The root cannot be kept on one side.**
- **A person writes it.** The tool never does, as with a prop.

## Why this, and not the others

- **Pair by likeness** (the layer that looks most like the part). Guessed, not declared.
- **Leave it as `can't compare`.** It is true, and it is not the truth a person needs:
  1,119,975 values say one thing 57 times.
- **A path for the layer** (`checkbox-container/checkbox`). That is the second kind, a
  different gap: it changes how layers are found and drawn, in the plugin too. It gets
  its name here and no code.

## What it does not carry

- **A part at another depth**, and a root that is not the set's top layer. Named in
  `docs/design.md`; still `Figma has no layer`.
- **A part both sides have in different shapes** (twenty elements against one
  instance). Keeping code's in code says only that they are not compared.

## What it cost, and what it showed

13 lines of source (10,175 to 10,188 of 10,300): the word and its check in the
contract's format, one filter where each side walks the parts (`partsOf` with a side),
and the comparison's "no word here". Three tests, written first: the format, a part
kept in code (the set is drawn without it, and a change in code still reaches the
contract), a part kept in Figma (code is not asked for it, and a designer's change
goes to the contract alone). 677 tests pass, and the live loop passes 17 of 17 with
this build; no step of it has a part kept on one side.

Three components against the kit, with the parts a person would keep in code kept
there (one system, one kit, 2026-12-09, outside the repo, nothing written to the kit):

| Component | Parts kept in code | Can't compare before | After | Differ | Match after |
|---|---|---|---|---|---|
| Button | the spinner: `span`, `span-2`, `span-3` and the 17 under it | 1,277,717 | 40,997 | 9,545 | 385,084 |
| IconButton | the same | 751,110 | 30,680 | 7,361 | 383,199 |
| Card | `before`, `after` | 12,900 | 2,584 | 834 | 2,303 |

What is left of the Button's can't compare is 30,917 values in combinations the set
has no variant for, and four reasons from code (a width, a left and a height in
percent, and a place in the flow). What differs did not move: that is tokens and
variables under different names, which is next.

## What it does not carry, found in building it

- **A new component written from a contract** (0039) gets an element for a part kept
  in Figma too. Named in `docs/design.md`.
- **A `z-order` that names its parts** names the kept ones too, and the other side
  does not have them.

## Not checked anywhere yet

- **In real Figma, a set drawn without a part kept in code.** One test holds it against
  the stand-in. The live loop has no step for it.
- **A part kept in Figma**, on a real set: the first real system has none paired yet.
