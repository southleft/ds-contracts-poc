# 0022. Core plans how a frame clips

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

The owner's coordinator said yes to this piece on that day, with two conditions: "the
repair of a designer's 'Clip content' over a mask is said plainly as the one thing the
tool writes to Figma that is not a fact of the contract, and that write shows in sync's
report like any other, so nothing is put back without a line that says so."

Since [0020](0020-clip-with-a-mask.md) a frame clips in one of two ways: with "Clip
content", or, where it also has an outline, with a mask. The plugin made that choice
itself, from what the frame had when it looked. No test reaches the plugin: only the loop
checks it, on one button.

## Decision

**1. Core chooses, and the plugin does as it is told.** The plan for a frame says how it
clips: not at all, with "Clip content", or with the mask. It is the mask where the frame
clips and has an outline, as before. Core knows both from the contract, so the choice
follows what the contract says about the outline, not what the frame happens to have.

- `overflow` and the outline's width are planned together, as a border's widths and
  color are: when either is written, the plan says how the frame clips.
- The plugin keeps what only Figma can check: putting the outline under the mask, and
  moving the shadows to or from their rectangle.
- Reading does not change. Both ways are `overflow: hidden`. The plugin goes on saying
  which way a frame clips beside what it reads ([0020](0020-clip-with-a-mask.md)), and
  core now takes that in.

**2. The tool puts back the way a frame clips.** This is **the one thing the tool writes
to Figma that is not a fact of the contract.** Where Figma and the contract agree that a
frame clips, and the frame clips another way than the plan says, the plan changes it:

- A designer turned "Clip content" on for a frame that has the mask. Both now clip it,
  and "Clip content" cuts off the outline. The tool turns "Clip content" off again.
- A frame that has an outline is clipped with "Clip content" and has no mask (a designer
  deleted the mask and turned "Clip content" on, or the frame was drawn before
  [0020](0020-clip-with-a-mask.md)). The tool clips it with the mask.
- A frame that has no outline is clipped with the mask. The tool clips it with "Clip
  content".

Nothing differs in any of these, by the facts: the frame reads `hidden` and the contract
says `hidden`. So without this the tool would write nothing, and the outline would stay
cut off until something else changed.

**3. It is never put back without a line that says so.** Such a write shows in the report
like any other. `dsc sync` lists it under "Would write", and `dsc sync --apply` under
"Written", in words that name the part, the combinations, what the frame had and what it
gets:

```
Figma: change how root clips from the mask and "Clip content" to the mask (state=focus-visible)
```

A run that has only this to do is a run that has something to write: `dsc sync` and
`dsc status` say so.

## Outside the decision

- **A designer who stops a frame clipping** (deletes the mask, with "Clip content" off)
  has changed a fact: the frame reads `visible`. The contract takes it, as before.
- **Any other difference between what the plugin drew and what a designer left** (the
  outline moved over the mask, the shadows' rectangle moved or recolored) is not looked
  at.

## Changing it

A new numbered record in this folder.
