# Stage 3 demo

Stage 3 ends when the owner has run this, and Stage 4 does not start before that
(`CLAUDE.md`, rule 7). Record [0051](decisions/0051-the-stage-is-ours-to-evaluate.md)
reads your words of 2026-12-07 as handing this demo and its evaluation to the agents. On
2026-12-08, asked about that record, you said the calls are the agent's to make. So the
agent runs this page itself and says what it found. It stays written to you: run any of
it whenever you want to see it.

**What you will see.** Six things.

- **More of the look.** A drawn set now carries where items sit, sizes, each border side
  and corner, shadows, opacity, more of a text, an outline, drawings, what a stylesheet
  puts before or after an element, parts out of the flow, which part lies over which,
  clipping, gradients, pictures, a grid of one row or one column, border colors by side
  and dashes, words with elements in them, and a part that is not displayed. Each is a
  record in [decisions](decisions), 0002 to 0033 and 0043 to 0047.
- **The Figma-first half.** `dsc sync --prefer` settles a conflict for one side (0034).
  `dsc generate --from figma` writes a contract from a set alone (0035). The plugin's
  window has Copy and Paste (0036). `dsc sync` changes one token for another in a CSS
  Module where a render proves the swap (0037). A key the setup file does not know stops
  the command.
- **The same components styled another way.** The four fixture components again, styled
  with Tailwind's classes, give the same facts (0038).
- **A component that fills, at one width on both sides.** The Alert, the Toast and the
  full-width Button are drawn in Figma at the width the setup file declares (`code.width`,
  320px in the fixture) and rendered in code at the same width. The contract holds it as
  the root's `shown-width`. Resize the variants in Figma and the width reaches the
  contract, and code is rendered at it and checked there: a component that cannot be
  that wide is named, and the run ends with code 1 (0050). It is on top of the stack, so that it can be dropped.
- **A new component from a template.** A set a designer made gets a contract from Figma,
  and `dsc sync --apply` writes a React component for it from the system's template
  (0039), and its stylesheet from the contract (0040, a part's hug and fill in 0041,
  the rest of the look in 0042). The component comes from the contract as the run leaves
  it: Figma is read before any code file is made (0048). You have not read those
  records: these pieces are late in the stack, so that they can be dropped if you read
  your rules 1 and 6 differently. The stylesheet goes beyond the design's words.
- **What five review rounds changed.** The stack was read five times and each fault
  fixed with its test. Two things you may notice in a report. It says first when the
  machine does not have a font the code names (the fixtures ship their font, Inter, so
  you will not see that line on any machine). And what the look has no field for is named under `Not carried`. Behind
  both is a table of ordinary CSS, 169 small cases read in a real browser (0049,
  `packages/cli/test/cases.test.ts`).

**What has and has not been checked.** Everything here is covered by tests, with a
stand-in for Figma. In Figma itself: on 2026-12-07, at the top of the stack, `pnpm loop`
passed its fifteen steps (sixteen since, with the step for a declared width) against the file named in the fixture's setup file, and the
long way below was walked once more, every command in this page's order, with the
results it describes. Every line the steps below quote was held against what the tool
printed then; the lines under "Not built" are from the day they name. Steps 5 and 6 of the long way, and the Paste that starts step 8, were run
through the code behind the plugin window's two buttons, not by clicking them.

What the loop shows of the rule that code is rendered again at the width the contract
ends with, all of it in its step 16. Nothing the tool reads of these four components
changes between 320 px and the page's width, so the step uses two widths that do change
something. At 100, in a run that writes nothing, the Alert's title breaks into two lines:
a render that was not made again fails that check. At 400 with a largest width in the
Alert's CSS, in a run that writes nothing, the Alert is not as wide as its box: a render
that was not made again fails that check too, and so does a comparison that passes any
width. Each was seen to fail on 2026-12-07, with that fault put into a copy of the tool.
At the 400 the step ends with, in the run that writes, the loop cannot tell whether code
was rendered again. That `generate` renders again at the declared width before it writes
it is held by tests (`packages/cli/test/look.test.ts` and the W rows of the browser
table), not live.

**Checked again on 2026-12-08, by the agent** (record 0051). `pnpm loop` passed its
sixteen steps in 2 minutes 42 seconds with the Figma window in front, after failing at
step 2 with Chrome in front of it. Then, on a fresh copy, `generate` and `sync --apply`
ended with `4 components: all in agreement`, and the four sets were looked at beside the
browser at life size, as pictures of the sets from Figma's server and of a trial page
from Chrome: every variant of the Alert, the Badge and the Toast, and the Button at rest
and disabled in its three variants, three sizes and both widths. This was the first look
since the fixtures ship their font and a width is declared. Laid over each other, the
Alert and the Toast differ in the edges of letters and in nothing a person would call
different; the Toast's action stands about a pixel further left in Figma. Each Button
that hugs is one pixel wider in Figma (91 to 90, 107 to 106, 83 to 82), which is the
text box rounded up. A primary Button's gradient is the same color at both ends to
within one step of 255. Letters look heavier in the browser; with Chrome's font smoothing
switched off in the trial page they look as Figma's do, so it is how the Mac draws
letters and not the weight. Steps 4 and 7 of the long way were run and gave what they
say. Not done that day: the rest of the long way by hand (the loop plays the same
through the plugin), the Button's hover, active and focus beside the browser, the Alert
with its true/false property on, the Chip and "Alert Two", and anything in Figma's own
panels.

