# Stage 1 demo

Stage 1 ends when the owner has run this. It takes about fifteen minutes.

**What you will see.** Stage 1 carries the interface only: properties, options, defaults
and states. It draws nothing. The component sets it makes in Figma are rows of gray boxes
with the right properties. What a component looks like comes in a later stage.

**What has and has not been checked.** The CLI, the merge, the React reader and writer and
the bridge are covered by tests, with a stand-in for Figma. The plugin has run in Figma:
on 2026-12-05 `pnpm loop` passed all six steps against the file named in the fixture's
setup file, and the long way below was run once with the same results. That is one file
and four placeholder components; it is not proof for any other system. In the loop, the
changes a designer would make are sent through the plugin. In the long way they are made
in Figma's own panels. If a step fails, the output it prints is what is needed to fix it.

## Set up

This is already done on this machine. The file is a draft named "DS Contracts Stage 1",
its link is in [fixtures/ui/dsc.config.json](../fixtures/ui/dsc.config.json), and the
plugin is imported in the Figma desktop app, with "Hot reload plugin" turned on so a new
build restarts it. What is left to do each time:

1. Build, after any change to the code:

   ```bash
   pnpm build
   ```

2. Open "DS Contracts Stage 1" in the Figma desktop app, run **DS Contracts** from
   Plugins → Development, and leave its small window open. It shows the file's name and
   "Waiting for dsc."

Figma runs one plugin at a time in a file. Starting another plugin closes this one, so
run it again before the next command.

### Starting over with another file

1. Make an empty Figma design file for this, or pick one the tool may write to. It writes
   only to this file, on a page named "DS Contracts". The file should not already have
   components named Alert, Badge, Button or Toast: the tool never takes over a set just
   because of its name, so it would stop and ask you to pair them by hand. A file in a
   Starter team holds three pages at most, so it needs room for that one.
2. Put the file's link in [fixtures/ui/dsc.config.json](../fixtures/ui/dsc.config.json):

   ```json
   "figma": { "file": "https://www.figma.com/design/…", …
   ```

3. Build:

   ```bash
   pnpm install
   ```

   ```bash
   pnpm build
   ```

4. In the Figma desktop app, open that file. Then Plugins → Development → Import plugin
   from manifest…, and pick `packages/plugin/manifest.json`. Run **DS Contracts** from
   Plugins → Development and leave its small window open. It should show the file's name
   and "Waiting for dsc."

## The short way: let the loop run the six steps

```bash
pnpm loop
```

It makes a fresh copy of the fixture in `fixtures/ui/.loop`, runs the six steps below
through the plugin, and checks each one. Six lines that start with `ok` mean it worked.
A line that starts with `FAILED` is followed by what dsc printed. Running it again first
removes the component sets the last run of `pnpm loop` drew. In step 4 it adds the new option as a full
row of copies, where a person would duplicate one variant.

## The long way: do the steps by hand

```bash
pnpm loop --prepare
```

```bash
cd fixtures/ui/.loop
```

Every command below is run from that folder.

pnpm prints lines of its own around what dsc prints: two before it, and two after it when
dsc does not end with exit code 0 (`ELIFECYCLE Command failed with exit code 1.` and a
`WARN` about `node_modules`). Exit code 1 is not a crash. It means something differs or
waits on you, and the report says what. Add `-s` (`pnpm -s dsc status`) to hide pnpm's
lines.

### 1. Generate four contracts from React

```bash
pnpm dsc generate
```

Look at `contracts/button.contract.json`. It has the props Figma can show (`variant`,
`size`, `fullWidth`, `aria-label`, `children`) and the `disabled` state. `onClick` is not
in it; the report lists it under "Not carried".

### 2. Create the four component sets in Figma

```bash
pnpm dsc sync
```

This prints what it would do and writes nothing. Then:

```bash
pnpm dsc sync --apply
```

Figma now has Alert, Badge, Button and Toast on the "DS Contracts" page, as plain gray
placeholders with the right properties and variants. Button has 18 variants. Each
contract now names its set under `bindings.figma`.

```bash
pnpm dsc status
```

It should end with `4 components: all in agreement`.

### 3. Change React in a way Figma can show

In `src/Button/Button.tsx`, change the size line to:

```ts
size?: "sm" | "md" | "lg" | "xl";
```

```bash
pnpm dsc sync --apply
```

The contract's `size` gains `xl`, and Button in Figma gains six "Xl" variants, copies of
"Lg", below the others.

### 4. Change Figma

On the Button set in Figma:

- Rename the property "Size" to "Scale".
- Add an option: duplicate one variant whose State is "Default" and set its Scale to
  "Huge".
