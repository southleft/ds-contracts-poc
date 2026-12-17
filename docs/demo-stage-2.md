# Stage 2 demo

Stage 2 ends when the owner has run this. It takes about fifteen minutes.

**What you will see.** The four fixture components drawn in Figma the way they look in
React: colors, spacing, corners and type, for every variant and state, bound to variables.
No gray boxes. Then one change on each side (a style in code, a corner in Figma, a value in
the contract) reaches the other two. A change that starts in Figma or in the contract reaches
code as a "By hand" line that you carry out in the CSS yourself: the tool never edits styles.

**Since Stage 3** a contract carries more: where items sit, sizes, each border side and
corner, shadows, opacity, and more of a text (records 0002 to 0008 in
[decisions](decisions)), and since the climb an outline, drawings, what a stylesheet puts
before or after an element, and where a part stands when it is out of the flow (0009 to
0018). A contract leaves out what is at rest (`0px`, `none`, `auto`), and writes a short
object on one line (0019), so a file looks shorter than this page shows. So the contracts are longer than this page shows, and where it
says `border-radius` of a contract, read the four corner fields
(`border-top-left-radius` and so on). A line for code still says `border-radius` when all
four corners change the same way. Steps 1 and 5 below were brought in line.

The Button also has more variants than this page counts: it has a focus ring, so
"Focus visible" is a fifth state (record 0011), and "Full width" is a variant property with
two options (record 0012). That makes 90 where this page says 36, and "2 more properties"
where it says 3. A combination is told with `fullWidth=false` or `fullWidth=true` in it.

**What has and has not been checked.** The look is covered by tests, with a stand-in for
Figma. In Figma itself: on 2026-12-06 `pnpm loop` passed all eight steps against the file
named in the fixture's setup file, and the long way below was run once from the command
line with the results it describes. On 2026-12-06 step 4 and the layer rename under "Worth
trying" were also done by hand in Figma's own panels, with the results written below. The
conflict under "Worth trying" was only run with the Figma change sent through the plugin.
All of it is one file, four components and Chrome on this Mac. It is not proof for any other system.

## Set up

This is already done on this machine: the file is "DS Contracts Stage 1", its link is in
[fixtures/ui/dsc.config.json](../fixtures/ui/dsc.config.json), the plugin is imported in
the Figma desktop app with "Hot reload plugin" on, and Chrome is installed. The tool
renders the components in Chrome to see how they look; no window opens. What is left to do
each time:

1. Build, after any change to the code:

   ```bash
   pnpm build
   ```

2. Open "DS Contracts Stage 1" in the Figma desktop app, go to the page "DS Contracts",
   run **DS Contracts** from Plugins → Development, and leave its small window open. It
   shows the file's name and "Waiting for dsc."

Starting over with another file is described in [demo-stage-1.md](demo-stage-1.md). For
Stage 2 the setup file also names the variable collection new variables go into
(`"collection": "Tokens"`).

## The short way: let the loop run its steps

```bash
pnpm loop
```

It first removes the component sets its last run drew itself, makes a fresh copy of the fixture
in `fixtures/ui/.loop`, runs its steps through the plugin and checks each one. Twelve
lines that start with `ok` mean it worked; it takes a little over a minute and a half. (Eight are
the steps of this demo. The ninth came with the climb: a set drawn with short words and
then given long ones ends as wide as one drawn with the long words from the start. The
last three came with Stage 3: a conflict between code and Figma is settled
for the side `--prefer` names, `generate --from figma` writes the contracts again
from the sets alone, and the two buttons in the plugin's window, Paste and Copy, draw
a set from a contract alone and read it back.) A line that starts with
`FAILED` is followed by what went wrong: what dsc printed when a dsc command ended badly,
otherwise one sentence naming the check that failed. Afterwards the page "DS Contracts" holds the four
sets as the loop left them.

## The long way: do the steps by hand

```bash
pnpm loop --prepare
```

