# 0247. A change of one variant gets a line of its own in styles written in a script

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word of 2026-12-13 ("address the limitations that we
  know that users are going to expect")
- **Status:** decided
- **Widens:** [0173](0173-a-designers-change-lands-however-code-is-styled.md), [0241](0241-a-line-for-one-variant.md)

## What is wrong

`a-script-takes-no-new-line`. In styles written in a script (styled-components, Emotion, vanilla-extract, a table of style objects), a
designer's change found its place only where the value stood there already. A corner on `danger`, whose object says a color and nothing
else, was left by hand. In a stylesheet it has been written since 0241.

## What was decided

1. A **block** is an object with styles in it, or a tagged template with declarations in it, in a part of a script that is the component's own.
2. **Which block is tried first** is told by the words around it: the name it stands under (`danger: { … }`), the condition before it
   (`tone === "danger" && css…`), the case it is in, a state's name (`"&:hover"`). A block in a constant
   also has the words around the one place the constant is used in, and those of its own name (`dangerStyles`). A block told by an option that was not asked for is not
   tried. At most four are tried for one change.
3. **The line is written as the file writes its own**: `borderRadius: "6px"` in an object, a number where its lengths are numbers, the
   quotes of the file, a line of its own where the others have one; `border-radius: 6px;` in a template. A property the object has
   already, with a value that could not be changed for another, gets the new value.
4. The proof is the same: a render shows that what was asked has moved, and nothing else.

## What it does not do

- It makes no condition. Where a script has no block for the variant (its options are worked out in code), the change is by hand.
- A library's recipe whose styles the build takes out of the script (Panda) shows nothing until it is built: there the change is by hand.