- Delete a state: delete every variant whose State is "Disabled".

```bash
pnpm dsc sync --apply
```

Expect:

- In the contract, `size` gains `huge`, and its Figma label is now "Scale". Its name and
  its code prop are still `size`: a rename in Figma changes only the Figma label.
- `Button.tsx` gains `"huge"` in the size type. The tool made that edit because the type
  check still passes with it.
- Figma is left as you made it, with one "Huge" variant. The tool does not draw the other
  combinations and does not list them as missing.
- The deleted state is not removed anywhere. It is listed under "Needs attention".

Now allow the deletion:

```bash
pnpm dsc sync --apply --allow-delete
```

The contract loses `disabled`. The code does not: removing the prop from the type alone
would break the component, so the tool undoes its own edit and tells you both places by
line number. Make that edit by hand in `Button.tsx`: take out `disabled?: boolean;`, the
`disabled = false,` default, and `disabled={disabled}` on the button. Then:

```bash
pnpm dsc sync --apply
```

It should end with `4 components: all in agreement`. Figma keeps a "State" property with
the single option "Default"; you left it there, so the tool leaves it.

### 5. Edit the contract by hand

In `contracts/button.contract.json`, under `variant`, change `"default": "primary"` to
`"default": "secondary"`.

```bash
pnpm dsc sync --apply
```

`Button.tsx` now says `variant = "secondary"`, and in Figma the Secondary variant has
traded places with the old default at the top left, which is how Figma picks the default.

### 6. Change React in a way Figma cannot show

In `Button.tsx`, add a prop `onHover?: () => void;` to the type, and a loop anywhere in
the function body, for example `for (const step of [1, 2, 3]) void step;`.

```bash
pnpm dsc status
```

Nothing differs. `onHover` appears under "Not carried", and the contract is untouched.

## Worth trying after that

- **A code edit the tool refuses, and taking it back.** In Figma, add an option "Lg" to
  Badge's Size, then sync. Badge keeps a lookup table per size, so adding `lg` to the type
  alone would not compile. The contract takes `lg`; the tool leaves `Badge.tsx` as it was
  and names both lines. Now delete the "Lg" variant in Figma again and sync: the contract
  gives `lg` up too, without `--allow-delete`, because it only had it from Figma.
- **The default variant in another state.** In the Button contract, change `"states": []`
  to `"states": ["hover"]` and sync: Figma gains a Hover copy of every variant. Now swap
  the places of the top-left variant and its Hover copy. `dsc status` still ends in
  agreement and lists the default variant under "Not carried"; sync leaves it there.
- **A conflict.** Change Button's default size in `Button.tsx` and, to something else, in
  the contract. Sync lists the conflict and writes nothing for `size` until they agree.
- **A nicer label.** First drag an instance of Button onto the page and set its Scale to
  "Md". Then, in the Button contract, under `size`, add `"values": { "md": "Medium" }`
  inside `bindings.figma`, and sync. The option is renamed in Figma, and the instance
  should now show "Medium".

## What has been seen in Figma, and what has not

Four things were planned as experiments in Figma. On the fixture's file:

1. A text property that no layer uses stays on the component (step 2: "Aria label"). Seen.
2. A copied variant adds its option to the set (step 3). Seen. Putting a copy's layer
   links back is not exercised, because the placeholders have no layers.
3. A rename made by the tool keeps instances intact. Not checked yet: "A nicer label"
   above is that check. A true/false property renamed by the tool kept its id.
4. The plugin reaches a command that started after it, with Figma behind the terminal
   (every step). Seen. If a command says the plugin did not connect within 20 seconds
   while its window is open, that is this one failing.

Also seen there: the default variant is the one at the top left; new sets are placed side
by side; a value Figma added and then removed leaves the contract again; a default variant
left in another state is reported and not moved back.

Seen once with the changes of step 4 made in Figma's own panels: a property renamed there
is read as a new label, not as one property removed and another added; one duplicated
variant given a new value is read as a new option; deleted variants are read as a removed
state.

Still open, and named in [design.md](design.md): anything with real layers, whether
instances survive a rename, and a true/false or text property renamed in Figma's own
panel.

## When it is done

Say what happened: which steps passed, and the output of any that did not. Stage 2 (the
look) does not start before that.

The owner accepted Stage 1 on 2026-12-05.

To clean up, delete the sets you made by hand in Figma, and delete `fixtures/ui/.loop`.
`pnpm loop --prepare` removes only the sets a run of `pnpm loop` drew itself, never one
you made in the copy.
