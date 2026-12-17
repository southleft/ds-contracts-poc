# 0056. A contract says how far it reaches

Date: 2026-12-09. The agent's call, under the owner's word of 2026-12-08 ("set a goal,
and then I give you permission to make the recommendations that you see fit"). The owner
said "Yes, write it" to this record; they have not read what it decides. It is listed in
`docs/design.md` under "Calls the owner has not confirmed". The record was written
before any code for it (commit `b1db48a`) and built the same day. What the build changed
in it is under "What was decided in building it".

## What was wrong

A look is read by mounting the component in every combination of its options, in every
state, and once more for each true/false prop switched alone. Over 4,000 mounts the
reader refuses, and the component has no look from code at all.

On the first real system (Stage 4) that is nine components, and they are the ones a
design system is known by:

| Component | Mounts |
|---|---|
| Theme | 327,600 |
| TextFieldRoot | 25,350 |
| Button, IconButton | 15,600 each |
| CheckboxGroupRoot | 7,800 |
| Badge | 6,240 |
| CheckboxCardsRoot | 5,200 |
| Heading, Avatar | 4,992 and 4,160, once their contract was written |

The Button's count: 26 colors, 5 radii, 6 variants, 5 states, and each of these once more
for each of 3 true/false props: 26 × 5 × 6 × 5 × 4 = 15,600.

## What was measured first

All of it on the one system, outside the repo, on 2026-12-09. It is one system and not
proof of another.

**Raising the limit does not read them.** With both limits taken away in a scratch copy
of the tool:

- The Badge, 6,240 mounts: read in 194 seconds, with 1.9 GB.
- The Button, 15,600 mounts: the browser did not answer within 810 seconds, with 4.6 GB.

**The combinations are real, to this reader.** The Badge's whole contract has 160 rules.
155 of them name the color together with the variant (51), or with the variant and high
contrast (104). The system writes a variant once and passes the color in through custom
properties. The reader reads the values the browser ends with, so to it every color of
every variant is a look of its own.

**Reading a few and filling in the others is a guess, and sometimes a wrong one.** 23
components could be read whole (22 under the limit that have two props or more, and the
Badge). For each of their 420 fields I took which props it follows: 253 follow none, 90
one, 57 two, 18 three, 2 four or more. Then I asked what a smaller reading would have
said about the combinations it did not mount, had it filled them in from the nearest one
it did:

| Read | Values beyond it | Filled in right | Wrong | Known not to be told |
|---|---|---|---|---|
| Rest, and each prop switched alone | 318,191 | 303,427 | 7,754 | 7,010 |
| And each two props together | 223,364 | 219,283 | 126 | 3,955 |

The wrong ones give no sign. So nothing is filled in.

**Cutting the read alone is not enough.** A trial that mounted the Button in 1,925
combinations and left the contract speaking of all of them was still comparing after
twelve minutes, and was stopped. And such a contract's rules would speak of
combinations nobody read.

## Decision

**A contract can say how far it reaches. `"reach": 2` means: this contract holds the
combinations in which at most two props are away from rest, each in every state. The
other combinations are not in the contract.**

```json
{ "name": "Button", "reach": 2, "props": [ ... ] }
```

- **Rest** is every prop at its default (its first option where it has none), as
  everywhere else.
- **The steps are counted in what code has.** An option only Figma has (0054) is no
  step away (point 7 below, decided when the kit was paired).
- **What counts as a prop away from rest:** an option prop at another option, and a
  true/false prop that is drawn as a variant, switched. In code's mounts a true/false
  prop that is switched alone counts as one too. A state does not count: every
  combination within reach is there in every state.
- **Not in the contract** means all of it. No rule speaks of such a combination, code is
  not mounted in it, Figma's variant for it is not read, the two are not compared
  there, and nothing is drawn or written there. Nothing is filled in.
- **No rule tells apart two combinations that are beyond the reach.** That is the change
  to what the look's rules can say. (As first written this said a condition names at
  most as many props as the contract reaches. The build showed otherwise: a condition
  may name more, where it holds some of them at rest to tell a nearer combination from
  the ones around it.)
- **No `reach`: every combination**, as before. Both fixtures and every contract that
  exists are untouched.
