# 0036. Paste and Copy in the plugin's window

Date: 2026-12-06. A piece of Stage 3 as `docs/design.md` plans it ("The plugin gains Paste
and Copy"). Built by the agent on the word of the owner's coordinator, who confirmed the
reading and answered three questions. The answers are below, marked as the coordinator's.
What is not marked is the agent's call, and is listed in `docs/design.md` under "Calls the
owner has not confirmed".

Until now the plugin did only what the CLI asked. A designer with no repo at hand could
not get a set's contract out of Figma, or a set out of a contract.

## Decision

**The plugin's window gets a text box and two buttons.**

### Copy

- **For the component set that is selected in Figma** (the set itself, or anything in
  it), the plugin makes the contract `generate --from figma` would make and puts it on
  the clipboard, as JSON. Both are `evaluate` with the parts proposed from the layers
  ([0035](0035-generate-from-figma.md)). Copy runs it in `contractOf`; the command runs
  it in the rounds it shares with sync. So there are two short loops around one
  function, and a test holds that they come out the same, byte for byte, given the same
  id and names.
- **It changes nothing in the file.**
- **The plugin has no setup file** (the coordinator's answer 2). So the contract's id
  comes from the set's name alone, with no prefix. Names cross as the set was last
  written under (see "The names a set is drawn under"), and for a set nothing was
  written to, as the tool's default says: labels in sentence case, a state property
  named "State" that rests at "Default". The window says which, in plain words, so that
  nobody takes a copied contract for the one `generate --from figma` would write in
  their repo.
- The contract is also left in the text box, for where the clipboard cannot be written.

### Paste

- **A person pastes a contract's JSON into the box and presses a button.** The plugin
  makes the set from the contract alone and draws it, on the page that is open.
- **Which set.** A set the contract is bound to, where that set is in this file. Else a
  set on the open page that carries the tool's mark for this contract: one an earlier
  Paste or sync made for it. Either is brought in line with the contract. Else a new set
  is made. Where the page already has a set with the contract's name that is not the
  tool's for this contract, nothing is drawn: the tool never takes a set by its name.
- **More than one set on the page with the tool's mark for the contract.** Figma copies
  the mark when a designer duplicates a set. Tried on 2026-12-06 with a set Paste made
  and a duplicate of it: Paste drew on the one that came first on the page and said
  nothing of the other. So: where the contract is bound to neither, and the open page
  has more than one set marked for it, **Paste draws nothing and says how many there
  are** (the coordinator's outcome). It never takes the first it finds. The way on is
  to delete one, or to bind the contract to the one that is meant: Copy on that set
  gives its node, under `bindings.figma`.
- **A bound set on another page than the one that is open** (the coordinator asked
  that no second set is drawn without saying so; what happens instead is the agent's
  call). Paste goes to the set's page, brings that set in line there, and says in the
  window that it went there. No second set is made. The other choice was to draw
  nothing and name the page, which makes the person go there and press again for the
  same result.
- **Paste refuses unless every token the contract names has a variable in the file**
  (the coordinator's answer 1). A contract names tokens, and only code knows what they
  are worth. Without code, a token can only be drawn through a variable the file has.
  Where one is missing, nothing is drawn, and the window lists the missing tokens. No
  drawing with holes: a set drawn half would read back as values nobody chose, and the
  next sync would take them for a designer's changes.
- **A picture is like a token.** A contract names a picture by the hash of its bytes
  and does not carry it. Where the file does not have a picture the contract shows,
  nothing is drawn, and the window names it. (A drawing from an SVG is in the contract
  as its markup, so it is drawn.)
- **What a token is worth is taken from its variable**, in its collection's first mode,
  so a layer gets the value and the binding, as it does from code. A number variable is
  pixels, but for a font weight, and for an opacity, which Figma counts from 0 to 100.
- **The contract is the whole of it.** A contract leaves out what is at rest, and here
  no last agreed copy says which fields it holds. So it holds them all: what it does
  not speak of is drawn at rest. Where the set differs from the contract, the contract
  counts, and nothing is taken from Figma. What the set has that a contract cannot
  speak of at all (another property, a layer with no part) is left alone.
- **A contract that is not valid is not drawn**, and the window gives the first reasons.
  Nor is one with no props or states that Figma can show: no component is made without
  one, as in sync.
- **Nothing is written back.** The contract in the box is not changed, and nothing goes
  to a repo. The set carries the tool's mark for the contract's id.
- **Afterwards the set is selected and brought into view**, where it is on the open
  page, so the person sees what the answer in the window is about.

What Paste may do is decided in core (`pasteRound`): whether it refuses, and the
operations of each round. The plugin supplies what the file has and carries the
operations out, as it does for the CLI. So the stand-in can test it.

### The names a set is drawn under

A system's setup file says how names cross: the case of labels, the name of the state
property and where it rests, the prop that disables. The plugin has no setup file. A
contract made under one way of naming and pasted under another reads the set's options
as other options, and adds its own beside them. Pasting a repo's contract onto its own
bound set is the main use of Paste, so that must not happen (the coordinator,
2026-12-06: "Paste never adds options to a set because it does not know the names the
set was drawn under. Either it knows them or it draws nothing and says why.").

- **The names are kept with the set.** Whenever sync writes to a set, the plugin notes
  on the set the names the setup file declares (a tenth note, `dsc-names`). Paste notes
  the names it drew under. A set that is copied in Figma takes the note along, and it
  holds for the copy too.
- **Copy and Paste use a set's own names** where it has the note.
- **A new set** is drawn under the defaults, and the window says so.
- **A set with no note** (nothing was ever written to it by sync or Paste) is not
  known. Paste then changes only its look, under the defaults. Where the contract
  would change the set's properties, variants or options under the defaults, Paste
  draws nothing and says why. `dsc sync` is the way for such a set, and after a sync
  wrote to it, Paste knows its names. (The agent's call. The other choice was to refuse
  every set with no note, also where the defaults fit.)
- **Reading leaves no note.** `generate --from figma`, `status` and a sync with nothing
  to write only read, so they write no note either (confirmed by the coordinator: a
  read stays a read).
- **The note is checked against the set before Paste adds anything.** The note says how
  names cross, not what each label is, and a designer may rename a property or an
  option after it was written. Sync tells a rename from a new option by the last agreed
  copy, which Paste does not have. Tried on 2026-12-06: with "Size" renamed to "Scale"
  on a noted set, Paste of the set's own contract added a second property "Size", and
  90 variants became 270. So: **Paste adds a property or an option to a set only where
  the contract knows every property and option the set has**, under the set's names.
  Where the set has one the contract has no name for, what the contract would add may
  be that same thing under its old name. Paste then draws nothing, names both, and
  points to `dsc sync`. (The rule is the agent's. The other choice was to guess a
  rename from the options two properties share, which is a guess.)

### In the live loop

The trial found a bug the stand-in could not show, so Paste and Copy get a step in
`pnpm loop` (the coordinator, 2026-12-06). The loop plays the designer who presses the
buttons, as it plays the designer's other changes. For that the bridge carries one more
message, `press`: which button, and for Copy the set to select first, for Paste the
text in the box. The plugin answers with what the window would say, and for Copy the
contract. It runs the same code the buttons run. Only the buttons' own wiring in the
window (the click, the box, the clipboard) is then left to a person.

## With it: the placeholder

The plugin makes a new variant as a gray placeholder with round corners, to show that
nothing is drawn yet. From code every field is written, so none of that stayed. From a
contract alone, with no last agreed copy, the gray and the corners stayed where the
contract was silent, and sync then took them into the contract as values nobody chose.
The first Paste of the Alert showed it: square corners came out 6 round.

**The plugin now takes its placeholder's gray and its corners away before it draws a
variant.** The note `dsc-pending` says "blank" on a placeholder and "1" on a copy of a
drawn variant, which has no placeholder look to lose.

The stand-in's placeholder is now value for value what the plugin read back for one on
2026-12-06: no auto layout, a gray fill, corners of 6, border weights of 1 with no
border to show them, and everything else at rest. Two tests read every field that has a
resting value, on every part: after a Paste of a contract that says nothing (Paste
writes each resting value outright, so there the placeholder does not matter), and
after a sync of a contract that names no code (sync writes only what the contract says,
so there the placeholder decides).

## Outside the decision

- **Other things Figma cannot be made to do** (a font the file does not have, an italic
  the family lacks) do not stop Paste. The set is drawn, and the window lists them, as
  sync does under "Needs attention". Only a missing variable or picture stops it.
- **A write that stops halfway** leaves what it had done. The window says that the set
  is not drawn in full.
- **The clipboard** is written from the window, since a plugin's own code has none.
- **The window's own wiring** was tried by hand on 2026-12-06, by driving it through
  the Mac's accessibility (the coordinator's answer 3: pressing a button in this
  project's own plugin window is writing through the project's plugin).
- **A set the tool marked for this contract on another page than the open one** is not
  looked for: a contract that is not bound is drawn on the open page. Looking through
  every page means loading every page of the file.

## Changing it

A new numbered record in this folder.