**Looked at, once, on 2026-12-07.** After that walk the four sets were looked at next
to the browser's rendering of the same combinations, as pictures of single nodes from
Figma's own desktop server and pictures of a trial page from Chrome. No picture is kept.
Every variant of the Alert, the Badge and the Toast, all ninety of the Button in one
picture and twelve of them alone, the Chip and "Alert Two" of step 8 beside the
components the tool wrote for them, and a copy of the Alert with its true/false
property on. At 100 percent nothing a person would call different was seen in what
both sides show, but for widths, and letters that look a little heavier in the browser.
The widths were called "about a pixel" then. Measured later that day, texts were up to
4 px wider in Figma (the Toast) and half a pixel narrower (the Badge): Figma draws Inter
from a copy of its own, Chrome drew it from the Mac's, and Figma rounds each text box up
to a whole pixel. The fixtures ship their font since. Measured again with it, the
fixture's nine texts that hug are each the browser's width rounded up in Figma, the
Badge's less the spacing after its last letter. That is what was measured, not a rule:
the design's limits name where it does not hold (a long run of letters, a text that
fills). What does differ is named in the report or in the design's
limits: the icon a contract from Figma has no part for, "Esc" in the weight of the words
around it, and a toast with a title alone (see "Also worth a look"). Not looked at: anything larger than life, the page as
a whole, and the Chip's part that its true/false property shows. **Nothing a designer does in
Figma's own panels was tried, and nobody has clicked the plugin window's buttons with a
set picked by hand.** Those checks are yours, and they are listed under "Checks only a
person can do". All of it is one file, four components and Chrome on this Mac. It is not
proof for any other system.

## Set up

