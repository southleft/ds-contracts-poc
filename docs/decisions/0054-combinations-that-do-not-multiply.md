# 0054. Combinations that do not multiply

Date: 2026-12-08, proposed by the agent. Built on 2026-12-09, on the owner's word that
morning to the question "Should I build what record 0054 proposes (a prop kept on one
side)?": "Yes, build it". The owner said yes to the proposal. The word in the contract
and the rules under "What was decided in building it" are the agent's, and are listed in
`docs/design.md` under "Calls the owner has not confirmed".

## What was seen

The first reading of a real system (Stage 4): Radix Themes from code, a community kit of
it from Figma, and 18 components of the two paired by hand. One system, read once. It is
not proof.

- **In code, every option multiplies.** The reader mounts every option of every prop,
  times every state, times each true/false prop. The Button takes 15,600 mounts, the
  Badge 6,240. The limit is 4,000. A `color` prop with 26 options and a `radius` prop
  with 5 are on most components.
- **The kit does not draw that product, and it does not draw `color` one way.** The
  Badge's set has `color` as a variant with 31 options (744 variants). The Button's set
  has 3 of them (accent, neutral, error; 1,152 variants with its 4 sizes, 6 variants and
  4 states). The Avatar and the Callout have 6. No set has `radius`: in the kit that is
  a setting of the theme, held in variables. And the sets have props code does not have
  (`fallback`, `value`, `status`, `focusRing`).
- **Paired, the two multiplied each other.** The contract in the middle takes every prop
  of both sides. The Avatar's five radii have no layer in Figma, and the set's three
  fallbacks have no prop in code, yet the look was laid out over all of them: 5 × 2 × 26
  × 2 × 9 × 3 = 14,040 combinations. The Heading came to 67,392. The comparison ran out
  of memory after twelve minutes.
- Of the 18 paired components, 8 were over what the comparison can hold.

## What the contract can say now

A prop can be kept on one side, and so can some of its options:

```json
{ "name": "radius", "type": { "enum": ["none", "small", "full"] }, "default": "none", "only": "code" },
{ "name": "fallback", "type": { "enum": ["image", "initials"] }, "default": "image", "only": "figma",
  "bindings": { "figma": { "kind": "VARIANT", "property": "fallback" } } },
{ "name": "size", "type": { "enum": ["1", "2", "3", "4"] }, "default": "2",
  "only": { "code": ["4"], "figma": ["1"] } }
```

- **`"only": "code"` or `"only": "figma"`:** the prop is that side's alone. Sync never
  adds it to the other side, takes no name for it there, and does not look for it
  there. It is said once, under Not carried.
- **`"only": { "code": [...], "figma": [...] }`:** those options are that side's alone.
  The prop itself is on both sides.
- **A side's combinations are the product of what that side has.** Code is compared with
  the contract over code's props and options, Figma over Figma's. Where a side lacks a
  prop, it shows the look with the prop at rest: at its default, or at its first option
  when it has none. The Avatar is 520 combinations for code and 648 for Figma, 4 of them
  the same: 1,164, not 14,040.
- A person writes the word. The tool never proposes it: which side a prop belongs on is
  knowledge of the system.

## What was decided in building it

1. **The option a prop rests at has to be on both sides.** A side that lacks the prop
   shows that option, so both must have it. A contract that keeps it on one side is
   refused, with the option.
2. **A rule holds where one side shows everything it names.** A rule that names what is
   kept in code together with what is kept in Figma holds in no combination, and the
   contract is refused with the rule.
3. **Two props, where one name means two things.** Code's `color` (26 colors) and the
   kit's `color` (accent, neutral, error) have no option in common. In the contract they
   are two props, one kept on each side, and the Figma one names the property it stands
   for. A property in Figma is never read as a prop the contract keeps in code.
4. **A combination nobody has a word on starts at rest.** Where only one side shows a
   combination, and neither it nor the contract says anything about a field there yet,
   the contract takes the value of the combination with that side's own props at rest.
   That is what its rules give anyway where the look was written before the prop was.
   Without it, the first look from code left such combinations rules that say "nothing
   here".
