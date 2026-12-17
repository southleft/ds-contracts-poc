# 0070: Three values Figma cannot hold

Date: 2026-12-11. The agent's call, under the goal for a private beta ("Yes, code
first") and the owner's word that day ("Please move forward with whatever your
recommendations are"). Not read by the owner yet.

## What was seen

Ten components the tool had not read were drawn from code. Three sets never
settled: every run said `differs` and "sync writes ... to Figma" for a value Figma
cannot hold, wrote it, and read back something else.

1. A text as wide as its words and as high as its row: a `span` in a flex row that
   says no `align-items`. The contract said width `hug`, height `fill`. Told to fill
   its row, a text in Figma takes a fixed width: a probe drawn through the plugin
   read back 36px for "hug", six values of six. The stand-in for Figma in the tests
   held both, and three tests pinned it; the stand-in now does what Figma did.
   The same text with an ellipsis (`text-overflow: ellipsis`) is cut off in Figma
   at a fixed width too.
2. A part out of the layout (`position: absolute`) with `height: 100%`. The contract
   said `fill`. A layer out of the layout cannot fill in Figma.
3. A component that is not displayed at all in one state (`display: none` on its
   root). A variant's own frame is the variant, and Figma cannot hide it.

## Decision

1. A text part that hugs its width hugs its height too. The words stand where they
   stood: a text that fills its row and one that hugs it both start at the top. And
   it has no limit of lines: as wide as its words, it has nothing to cut off. Where
   it has a largest width of its own, the limit is as before.
2. A part out of the layout whose size is all of its box (`100%`) fills only where
   it is held to both sides along that size, which is how Figma says it. Held to
   the middle or to one side, it has the size the browser laid it out at, in
   pixels, as a box with nothing in it has (seen on 2026-12-10). It does not follow
   its box in Figma when the box is resized by hand.
3. Where the contract and code say the root is not displayed, Figma's variant
   stands for it and no difference is counted. The report says so under "Not
   carried", once a component: "N combinations where the component is not displayed
   are drawn shown: a variant's own frame cannot be hidden in Figma". The line
   "Figma cannot follow yet: root: a variant's own frame cannot be hidden ..." goes.

## Why not the others

- **Leave them as `differs` and change the words.** A set that differs for good
  makes `status` and `check` end with code 1 for good, and a first user cannot tell
  it from a real difference.
- **Constraints in Figma for the part out of the layout.** They would follow the
  box, and are a new thing to carry on both sides. None of the ten needs it.
- **Draw the variant that is not displayed at no opacity.** That is a value the
  contract does not say, and it would come back as a difference.

## What it does not do

- A part out of the layout sized in another percent than 100 is still not carried.
- A text that is given a width in pixels, or that fills its width, is cut off as
  before.
