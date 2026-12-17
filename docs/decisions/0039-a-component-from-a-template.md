# 0039. A new component from a template

Date: 2026-12-06. The last piece of Stage 3 as `docs/design.md` plans it ("a new component
from a template"). The design says no more about it than those words, so this record
carries the whole design. The owner's coordinator set the terms, marked below as the
coordinator's. What is not marked is the agent's call, listed in `docs/design.md` under
"Calls the owner has not confirmed"; the coordinator read each before any code and let
it stand, some with terms of its own. The owner has not read this record: the piece sits
on top of the stack so that it can be dropped whole.

Until now a contract that named no component in code stayed that way. A set a designer
made could get a contract (`dsc generate --from figma`), and code got nothing.

## How it reads the owner's rules (the coordinator's terms)

- **Rule 1, one writer per side.** The one React writer gains "create". There is no
  second writer.
- **Rule 2, five commands.** No new command. It happens in `dsc sync`.
- **Rule 6, no second emitter.** React only.
- **Declared, never guessed.** The template is declared in the setup file.
- **It writes only files that do not exist**, only with `--apply`, only where the setup
  file says. A file that is there already is never overwritten: sync stops for that
  component and says so.

## Decision

**`dsc sync --apply` writes a React component for a contract that names none, from a
template the setup file declares. The file is kept only if it reads back as the
contract's interface.**

### When

- For a contract with no `bindings.code`, once the setup file has `code.create`. Without
  that key nothing changes: the contract is compared with Figma alone, as before.
- Without `--apply`, sync says which file it would write, and writes nothing. `dsc status`
  and `dsc check` say the same. Each ends with code 1: something waits.
- Not where the contract is blocked.
- It is the first thing sync does for that contract. From then on the run goes as for
  any component: what Figma or the contract has since changed reaches the new file by
  the writer's ordinary edits.

### The setup file

```json
"code": {
  "create": { "template": "component.template", "file": "src/{Name}/{Name}.tsx", "box": "div", "text": "span" }
}
```

- `template`: the template's file, from the setup file's folder. A template that is not
  there is a mistake in the setup file: every command stops with code 2 and the path.
- `file`: where a new component goes. `{Name}` is the component's name.
- `box` and `text`: the element a box part and a text part are written as.

All four are needed. The keys are checked like every other key of the setup file. Both
paths have to stay inside the setup file's folder. And `file` has to land where
`code.components` finds components: else the tool would write a file it never reads.
Either mistake stops every command before anything is written, with code 2, like any
other mistake in the setup file (the coordinator's term).

### The template

A text file with four places the writer fills. Everything else in it is the system's own:
its imports, how a component is declared and exported, its comments.

| Place | What the writer puts there |
|---|---|
| `{{Name}}` | The component's name |
| `{{props}}` | The members of the props type, one on a line |
| `{{params}}` | The props as the function takes them, each with its default |
| `{{markup}}` | The elements |

A place that fills several lines keeps the indent it stands at. Each place is filled once, from
the template alone: a place's name inside a contract's own text (a part's words, an
option, a default) is text and stays as it is. The template has no
loops and no conditions: it is not a language.

### What the writer makes

- **The name.** The contract's name as one word, each word capitalized ("Trial card"
  gives `TrialCard`). It is the export's name too. A name that gives no valid identifier
  that way ("2 up"): the component is not written, and sync says so. The tool makes no
  guess at a repair (the coordinator's term).
- **The props.** Every prop of the contract, under the name code knows it by. An enum is
  the union of its options, a true/false prop is `boolean`, a text is `string`. Each is
  optional and has the contract's default, so the component reads back with the same
  props, options and defaults. A name that is no identifier (`aria-label`) is quoted in
  the type and taken under another name in the function.
- **The disabled state.** Where the contract has the state `disabled`, the prop the
  setup file declares for it (`code.disabledProp`) is written, true/false, default
  false. That is how the reader knows the state. The other states (hover, a press, the
  focus ring) are in code only as styles.
- **The elements.** One element for each part, nested as the contract's anatomy: a box
  is the element `box` names, a text the one `text` names. A text shows its prop, or its
  own words. A part that a true/false prop shows is written only when the prop is true.
- **The props on the root.** Each enum and true/false prop is put on the root element as
  `data-<prop>`, the prop's name in kebab-case (`fullWidth` is `data-full-width`). So no
  prop is left unused, and a stylesheet can tell the combinations apart by them. The
  other choice was a class for each option, which needs a stylesheet to be there.
- **A mark on every element.** Each element carries `data-scope`, the component's name,
  and `data-part`, its part's name. That is how the tool finds a part's element again.
  It names no tag, so a person can change a tag and the part is still found. And it
  names the component, so an element of another component is never taken for the part,
  also one nested inside. (The coordinator asked for both; the two attributes are the
  agent's choice of how. They need no stylesheet.)
- **No class names and no stylesheet.** The look is a piece of its own, with a record of
  its own (0040), so that this one stands without it.

### Proved before it is kept

The writer does with a new file what it does with every edit: write it, load the project
again, and check. The file is made with the flag that fails where a file exists, so
nothing that is there can be written over, also when two runs race. It is kept only if

- the project's type check has no new error, and
- the one React reader reads back from it exactly the contract's props, options and
  defaults, and the disabled state where the contract has it.

Otherwise the file is taken away again, in the same step, and sync says what did not
hold. The same goes for anything that throws once the file is there. A write that fails
is said with the error as it came; only a file that is there is said as "is there
already". Once a contract that names the file is written, the file stays. Taking away a file the tool wrote a moment before is not overwriting: nothing of a
person's was there. Only what this run made is taken away: the file, and a folder it
made for it where that is then empty. A file that a run left behind because it died in
between is named by the next run, with what to do about it: it is there, and the
contract does not name it. (The three terms of this paragraph and the one before are
the coordinator's.)

**Kept only with a contract that names it** (the coordinator's term, 2026-12-06). The
file is written before Figma is read and before the merge is checked, and either can
stop the contract: its set is gone, it is bound to another file, it would not be valid
after the merge. A review found that the file then stayed, with no contract naming it.
Now a run takes the file away again wherever the contract was not written with the
file's name, also when the run throws, and the line that says why the contract stopped
says so. Only a run that is cut short can leave a file.

**No component from a contract that says nothing of its parts** (the coordinator's
term, 2026-12-06). A review found that such a contract got a component of one empty
element, and that the contract then took its parts from that file and not from its
set's layers. Now nothing is written for it, and the report says what comes first: the
run takes the parts from its set in Figma where it has one, and the next run writes the
component; with no set, a person writes the parts.

**No text from a contract or from Figma ends an attribute or a string in the file** (the
coordinator's term, 2026-12-06). A review found that a part's name was written as it
is into `data-part="..."`, so a name with a `"` in it became code. Two things, because
one without the other is not enough:

- **Checked where contracts are checked:** a part's name is letters, digits, `_` and
  `-`. A contract with any other is not read.
- **Quoted where it is written:** a name that is not such a name is written as a string
  in braces, which nothing in it can end.

A prop's name is an identifier or a quoted string, an option, a default and a text are
quoted strings, and the component's name is checked when the file is drafted, all as
before.

### What the contract takes

In the same run: `bindings.code` with the file and the export, and for each part where it
is found in code: `bindings.code.selector`, written `[data-scope="TrialCard"][data-part="label"]`.
The writer knows these, because it wrote the elements.

### What the report says

- Before the write, under "Needs attention":
  `Code has no component for it yet. dsc sync --apply writes src/TrialCard/TrialCard.tsx from component.template.`
- After it: `wrote src/TrialCard/TrialCard.tsx: a new component, from component.template. Its boxes are <div> and its texts <span>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.`
  That it says once, when the file is made (the coordinator's term).
- Where the file is there already:
  `src/TrialCard/TrialCard.tsx is there already, and the contract does not name it. Nothing is written over it. If that file is this component, name it in the contract, under "bindings": "code": { "file": "src/TrialCard/TrialCard.tsx", "export": "TrialCard" }. If it is something else, move it. If a run of dsc that was cut short left it, delete it.`
  That is under "Needs attention". That component is not written, the run goes on with
  the others, and it ends with code 1 (the coordinator's term).

### After the write

The component is a component like any other: the tool reads it, and edits its props type
and its defaults as it does elsewhere. It never writes the file again.

Its look is the browser's own, since nothing styles it. So every value of the look that
the contract has is a `By hand` line for code, and `dsc status` ends with code 1 until a
person has written the styles, or until the next record's piece has.

## Outside the decision

- **A drawing (an inline SVG) and a picture.** No element is written for such a part. It
  is named, by part, with the mark a person gives the element they add. The contract
  finds the part by that mark like any other, so until then nothing in code is taken
  for it and its values read can't compare.
- **The right element.** A button is written as the element `box` names. The tool does
  not know that a set is a button. A person changes the tag afterwards; no selector
  names a tag, so nothing else has to follow.
- **Events and children.** A contract carries no functions and no slot, so the component
  takes none. A person adds them.
- **One template for a system.** A system with two kinds of component files picks one,
  and a person changes the other kind's files after they are written.
- **A component for a contract that already names one in code** is never written, also
  when the file is gone: that reads as today, as a component that could not be read.

## Changing it

A new numbered record in this folder.