```bash
cd fixtures/ui/.loop
```

Every `dsc` command below is run from that folder. `pnpm loop` and `pnpm loop --prepare`
run only from the repository root. The first command removed the sets the last run of
`pnpm loop` drew from Figma; the variables stay. Sets you made in the copy by hand in an
earlier demo are not removed: delete those in Figma first.

pnpm prints lines of its own around what dsc prints. Exit code 1 is not a crash: it means
something differs or waits on you, and the report says what. Add `-s`
(`pnpm -s dsc status`) to hide pnpm's lines.

### 1. Generate four contracts from React

```bash
pnpm dsc generate
```

Open `contracts/button.contract.json`. New in Stage 2:

- `states` now has `hover` and `active` next to `disabled`. The tool saw that the button
  changes under them. `focus-visible` is not there: the focus ring is an outline, which
  the look does not carry.
- `anatomy` has the button's two parts, `root` and the text `children`, each with its
  styles. Most values are tokens, such as `"gap": "{space-2}"`.
- `when` has eleven rules: what `size`, `variant` and the states change.

The report's "Not carried" lists what the tool saw and does not carry, such as
`root: outline is not carried (solid)` for the Button's focus ring.

### 2. Draw the four component sets in Figma

```bash
pnpm dsc sync
```

This prints what it would do and writes nothing. For Button:

```
Figma: create the component set "Button": 36 variants, 3 more properties
Figma: then draw the look of the new variants
```

In a Figma file that does not have the variables yet, it also lists each variable it
would make. It ends with code 1, because there is something to do.

```bash
pnpm dsc sync --apply
```

Now look at the page "DS Contracts". Alert, Badge, Button and Toast sit in a row, drawn:
blue, white and plain buttons in three sizes and four states, badges and alerts in their
tones, toasts with a title, a description, an action and a close button. Click one Button
variant (a blue or a white one) and look at the Design panel: its fill, paddings and corner
radius are bound to variables named like the tokens, and its text comes from the "Children"
property. A plain button at rest has no fill, so only its paddings and corner radius are
bound.

```bash
pnpm dsc status
```

It should end with `4 components: all in agreement`.

### 3. Change a style in React

In `src/Button/Button.module.css`, under `.md`, change the padding to:

```css
  padding: var(--space-2) var(--space-6);
```

```bash
pnpm dsc sync --apply
```

It writes the contract and says `Figma: draw or change the look of 12 variants`. In the
contract, `padding-right` and `padding-left` of `root` are now `{space-6}`. In Figma the
medium buttons are wider.

### 4. Change the look in Figma

In Figma, click the name of the Badge set, press Enter to select its ten variants, and find
the corner radius in the Design panel. It is bound to a variable, so first click the
detach icon at the right end of the field, then type 6 and press Enter. (Typed into the
bound field, 6 makes Figma pick its variable `space-6`, which is 24px; the report then
says `{space-6}` instead of `6px`.)

```bash
pnpm dsc sync --apply
```

The contract takes it: the four corner radii of the Badge's `root` are now `6px`. Since
0088 code follows by itself, because the Badge's stylesheet is its own and a render
proves the change. The report says, under "Written":

```
src/Badge/Badge.module.css: now uses 6px in place of --radius-full (line 5)
```

and it should end with `4 components: all in agreement`. (When Stage 2 was accepted,
code was not edited: the report had a `By hand` line, the command ended with code 1, and
you made the change in the stylesheet yourself.)

### 5. Edit the contract by hand

In `contracts/button.contract.json`, under `anatomy`, `root`, `styles`, change
`"{radius-md}"` to `"{radius-full}"` on each of the four lines from
`"border-top-left-radius"` to `"border-bottom-left-radius"`.

```bash
pnpm dsc sync --apply
```