- **Who writes it.** The tool, once: when it writes a new contract for a component whose
  mounts are over the limit, it takes the largest reach that fits. That is the limit
  applied, not a judgment about the system. After that only a person changes it: a
  larger one where it fits, a smaller one for a faster read.
- **A contract with no `reach` whose mounts are over the limit** is not read, as today,
  and the line now says that a contract can say how far it reaches.
- **With `only` (0054)** nothing changes: a prop one side keeps counts like any other,
  and the other side has it at rest.
- **The report says it every run**, under Not carried: how far the contract reaches,
  how many of code's combinations that is, and how many of Figma's variants lie beyond
  it.
- The limits stay where they are: 4,000 mounts, 6,000 combinations in a compare.

## Why this, and not the others

- **Raise the limit.** Measured above: it does not read the Button.
- **Read near rest and fill in the others.** Measured above: wrong for 126 values of
  223,364 with two props together, and for 7,754 of 318,191 with one. "Declared, never
  guessed."
- **Read near rest and leave the contract whole.** The rules would say what nobody read,
  Figma would be drawn from it, and the compare does not end.
- **A person marks the props that go together.** It asks a person to know, for 141
  components, what the measurement above had to mount everything to find. `only` (0054)
  already lets a person cut what a side does not have, and that cut is exact.
- **Read from the stylesheet which props go together.** A second reader, and no help
  where the styles are not in a stylesheet.
- **Carry a token that a prop chooses** (the color prop says which scale `accent` means,
  and a variant names `accent`). That is what this system does, and carrying it would
  take the color out of every variant's rules. It is a new kind of fact on both sides
  and a stage of its own. Named here as a gap; no code.

## What was decided in building it

1. **The tool makes no set in Figma with gaps.** As first written this record said a
   set drawn from such a contract would have only the combinations within reach. The
   plugin makes variants a whole property at a time, so a set has every combination of
   what Figma has. Where the contract does not reach them all, the tool makes no
   variants and says why under "Figma cannot follow yet": `a set has every combination
   of its properties, 4 here, and the contract reaches 3 of them ("reach": 1). Keep in
   code ("only": "code") what Figma need not have`. With those props kept in code
   (0054) what Figma has is within reach, and the set is drawn. A set with gaps would
   need the plugin to make and take away single variants, which only the live loop can
   check.