As for Stage 2 ([demo-stage-2.md](demo-stage-2.md), "Set up"): build, open "DS Contracts
Stage 1" in the Figma desktop app on the page "DS Contracts", run **DS Contracts** from
Plugins → Development, and leave its window open. The window is taller now: under the
status it has a text box and two buttons. Keep the Figma window in view while a command
draws: behind another window Figma runs the plugin so slowly that sync gives up after 120
seconds (seen on 2026-12-08; the design's known limits have the row).

```bash
pnpm install     # once: the Tailwind fixture has a package of its own, and both fixtures have their font
pnpm build
```

## The short way: let the loop run its steps

```bash
pnpm loop
```

Sixteen lines that start with `ok` mean it worked. It takes about two and a half minutes. What each
step shows:

| Step | What it shows | Since |
|---|---|---|
| 1 to 5, 7, 8 | The Stage 2 demo: generate, draw, a change from each side, a rename, a deleted state | Stage 2 |
| 6 | A hand edit of the contract's gap token reaches Figma, and code too: sync changes the token in the stylesheet itself, in the one place a render proves, and leaves a padding that uses the same token alone | 0037 |
| 9 | A set drawn with short words and then given long ones is as wide as one drawn with the long words from the start. For that the Toast's width is taken out of its contract: sync writes its variants back to hugging and says in one line that no width is declared. At the end the width is declared again by hand in the contract, and the Toast is drawn 320 wide with its long title cut off | 0023, 0050 |
| 10 | Code and a designer change the Alert's padding in different ways. Sync calls it a conflict and writes nothing. `--prefer figma` settles it, and the stylesheet's padding becomes the designer's number | 0034, 0088 |
| 11 | The four sets with their contracts taken away: `generate --from figma` writes the contracts again from the sets alone, and the first sync after has nothing to write | 0035 |
| 12 | The plugin's two buttons: Paste draws the Alert from its contract alone as a new set, Copy reads it back as the set sync drew from code, and Paste draws nothing for two sets with one mark, or for a token with no variable | 0036 |
| 13 | Figma first: a small set is made through the plugin, `generate --from figma` writes its contract, `sync --apply` writes a React component for it from the template and its stylesheet from the contract, and `status` reads three sides that agree | 0039, 0040 |
| 14 | A write changes nothing but what it names: everything the plugin reads of a set is the same before and after, but for the one color written | the reviews |
| 15 | A contract with no props is drawn onto the set it is bound to, and a contract Figma cannot follow is never said to be as the set is | the reviews |
| 16 | A component that fills is shown at its declared width on both sides: the Alert and the full-width Buttons are 320 wide in Figma, as the setup file declares. A designer makes the Alert's variants 100 wide: before anything is written, status renders the Alert again at 100 and says what code shows there (its title and the note beside it no longer stand in one line, so the gap between them reads 0), and ends with code 1. Then a developer gives the Alert a largest width (300, which is 345 as a whole box) and a designer goes beyond it, to 400: before anything is written, status says how wide the Alert is in a box that wide (`root is declared 400px wide (shown-width), and the component is 345px wide in a box that wide`), and ends with code 1. A render that was not made again fails either check. The largest width goes out again, sync writes 400 to the contract, and a second sync has nothing to write. A reader that does not give the box the width fails that sync; whether that run, which writes, rendered code again the loop cannot tell, because without a largest width what the tool reads of the Alert is the same at 320 and at 400 | 0050 |

The loop plays the designer through the plugin, and in steps 12 and 15 it presses the code
behind the buttons over the bridge. It never clicks in Figma.

Two things about what a full run leaves, so they do not look like faults:

- `pnpm dsc status` in the loop's copy then says `5 components: all in agreement`.
  Step 11 leaves the Alert, the Badge, the Button and the Toast with contracts written
  from Figma alone, which name no component in code, and sets the ones that do aside in
  `contracts-before`. Step 16 puts those back, so the copy ends with all three sides
  held together. The Alert is 400 wide then, from step 16, and the Toast 320.
- Two of the seven sets look broken and are not. Still's `Tone=A` is a black bar: step
  14 writes its fill as rgb(1, 2, 3) to see that nothing else changes, and its black
  words do not show on it. Solo is a plain red block: step 15 draws a contract with no
  props onto it.

## The long way: do the steps by hand

Start from a fresh copy, with the four sets drawn:

```bash
pnpm loop --prepare
cd fixtures/ui/.loop
pnpm dsc generate
pnpm dsc sync --apply
```

It should end with `4 components: all in agreement`. Look at the four sets in Figma. New
since Stage 2, among others: the Alert has a faint pattern under a light from its top left
corner, a stronger border down its left side, an icon, and "now" beside its title. The
Toast has a shade toward its corners, a line on its bottom border, and a close button held
to the middle of its right edge. The Badge has a dot before its words. The ghost Button
has a dashed border, and the Button has a "Focus visible" state with a ring.

### 1. A token swap

In `contracts/button.contract.json`, under `anatomy`, `root`, `styles`, change
`"gap": "{space-2}"` to `"gap": "{space-1}"`.

```bash
pnpm dsc sync
```

Without `--apply` nothing is written. It says what it would do:

```
gap of root: the contract has "{space-1}", code has "{space-2}", Figma has "{space-2}". Changed in the contract; sync writes "{space-1}" to Figma; in code sync changes it in the stylesheet.
src/Button/Button.module.css: use --space-1 in place of --space-2 (line 7)
```

```bash
pnpm dsc sync --apply
```

It says `src/Button/Button.module.css: now uses --space-1 in place of --space-2 (line 7)`
and ends with `4 components: all in agreement`. **Read the stylesheet's diff**
(`diff ../src/Button/Button.module.css src/Button/Button.module.css`): one line changed,
the gap. Line 29 uses the same token for a padding, and is as it was: changing it would
have moved a padding nobody asked for.

What the swap proves and what it does not: it rendered the Button again, every variant
and state, and nothing but the gap moved. It saw the plain light look at one width. A
declaration that also holds in dark mode, under a media query or in a state the reader
does not force is not proven by it.

### 2. A conflict, and `--prefer`

Change the Alert's padding two ways. In `src/Alert/Alert.module.css` change
`padding: var(--space-4);` to `padding: var(--space-3);`. In
`contracts/alert.contract.json` change the four values `"{space-4}"` of `"padding-top"`
to `"padding-left"` to `"20px"`.

```bash
pnpm dsc sync --apply
```

It ends with code 1 and writes nothing for the padding:

```
padding-top of root: the contract has "20px", code has "{space-3}", Figma has "{space-4}". Conflict: changed in the contract and code in different ways (last agreed: "{space-4}"). Nothing is written for it until they agree.
```

```bash
pnpm dsc sync --apply --prefer contract
```

It says `settled conflicts over 16 values for the contract (--prefer contract)`. Figma is
drawn with 20, and code follows by itself since 0088:
`src/Alert/Alert.module.css: now uses 20px in place of --space-3 (line ...)`.
It ends with `4 components: all in agreement`. (Before 0088 a plain value was yours to
type into the stylesheet, and the run ended with four `By hand` lines and code 1.)

### 3. Contracts from Figma alone

```bash
mv contracts contracts-before
pnpm dsc generate --from figma
```

It writes four contracts, each bound to its set and naming no component in code. For the
Alert it says
`Figma: 1 of the 9 layers of its default variant got no part: "svg" (it is not a frame or a text)`.

```bash
pnpm dsc sync
```

It says `Nothing to write.` Put the first contracts back:

```bash
rm -r contracts && mv contracts-before contracts
```

### 4. The same components in Tailwind

From the repository root:

```bash
cd ../../..
DSC_SHOW=1 pnpm vitest run packages/cli/test/tailwind.test.ts
```

The test builds the Tailwind fixture's stylesheet, makes a contract from each fixture and
compares them fact by fact. With `DSC_SHOW=1` it prints the counts:

```
Alert: 379 facts. 0 differ, 0 on one side only, 379 match.
Badge: 426 facts. 0 differ, 0 on one side only, 426 match.
Button: 2935 facts. 0 differ, 0 on one side only, 2935 match.
Toast: 364 facts. 0 differ, 0 on one side only, 364 match.
```

To see it fail, change one class in `fixtures/ui-tailwind/src/Badge/Badge.tsx` (for
example `var(--letter-spacing-wide)` to `var(--space-1)`) and run it again: it names the
ten values that differ. Put the file back with
`git checkout fixtures/ui-tailwind/src/Badge/Badge.tsx`.

This is the fixture's own tokens under Tailwind's classes. It is not a reading of a real
Tailwind system: see "Not built".

### 5. Copy, in the plugin's window

This step and the next are the ones nobody has done by clicking. Go back to the copy
(`cd fixtures/ui/.loop`).

In Figma, select the Alert set. In the plugin's window press **Copy the selected set's
contract**. The window should say:

```
Copied the contract of "Alert".
Not carried: Figma: 1 of the 9 layers of its default variant got no part: "svg" (it is not a frame or a text)
Not carried: Figma: layer "svg" has no part in the contract
Its id, "alert", comes from the set's name alone, and its names are the ones this set was last written under. In a project, dsc generate --from figma writes it with that project's id and names.
```

The contract is on the clipboard, and also in the window's text box. Nothing in the file
changed. Paste it into an editor: apart from `"id"`, it is the contract
`generate --from figma` wrote for the Alert in step 3.

### 6. Paste, in the plugin's window

With the copied contract still in the box, press **Draw the pasted contract**. The
contract is bound to the Alert, and the Alert is as it says, so the window should say
(the number is how many values the contract says, written out or at rest; yours may be
another):

```
"Alert" on the page "DS Contracts" is as the contract says already: all 1073 values agree. Nothing was drawn.
Not carried: Figma: layer "svg" has no part in the contract
```

The window says a set is as the contract says only where every one of those values was
read from the set and agrees. A value Figma cannot say is named in a line that starts
`Could not be compared:`, one that still differs in a line that starts `Still differs:`,
and the sentence then starts `"Alert" on the page "DS Contracts" is not as the contract
says:` and counts them.

Now make it a contract of its own. In the box (or in an editor, then paste it back):
change `"id": "alert"` to `"id": "ui.alert-two"`, `"name": "Alert"` to `"name": "Alert Two"`,
and the line that starts `"bindings": { "figma":` to `"bindings": {},`. Press the button.
A new set "Alert Two" is drawn beside the others, selected and in view, and the window
says (the two numbers are the same, whatever they are):

```
Drew "Alert Two" on the page "DS Contracts": 1073 values were drawn, 1073 values agree.
It is drawn under the tool's default names (labels in sentence case, a "State" property that rests at "Default"): the plugin has no setup file.
```

Then a token the file does not have. Change the id and name once more (`ui.alert-three`,
`Alert Three`) and one `{color-info-bg}` to `{color-info-background}`, and press the
button. Nothing is drawn, and the window says
`Nothing was drawn. A token the contract names has no variable in this file: color-info-background.`

Keep "Alert Two" for step 8. If you stop here, delete it in Figma: the loop does not
know it.

### 7. A key the setup file does not know

In `dsc.config.json` of the copy, add `"naming": {}` at the top level.

```bash
pnpm dsc status
```

It ends with code 2 and says
`naming: not a key the setup file has at its top. The keys there are: config, idPrefix, contracts, code, figma`.
Take the line out again.

### 8. A new component, Figma first

A set in Figma with no contract and no component is what a designer leaves you. Make a
small one: paste this into the plugin's box and press **Draw the pasted contract**. It
draws a set "Chip" with two tones, a label, and a part a true/false property shows. The
window should say (the numbers may be others):

```
Drew "Chip" on the page "DS Contracts": 232 values were drawn, 232 values agree.
The contract does not say, and nothing is at rest for: 26 values of the look. Figma keeps what it has there.
It is drawn under the tool's default names (labels in sentence case, a "State" property that rests at "Default"): the plugin has no setup file.
```

The second line is about sizes this short contract leaves out: how wide a part is has no
resting value, so Figma keeps what it drew.

```json
{ "contract": 1, "id": "ui.chip", "name": "Chip", "bindings": {}, "states": [],
  "props": [
    { "name": "tone", "type": { "enum": ["neutral", "info"] }, "default": "neutral" },
    { "name": "removable", "type": "boolean", "default": false },
    { "name": "label", "type": "text", "default": "Label" }
  ],
  "anatomy": { "root": {
    "styles": { "flex-direction": "row", "align-items": "center", "gap": "{space-1}", "padding-top": "{space-1}", "padding-right": "{space-2}", "padding-bottom": "{space-1}", "padding-left": "{space-2}", "background-color": "{color-neutral-bg}", "border-top-left-radius": "{radius-full}", "border-top-right-radius": "{radius-full}", "border-bottom-right-radius": "{radius-full}", "border-bottom-left-radius": "{radius-full}" },
    "parts": {
      "label": { "text": { "prop": "label" }, "styles": { "font-family": "{font-family-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}", "line-height": "{line-height-normal}", "color": "{color-neutral-fg}" } },
      "close": { "visible": { "prop": "removable" }, "styles": { "flex-direction": "row" }, "parts": {
        "close-text": { "text": "×", "styles": { "font-family": "{font-family-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}", "line-height": "{line-height-normal}", "color": "{color-neutral-fg}" } } } }
    } } },
  "when": [{ "if": { "tone": "info" }, "set": { "root": { "background-color": "{color-info-bg}" } } }] }
```

From here on nothing but the set is used. First its contract, from the set alone:

```bash
pnpm dsc generate --from figma Chip
```

It writes `contracts/chip.contract.json`. Now tell the tool how this system writes a
component. In `dsc.config.json` of the copy, under `code`, add:

```json
"create": { "template": "component.template", "file": "src/{Name}/{Name}.tsx", "styles": "src/{Name}/{Name}.module.css", "box": "div", "text": "span" }
```

`component.template` is in the copy: fourteen lines with four places to fill. Then:

```bash
pnpm dsc sync Chip
```

Nothing is written, and it ends with code 1 (`1 component: 1 waiting on you`). Under
"Needs attention" it says
`Code has no component for it yet. dsc sync --apply writes src/Chip/Chip.tsx from component.template.`

```bash
pnpm dsc sync --apply Chip
```

It says:

```
wrote src/Chip/Chip.tsx: a new component, from component.template. Its boxes are <div> and its texts <span>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.
wrote src/Chip/Chip.module.css: ... values of the look written from the contract, each read back from a render; 0 left By hand
```

Open `src/Chip/Chip.tsx`. It has the props the set has, with their options and defaults
(`tone`, `removable`, `label`), and one element for each part, each with its class and
marked with the component's name and its part's (`data-scope`, `data-part`). The part
`removable` shows is written only when it is true. Before the file was kept, the tool
checked that the project still passes its type check and that the component reads back
with exactly the contract's props.

Open `src/Chip/Chip.module.css`. Every line in it was read back from a render before it
was kept: the tool rendered the Chip with the stylesheet, every combination, and kept a
declaration only where the browser gave back exactly the contract's value. A rule
reaches only this component's own parts (`.root > .close > .close-text`), and a token
is `var(--name)`, so a later token swap can edit the file.

```bash
pnpm dsc status Chip
```

All three sides are read, and it ends with `1 component: all in agreement`: a set a
designer made, its contract, and a component with its styles that nobody wrote by hand.

**Where it stops.** Do the same with "Alert Two" from step 6
(`pnpm dsc generate --from figma "Alert Two"`, then `pnpm dsc sync --apply "Alert Two"`).
With `"create"` in the setup file, this `generate` ends with code 1: it writes the
contract and already says, under "Needs attention", that code has no component for it
yet, and the line about the background below. The `sync --apply` then writes its
component and its stylesheet, but for one thing, and ends with code 1 too
(`1 component: 1 with differences`):

```
the background of root is left By hand: the contract has its picture's hash and names no file for it. A picture is written only from a file in this folder that the contract names, before the "#" of its hash: url(path/to/picture.png#...). Put the file there and name it in the contract before sync writes the component, or write the background into the stylesheet yourself afterwards.
wrote src/AlertTwo/AlertTwo.module.css: 228 values of the look written from the contract, each read back from a render; 4 left By hand
By hand: src/AlertTwo/AlertTwo.tsx: change background-image of root from none to linear-gradient(...), url(...) repeat (every combination)
```

A contract made from Figma knows the Alert's picture by its hash only: Figma gives no
file. So the Alert's background, the gradient with the picture under it, is one line
for you. The dry run (`pnpm dsc sync "Alert Two"`) says the same before anything is
written. To see the tool write it, do what the line says before the `--apply`: in
`contracts/alert-two.contract.json` change `url(#` to `url(src/Alert/pattern.png#`,
the file the Alert itself uses. Then nothing is left `By hand`
(`232 values of the look written from the contract, each read back from a render; 0 left By hand`),
and it ends with `1 component: all in agreement`. If you ran the `--apply` first, take
away `src/AlertTwo`, `contracts/alert-two.contract.json` and
`contracts/.base/alert-two.json`, and start again from the `generate`.

The rest of the Alert's look is in the stylesheet. Look for `flex: 1` on the text
block: it fills its row, and in a row a part fills where it grows (0041). The counts
are from the Alert in a test; yours may differ by a few.

Worth trying on the Chip: change a tag in the file (the root `div` to `section`) and run
status again. Every part is still found, because a part is found by its mark and not its
tag. Then add an option in the contract (a third `tone`) and sync with `--apply`: the
file gains it in its props type, by the same edit the writer makes in any component.

Take the `"create"` line out of `dsc.config.json` again before you go back to earlier
steps: with it, sync wants to write a component for every contract that names none.

## Checks only a person can do

Nothing in the repo edits Figma through Figma's own panels, so each of these is covered by
the stand-in only (`packages/core/test/sim.ts`), or was played through the plugin, until a
person tries it.

| What a person does in Figma's panels | What should happen | From |
|---|---|---|
| Touch a part that fills inside a frame that hugs | It keeps its size and the frame keeps hugging; hug, fill and fixed still map one to one | 0008 |
| Drag the Alert's variants wider in the canvas, or type a width in the panel | Status says `shown-width of root` changed in Figma, sync writes it to the contract, and the next status agrees. Only ever done through the plugin (the loop's step 16) | 0050 |
| Drag the Alert's variants narrow enough that its title breaks into two lines (100 wide) | Before anything is written, status also says what code shows at that width: `gap of title: the contract has "3.48px", code has "0px", Figma has "3.48px". Changed in code; ...`. Nobody changed code: a look that changes with the width is reported that way. Under 45 Figma does not go: asked for 24 through the plugin it gave 45 | 0050 |
| Set an Alert variant back to "Hug" in the panel | The next sync draws it at its declared width again | 0050 |
| Give a component set auto layout and set one of the Alert's variants to fill it ("Fill container" for its width in the panel). Never seen in a live file: the tests set that reading by hand | With a width declared: status says `shown-width of root` changed in the contract, sync draws the variant at its declared width again, and a second sync has nothing to write. With none declared: status has nothing to say of it, and sync leaves the variant as it is. In neither case a conflict, a blocked run, or the same write planned twice | 0050 |
| Widen a variant of a set whose contract declares no width, then declare one in the contract | With the same number: agreement. With another: a conflict, which `--prefer` settles. Held by the stand-in only | 0050 |
| Turn a true/false property into a variant | The contract takes the kind; code is told | 0011, 0012 |
| Drag a placed (out-of-flow) layer | Its four sides read back as moved; the token no longer reads | 0015 |
| Set the "center" constraint on a placed layer | Reads `center` when the layer stands in the middle | 0016 |
| Move a layer up or down in the layer list | Reads as a change of `z-order` | 0017 |
| Turn "Clip content" on for a frame whose shadows are on their rectangle | The contract takes `hidden`; shadows are cut off until the tool next writes that frame | 0018 |
| Turn "Clip content" on over a mask | `dsc status` ends with 1 and says so; sync puts the mask back with a line in the report | 0020, 0022 |
| Delete the mask | The frame reads `visible`; the contract takes it; code gets a line | 0020 |
| Set truncation on a text | Reads as `line-clamp` | 0021 |
| Hide a part's layer in some variants (the eye in the layer list) | Reads as `display: none` for those combinations; the contract takes one rule; code gets a line. That reading is held by the stand-in only. In Figma only the other way was seen, through the plugin: a contract's `none` hides the layer in exactly those variants | 0047 |
| Draw a gradient on a frame | Reads as `background-image`; code gets a line | 0024 |
| Resize a frame that has a gradient at an angle | The fill stays, so the angle reads as changed | 0024 |
| Swap a picture | The contract takes the new hash with no path; code gets a line; no file is written | 0025 |
| Draw a gradient from corner to corner | Reads as an angle in degrees, true only for that size, not as the corner's word | 0026 |
| Change one side's color on a border drawn in bands | It is a gradient stroke with four stops there, so it means moving two stops | 0028 |
| Set dashes on a border by hand | Reads as `border-style: dashed` | 0028 |
| Resize a frame whose border is drawn in bands | The bands are fitted again at the next write | 0028 |
| Move a tool-made set by hand, then let it grow over a neighbor | It jumps to the end of the page; nothing a person made moves | 0033 |
| Make a component set by hand, then run `dsc generate --from figma` | A contract is written from the set alone; the report counts the layers that got no part; the first sync has nothing to write | 0035 |
| In a hand-made set, give two layers one name, or let layers differ between variants | Handled with made-up layers in tests only; never seen in Figma | 0035 |
| Select a set by hand, then click Copy in the plugin's window (step 5) | The set's contract is on the clipboard, and the window says which id and names it used; nothing in the file changes | 0036 |
| Click Copy on a set a designer made | A contract from the set alone, the same bytes `dsc generate --from figma` writes apart from the id; never tried | 0036 |
| Paste a contract into a second Figma file | Nothing is drawn unless every token and picture it names is in that file; the missing ones are listed. Only you may try this: the project's rule keeps agents to the one file | 0036 |
| Paste a contract onto a set a designer made that no sync has written to | Only the look changes. Where the contract would change properties, variants or options, nothing is drawn and the window says the names are not known | 0036 |
| Rename a property or an option on a synced set by hand, then Paste its contract | Nothing is drawn. The window names what the set has that the contract does not know and what it lacks, and points to `dsc sync`. Tried through the plugin on the Button ("Size" to "Scale", "Hover" to "Over"), never in the panel | 0036 |
| Paste a contract whose set is on another page than the one open | Paste goes to the set's page, draws there and says "Went to the page ..."; no second set. Tried once through the plugin, never by hand | 0036 |
| Duplicate a set the tool made, by hand, then Paste a contract that is bound to neither | Nothing is drawn. The window says how many sets on the page are marked for the contract and how to go on. Seen with a copy the plugin made; a duplicate made by hand was never tried. Only the loop checks this guard | 0036 |
| Bind a value to another token's variable in Figma's panel, then run `dsc sync --apply` | Where a render proves the swap, one line of the stylesheet changes to the new token and nothing else in the file does. Where it does not, the value stays a `By hand` line. Played through the plugin only, on the Button's gap | 0037 |
| Make a set by hand, run `dsc generate --from figma`, then `dsc sync --apply` with `code.create` in the setup file | A new component file is written from the template with the contract's props, options and defaults, and `dsc status` shows three sides with no conflict. In the loop and in step 8 the set was made through the plugin, never by hand | 0039 |
| Make a set by hand, then let `dsc sync --apply` write its component and its stylesheet (`code.create.styles` in the setup file) | A CSS Module is written beside the component. Each value in it was read back from a render, and the report counts what was written and what is left `By hand`. Seen in Figma on sets made through the plugin: a small Chip, and copies of the Alert and the Toast | 0040 to 0042 |
| Change the tag of a component the tool wrote (`div` to `button`) | Every part is still found: the contract selects by the `data-scope` and `data-part` marks, not by the tag. Held by a test, never tried by a person | 0039 |
| On a set the tool drew, add in Figma's panels a shadow and turn it off, an effect style, a variable on a shadow's blur, and a border of your own in a gradient. Then make one unrelated change (a padding in code) and run `dsc sync --apply` | Only that padding changes in Figma. The hidden shadow, the style, the variable and your border are as you left them, on that variant and on every other. The loop's step 14 holds this for what a contract can say (a text with a fixed height that fills, a hidden layer held on two sides), and the plugin's tests for the rest against stand-ins; with a hidden shadow, a style, a variable and a border it was seen once through the plugin, with trial code, and never in the panels | call 142 |
| Put a file of your own where a new component would go, then sync | That component is not written, the others are, the run ends with code 1, and the words say what to do: name the file in the contract, move it, or delete it if a cut-short run left it | 0039 |