It says `Figma: draw or change the look of 36 variants`, and every button in Figma is now
a pill. Since Stage 3 it also says
`src/Button/Button.module.css: now uses --radius-full in place of --radius-md`: the
change is one token for another, sync tried it in the stylesheet, and a render showed
that the corners then are what the contract asks and nothing else moved. So there is
nothing to do by hand here, and it ends with `4 components: all in agreement`. (A change
to a plain value, as in step 4, stays a line for a person.)

### 6. The check for CI

```bash
pnpm dsc check
```

It compares code with the contracts only, without Figma, and should end with
`4 components: all in agreement (contracts and code only)`.

## Worth trying after that

- **Rename a layer in Figma.** In one Button variant, rename the layer `children` to
  "Label", then run `pnpm dsc status`. It should still end in agreement, and a later sync
  should not draw a second text. The tool finds the layer by a mark it left on it. Done
  by hand once, in the layers panel: status stayed in agreement and sync wrote nothing.
- **A new option with its own styles.** In `src/Button/Button.tsx` add `"xl"` to the size
  type, and in `Button.module.css` add a `.xl` rule with its own padding. After
  `pnpm dsc sync --apply` the contract has a rule for `size=xl`, and Figma has twelve drawn
  "Xl" variants below the others. The loop does this in its step 4.
- **A conflict.** Change one value two ways. In `contracts/button.contract.json` set
  `"gap"` of `root` to `"{space-1}"`, and in Figma select the Button set's variants and set
  the gap between items to 12 (detach the variable first, as in step 4).
  `pnpm dsc sync --apply` then says, under "Needs attention":
  `gap of root: the contract has "{space-1}", code has "{space-2}", Figma has "12px".
  Conflict: changed in the contract and Figma in different ways (last agreed:
  "{space-2}"). Nothing is written for it until they agree.` To settle it, give the
  contract Figma's value (`"12px"`), or put Figma back on the variable `space-2` (undo, or
  apply the variable again; typing 8 is not enough), or, since Stage 3, run
  `pnpm dsc sync --apply --prefer figma` (or `--prefer contract`). Code then gets its line to do by hand,
  as in step 4. This was run once with the Figma change sent through the plugin.
- **No browser.** In `dsc.config.json` add `"browser": "/nope"` under `code`, then run
  `pnpm dsc check`. Each component says
  `How it looks in code was not read: there is no browser at /nope.` and the command ends
  with code 1. Take the line out again.
- **Everything from Stage 1 still works**, now with the look going along: rename a
  property in Figma, delete a state (its rules leave the contract with it, once
  `--allow-delete` is given), change a default.

## What has been seen in Figma, and what has not

Seen on the fixture's file, in the loop and in the long way:

- New sets are drawn in full, with auto layout, fills, borders, corner radii, and the
  size, line height, weight and color of each text in the font the tokens name (Inter), and
  they sit side by side without covering each other.
- Variables: the token variables in the file were made by the tool, in the collection
  "Tokens". Later runs bind to them instead of making them again.
- A change in code, in the contract and in Figma each reach the other sides as described
  above, and status then ends in agreement. A second sync right after the first draw
  writes nothing.
- A new option made by the tool is drawn; a rename and a deleted state in Figma keep the
  look in step.

Not seen yet, and named in [design.md](design.md):

- Stage 2 changes made by a person in Figma's own panels, other than the corner radius
  in step 4 and one layer rename. Whether a layer keeps its mark when it is copied or
  regrouped there.
- Making variables in a second file, or in a file with more than one mode.
- Instances of the drawn sets.
- Any browser other than Chrome on this Mac, and any machine other than this one.

## When it is done

Say what happened: which steps passed, and the output of any that did not. Stage 3 does
not start before that.

To clean up, delete the sets you made by hand in Figma, then delete
`fixtures/ui/.loop`. `pnpm loop --prepare` removes only the sets a run of `pnpm loop`
drew itself, never one you made in the copy. The variables the tool made stay in
the file; delete the collection "Tokens" by hand if you want them gone.