2. **A set that is there already keeps its variants beyond the reach.** They are not
   read and not written, and Figma's lines say how many there are: `3 of the set's 12
   variants have more than 1 prop away from rest, and the contract does not reach
   them`.
3. **A part that a true/false prop shows is held one prop nearer to rest**, in the
   combinations that have that prop off. Such a part
   (the Button's spinner, shown by `loading`) is read in the mount with that prop
   switched, which is one more prop away. In the combinations at the edge of the reach
   that mount is beyond it. So the part is not held there: no side has a word on it,
   and one line says so. Before this the Button's first reading counted 1,171,800
   values as can't compare for that one reason.
4. **The mounts go around the rest the contract has, not code's.** The first real
   system writes no default in its parameters, so code's own rest is every first
   option. A default seen in the look (0055) then moves the contract's rest, and code
   is read a second time in the same run, around the new one. A look counts only where
   the mounts are those of the contract the run leaves (the check that already held
   this for widths, 0050, now holds it for the combinations too).
5. **Who gets a reach from the tool:** a contract that is not on disk yet, where the
   whole plan passes the limit. One whose mounts pass it only once the contract has its
   switches (the Avatar and the Heading on the first real system) at first read "cannot
   be read again", and a person had to write the reach. Since point 10 the run that
   writes such a contract gives it one.
6. **The compare had to get faster first.** With the reach in, the Button still did not
   finish in nine minutes. Two places asked every rule about every combination: the
   rules were unfolded, and settled, by asking each rule in turn for each field in each
   combination (the Button's contract has 1,153 rules), and the report gathered the
   facts that share a reason by copying the list for each one. Both now do the same
   work once per field and in place. What they answer is unchanged; every test from
   before holds as it was.

## What it cost

88 lines of source: 10,060 to 10,148 of 10,300. Eight tests, written first: the
combinations within reach, the plan of mounts and the reach that fits, the contract's
word, a whole sync that keeps a prop in code and one against a set that is there
already, the count the limit takes, and one in a real browser (a component of 8,192
mounts gets `"reach": 1`, its default is seen, and it reads with nothing left to
compare). 672 tests pass.

## What it showed on the first real system

Seven of the nine, each made new from code alone on 2026-12-09 with the built tool
(`~/ds-contracts-stage4/radix-reach/`, never committed). One system, and code only: the
kit was not read. "Differ" is 0 by the way these are made, since each contract was just
written from the code it is then held against. What the table shows is that each is now
read, turned into rules and read back the same, where before there was no look.

| Component | Mounts for all of it | Reach the tool gave | Combinations held | Match | Can't compare | Seconds |
|---|---|---|---|---|---|---|
| Button | 15,600 | 2 | 1,575 of 7,800 | 212,369 | 5,040 | 283 |
| IconButton | 15,600 | 2 | 1,575 of 7,800 | 212,364 | 5,045 | 314 |
| TextFieldRoot | 25,350 | 2 | 1,148 of 10,140 | 96,490 | 2 | 325 |
| Badge | 6,240 | 3 | 740 of 1,040 | 31,130 | 0 | 257 |
| Theme | 327,600 | 2 | 619 of 54,600 | 26,066 | 4 | 260 |
| CheckboxCardsRoot | 5,200 | 3 | 366 of 416 | 15,428 | 4 | 58 |
| CheckboxGroupRoot | 7,800 | 2 | 270 of 624 | 11,396 | 5 | 15 |

- The Button's 5,040 are named: 720 for a place in the flow neither side states, and
  1,440 each for a width, a left and a height in percent. None is "not rendered".
- The Button's contract has 1,153 rules. 276 name the color with the variant, 265 those
  two with a state, 200 the color with the radius.
- Twenty of the Button's parts are shown by a true/false prop, and are held where at
  most one other prop is away from rest (point 3 above).
- The Avatar and the Heading are not in the table: their mounts pass the limit only
  once their contract has its switches (point 5 above), so nothing gave them a reach.
- A person who wants more of the Button than two props together raises its reach by
  hand. Three together does not fit in 4,000 mounts there.

## What pairing with the kit changed

The same afternoon the owner said "Yes, pair them", and six of the seven were paired
with their sets in the kit, read only, as a person would under 0054 (the Theme has no
set). Three things were wrong, and each is fixed with a test first.

7. **The reach is counted in what code has.** As built that morning a prop kept in
   Figma counted as a step like any other. The kit's CheckboxGroup has 18 variants
   (three sizes, three variants, high contrast or not) and its contract reaches two
   props, so four of the 18 were beyond it, and the tool refused to write to the set.
   For the Button it was 496 of 720 variants. But the reach is there to limit what code
   is mounted in, and nothing is mounted for an option only Figma has. So such an
   option is no step away from rest: a set is held in every combination of what Figma
   alone has, and within reach in the props both have. What is left beyond reach is
   real: the kit's IconButton has three props code also has (loading, high contrast,
   variant), and with a reach of two 60 of its 720 variants are not held.
8. **A part that a true/false prop shows, where that prop is drawn as a variant.** Point
   3 held only for a plain true/false prop. Paired with the kit the Button's `loading`
   is a property of the set, and the spinner's 1,171,800 values were back as "not
   rendered this way": the part is read with the prop on, also in the combinations
   where it is off. Point 3 now holds for both.
9. **Settling the rules listed every condition there could be**, over all the props,
   before trying them. From code alone the Button has about 150,000. Paired with the
   kit's props it has 248 million for each field, and the comparison did not end in 15
   minutes. Conditions are now made from the combinations that are still wrong, a set
   of props at a time, and a write to a rule looks again only at the combinations that
   rule owns. The answers are the same, in the same order; every test from before
   holds as it was.

What the six read as against the kit (one system, one kit, 2026-12-09,
`~/ds-contracts-stage4/radix-reach-paired/`, never committed, nothing written to the
kit):

| Component | Combinations held | Differ | Match | Can't compare | Seconds |
|---|---|---|---|---|---|
| Button | 3,135 of 16,980 | 9,545 | 336,364 | 1,277,717 | 337 |
| IconButton | 2,800 of 16,920 | 7,361 | 326,369 | 751,110 | 245 |
| TextFieldRoot | 1,740 of 15,228 | 320 | 144,834 | 1,163 | 168 |
| Badge | 1,384 of 1,684 | 9,416 | 49,572 | 0 | 115 |
| CheckboxCardsRoot | 596 of 848 | 29 | 24,608 | 520 | 70 |
| CheckboxGroupRoot | 354 of 1,272 | 41 | 14,187 | 779 | 18 |

- **What can't be compared is named, and it is names.** Of the Button's 1,277,717:
  619,200 are 20 parts of code's that the set has no layer by that name for (`span`,
  `span-2` and so on), and 650,117 are combinations the set has no variant for (a
  focus state the kit does not draw, and states it draws for some combinations only).
- **What differs is names too.** Of the Button's 263 lines 105 are the root's fill:
  code's `{indigo-9}` against the kit's `{Colors-Accent-Accent-9}`, and tokens with
  alpha that the kit has as plain colors. Then an outline, a shadow where the kit has a
  border, and the sizes of the two defaults (code rests at size 2 and `solid`, the kit
  at 1 and `classic`).
- A read from Figma failed at first with Figma's own words, "Unable to establish
  connection to Figma after 10 seconds". The kit keeps each component on a page of its
  own, and Figma does not load a page of a file whose tab is in the background. With
  the tab in view the same read answered. It is in `CLAUDE.md`.

## What counting the first reading changed

10. **A new contract whose mounts pass the limit only with its switches gets its reach
    in the run that writes it.** A true/false prop that changes the look is drawn as a
    variant, and the tool knows which ones do only once it has read the look. Until
    then they are switched one at a time, which can fit where every combination of
    them does not. The run now asks again once the look is decided, gives the reach
    and reads code once more as far as that. Counted by values over the 24 components
    paired with the kit, "reading its look takes N mounts" was 69,836 of the 341,153
    values that could not be compared: the Avatar's and the Heading's whole look. Made
    afresh from code, the Avatar now has `"reach": 4` and 43,728 values that match,
    the Heading `"reach": 3` and 21,004. (A third of the Avatar's mounts do not
    render: it is given `asChild` with no child. That is the gap of components that
    need something around or in them, not this one.) 5 lines of source. A contract
    that is on disk already without a reach still says by name why it is not read.

## What it does not carry

- **A look that takes more props together than the contract reaches.** At reach 2 the
  Badge loses what color, variant and high contrast do together: 104 of its 160 rules.
  The report names the combinations, not the rules it never saw.
- **A set in Figma that has every combination** where the contract reaches only some:
  the tool makes none (point 1 above).
- **A changed default moves what is within reach.** Combinations come in and go out with
  it. Those that come in start as a new option's do.

## Not checked anywhere yet

- **In real Figma, nothing of the reach itself.** The plugin did not change, and no step
  of the live loop uses a reach. The loop was run with this build later the same day,
  with the owner's Figma in front, and passed 17 of 17 in 2 minutes 32 seconds: that
  holds that nothing from before broke, the faster compare included. It passed again,
  17 of 17 in 2 minutes 30 seconds, with the build that the pairing changed (points 7
  to 9).
- **A write to a set from a contract with a reach.** The six were read against the kit;
  nothing was written to it, and nothing may be.
- **A set drawn from a contract with a reach** (with what Figma need not have kept in
  code) is held by one test against the stand-in for Figma.

## What it leaves open

- **Sets with gaps in Figma** (point 1).
- **A part a true/false prop shows, in a set the tool draws:** where the contract does
  not hold it (point 3) its layer is still drawn, from what the rules say for it. That
  is a value nobody read. It can only happen in a combination at the very edge of the
  reach that Figma also has.
- **A changed default moves what is within reach**, also for a contract that has been
  agreed for long. Not tried.
- **The second read costs the time again** for a new contract whose defaults are seen
  (the Badge: 257 seconds, against 194 for all of it mounted once with no limit).
- **A token that a prop chooses**: the real cause on this system, named above.
- **A set with three or more props that code also has**, under a reach of two (the
  kit's IconButton): the variants beyond are counted and not held, and the tool writes
  nothing that would add to such a set.
- **A set in Figma with very many combinations of what Figma alone has**: they are all
  held now, so such a contract meets the limit of 6,000 combinations sooner.