Also worth a look, and not a panel edit:

- The Alert, the Toast and the full-width Button variants are drawn at the width the
  setup file declares for a component that fills (`code.width`, 320px; record
  [0050](decisions/0050-a-width-for-a-component-that-fills.md)), and code is rendered
  at it, so both sides are compared at one width. The Toast's long title is cut off
  after the same letter on both. Take `shown-width` out of a contract's root and sync
  writes the variant back to hugging, with one line under `Not carried` from then on.
  Declare a width where you had made a frame another width by hand, and it is a
  conflict that `--prefer` settles. Give the root a width of its own in the contract
  (`"width": "300px"`) and leave `shown-width` there, and the contract is refused with
  what to take out. Declare a width the component cannot have (give the Alert's root a
  `max-width` under it in the CSS) and every run names both widths under `By hand` and
  ends with code 1. The first is held by tests and was not run in Figma. The second the
  loop runs in Figma in its step 16, in a run that writes nothing.
- The Toast's description and action, and the Alert's body, are in every variant with
  their properties' words. In code each is there only when its text is given: a toast
  with a title alone is 88 by 46, and the set has none like it. Record
  [0052](decisions/0052-a-part-shown-where-its-text-is-given.md) says how that would be
  carried; see "Not built".
- The plugin keeps ten notes in the file. Which can go stale, and what guards each, is in
  `CLAUDE.md` and in record [0029](decisions/0029-notes-that-check-what-they-say.md).
