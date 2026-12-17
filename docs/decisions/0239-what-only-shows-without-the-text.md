# 0239. What only shows without the text

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

Since [0236](0236-a-text-that-may-be-left-out.md) a text that may be left out has a property that shows
it. Two real sets were right with the text and wrong without it, and their reports asked for a variant,
which is twice the set for something that has one answer:

1. **A card's head** has a title that fills the row and an extra behind it. Turned off, the title leaves the
   room, and the extra went to the left. In code it stays on the right.
2. **A field** has 5px more above it where a description stands before it. The margin is the field's, so the
   5px stayed when the description went.

## What was decided

1. **How a row shares out its room is read where there is room.** While an item fills a row there is
   none, and no word for it can be seen in code or in Figma. Where a true/false prop takes the last such item
   away, the word of the row is the one it has in that mount. Where two props each do and leave other words,
   it stays as it was, with its line.
2. **The room that goes with a text is the text's**, whoever has the margin: what the next item keeps is what
   it has in the mount without the text. The rest is in the text's own box.
3. **The property is not made a variant by the tool.** The handoff said that would come next. It would double a set
   of 270 variants for an empty button. The report keeps its line, and a person writes the variant.

Only a reading with a true/false prop that takes the filling item away changes by the first, and only a contract with
boxes for margins by the second.