5. **The width a root is shown at** (0050) has two sides, the contract and Figma. In a
   combination Figma does not show it has one, and is no comparison: it is not counted.
6. **A true/false prop kept in code that changes the look** is laid out in every
   combination by the same word as before: `"bindings": { "figma": { "kind": "VARIANT" } }`.
   It names nothing in Figma there. The word is wrong for what it now also means, and
   was kept so that the format has one way to say it.
7. **A new component is not written** (`code.create`) from a contract that keeps a prop
   or an option in Figma. It is refused, in words. Its stylesheet would have to leave
   out the rules that hold only in Figma, and nothing does that yet.
8. **The limit stays**, counted as what is laid out: each side's combinations, less
   those both show. Over 6,000 the component is blocked, with each side's props.

## What it cost

One more thing came out while trying it: the words a report uses for a set of
combinations ("size=1", "6 of 18 combinations") were found by trying every condition
there is against every combination, for every line. With nine props that is 408,240
conditions. The condition is now read off what the combinations share, and the same
words come out: a test holds the new way against the old one. The Avatar's status took
226 seconds on the run before that change and 39 on the run after. The two runs were not
the same otherwise (one more property was paired in the second), so that is a sign and
not a measure.

## What it showed on the 18

Each paired contract was written as a person would under this record, by a script
outside the repo that plays that person: a prop only code has is kept in code, a
property only the set has is kept in Figma, a prop both have takes the set's labels.
Then `dsc status`, one at a time, nothing written.

- **All 18 were compared.** Before, 8 were refused or ran out of memory. In all: 36,366
  values differ, 1,412,796 match, 283,173 can't be compared. 15 minutes for the 18, the
  slowest (the Switch) 4 minutes and 2.9 GB.
- **The matches say little about the kit.** Each contract was made from code, so where
  only code shows a combination, code agrees with it by construction. That is most of
  the 1.4 million.
- **What differs is now the kit against the contract, by name**, where both show a
  combination or only Figma does: the Kbd's side padding is 6px in the contract and
  4.8px to 14px by size in the kit; its corners are 4.2px against the kit's variables.
  Every one is a conflict, since nothing was agreed before a first pairing.
- **No token agrees by name**, as before: `{gray-a3}` against `{Colors-Neutral-Neutral-1}`.
- 40,248 values are combinations the kit does not draw: a set does not hold every
  combination of its own properties.
- The Avatar and the Heading were compared with Figma alone: their looks in code take
  4,160 and 4,992 mounts.

## Checked in Figma

On 2026-12-09, with the owner's Figma in view, the live loop got a step for this and
passed it: a set drawn for a contract with one prop kept in code and one kept in Figma
has the second and nothing of the first, a second sync has nothing to write, and a
designer's change to a combination only Figma shows reaches the contract and gives code
no line. One small component on the fixture, in one file.

## What it leaves open

- **Defaults.** "At rest" is only as right as the default. The reader takes the first
  option where it finds no default, and this library keeps its defaults in a table
  beside each component. For `color` the true resting value is "left out", which is none
  of the 26 options: the contract has no word for that. So code at rest is compared in
  the first color of the list, and the kit in its accent.
- **The mount limit in code.** The Avatar is 520 combinations in code, and 4,160 mounts
  with its states and true/false props: over the limit of 4,000, so its look in code is
  not read. The Button is 26 colors × 6 variants × 5 states × its true/false props.
- **States.** A state is on both sides or on neither. The kit draws `hover` where code
  shows nothing of its own for it, and that still reads as a difference.
- **A prop the contract keeps on one side, where the other side has one of that name.**
  Nothing says so. In Figma it is read as a new property; in code it is left alone.
- **The default a kit marks.** A person can write the marked option as the default of a
  prop kept in Figma. Where the set's own default is another, that one fact is a
  conflict, and stays one while the kit is only read.