- Read a stylesheet the tool wrote (step 8). It has a line for each side and corner,
  wordier than a person's, so that a later token swap can take one side alone. Say if you
  want it folded.
- A component the tool writes has a `div` for every box and a `span` for every text, and
  no element for an icon. The tag is yours to change; the tool still finds every part
  after. The report gives the mark to add an icon's element with.

## What has been seen in Figma, and what has not

Seen on the fixture's file, in the loop, in the long way, and in trials through the
plugin:

- The four sets drawn with everything the list at the top names, and read back as drawn:
  after the first sync, a second one writes nothing.
- A conflict settled for the contract and for Figma; contracts made from the sets alone;
  a set drawn from a contract alone that reads back as the set sync drew from code.
- Paste refusing, with the set left as it was: a token with no variable, a picture the
  file lacks, a set whose names are not known, a property a designer renamed, two sets
  with one mark, a name another set has.
- A token swap after a designer bound another variable, and after a hand edit of the
  contract. One line of the stylesheet changed.
- A component and its stylesheet written for sets made through the plugin: the loop's
  Chip, and copies of the Alert and the Toast drawn by Paste. The Toast's copy ended
  with nothing `By hand` and all three sides in agreement. So did the Alert's, once its
  picture's file was named in the contract before the write; without that, one line.
- Two layers that fill one frame come out evenly (200 and 200 of 400, with a short text
  in one and a long one in the other), in a trial set that was removed again.
- A part hidden in one of two options, drawn by Paste: the layer is hidden in exactly
  that variant, and a second Paste has nothing to do.
- What Figma's own import makes of a drawing: it follows a `<use>` on a symbol inside
  the drawing and keeps its paint, makes a text of `<text>`, follows
  `preserveAspectRatio="none"`, and drops an `<image>`. Read back as values, in trial
  drawings that were removed again.

Not seen, and named in [design.md](design.md):

- Anything in the table above, done by hand.
- The plugin window's own wiring: the click, the text box, the clipboard. They were driven
  once through the Mac's accessibility, with the space key on a focused button.
- A second Figma file, a file with more than one mode, instances of the drawn sets.
- Any browser other than Chrome on this Mac, and any machine other than this one.
- Any system but the fixture.

## Not built

- **A picture a contract from Figma brings.** A new component's stylesheet has the
  whole look the contract carries (0040 to 0042), but for a picture the contract names
  no file for. Figma gives the hash and no file, so that background is one `By hand`
  line, and the report says what to do.
- **A part that is there only where its text is given** (record 0052). The record is
  written and you have not read it. A first build exists and is not in the stack: it
  was never run in Figma, nobody has read it, and it does one thing its record says it
  does not. It was set aside on 2026-12-08, on the branch `set-aside/0052-first-build`.
  Nothing on this page shows it. Where it stands is in [handoff.md](handoff.md).
- **What a new component cannot know.** Which element it should be (a button, a link),
  its events and its children. A person adds them. A drawing in the contract gets no
  element, and is named.
- **Reading a real Tailwind system.** Step 4 shows the fixture's own tokens under
  Tailwind's classes. A real system names its values in Tailwind's theme, and today the
  tool reads those in three ways. Tried on 2026-12-06, in a copy of the Tailwind fixture,
  with no code written for it:
  - `p-4` in place of the Alert's token for its padding. Tailwind writes it as a sum
    (`calc(var(--spacing) * 4)`), so the token is gone and the tool reads a plain value,
    with no word that a theme value stands behind it:
    `padding-top of root: the contract has "{space-4}", code has "16px". Changed in code; sync writes "16px" to the contract.`
  - `rounded-lg` reads as a token of Tailwind's own theme:
    `border-radius of root (tone=neutral): the contract has "{radius-full}", code has "{radius-lg}".`
  - `bg-blue-500` cannot be compared. Tailwind's own colors are written in a form the
    tool does not read:
    `background-color of root (tone=neutral) (code: its color is not one the tool reads (oklch(0.623 0.214 259.815)))`
  That is for Stage 4, where a real system is read.
- **Style edits for Tailwind.** Not planned. The token swap looks at CSS Modules only.
- **A token inside a shadow.** A focus ring made of a shadow in a token's color is drawn
  in the plain color, and the report names the token as not carried. Binding the
  shadow's color to the variable in Figma is first in line for what is left.
- **A child placed against a box that holds it by a transform, a filter or the like**,
  with no position of its own. Its four sides read `can't compare`, with that reason.
- **What the table of ordinary CSS names and does not carry.** Each has a line in the
  report or an entry in [design.md](design.md) under "Known limits the tool does not
  report": among them a placeholder's words, what a browser draws for a checkbox,
  viewport units, `<br>`, gradient letters, and every look the reader never brings up
  (a state it does not force, a width it does not render at).
- **Held on purpose**, each named where it occurs: spacing that is not one gap (it stays
  `can't compare`), a bold word or a link's color inside one text (`not carried`), and a
  grid of rows and columns (`can't compare`).

## When it is done

Say what happened: which steps passed, and the output of any that did not. Stage 4 does
not start before that. The owner's coordinator holds the merge of the stack, and the
acceptance of Stage 3, for your explicit word.

The work is a stack of pull requests, each on the one before. It has to be merged whole
or not at all: a fault in the first one (the size of parts a true/false property hides)
is fixed in a later one.

To clean up, delete by hand in Figma the sets this demo made: the four of the fixture, the
Chip and "Alert Two". Then delete `fixtures/ui/.loop`. `pnpm loop --prepare` removes only
the sets a run of `pnpm loop` drew itself, by a list that run kept
(`fixtures/ui/.loop/drawn.json`). It never removes a set because the copy has a contract
for it, so nothing you made by hand goes that way. It names the sets on the page that
the tool made and the loop did not draw ("Left alone on the page ..."): a set left
with a fixture's name stops the next sync with "Figma already has a set named ...". The variables the tool made stay in the file.
