# 0218. The room a line keeps around a box

- **Date:** 2026-12-14
- **Decided by:** the agent, on the owner's word that coverage is to be total
- **Status:** decided

## What is wrong

`room-of-a-line-around-one-box`. A box that stands in the line (`inline-block`, `inline-flex`,
a drawing, an image) alone on its line is not always as high as the line: the line keeps room
for letters above and under it. A browser shows that room and a frame in Figma has none. No
line said so and the set said "0 differ". Seen in two systems:

| Set | The room | What it did |
| --- | --- | --- |
| Mantine's text input, small | 4.5px above its label, 1.7px under it | the set was 66px high, the component 71.8px |
| the second system's toggle | 2px under the switch | 22 of 64 variants looked different |

It is ordinary: every `<div><button/></div>` and every icon in a block has it.

## What was decided

1. **The room is told as a margin of the box is** ([0164](0164-every-margin-that-shows.md)):
   the space the browser laid out above and under a box alone on its line is the padding of a
   box of its own around it. That box hugs the item and stands in the line as the item did.
2. It holds for one such box between two blocks and for one alone in its box. A drawing or an
   image in the line is one too, and so is an element that is no box of its own and has only
   boxes in it (a label around a switch).
3. Only for a contract with no parts yet, or one that has such boxes, as with margins.
4. The room is measured from letters. Where this machine lacks the font of the line, another
   font stands in. Two fonts differ there by a few hundredths of the font's size, so the number
   holds within a pixel: it is read, "Not carried" names the font, and a contract that says a
   length within a pixel of it is right. (Read as can't compare at first, the same day: the set
   was then drawn without the room, and was wrong by more.)

## What it does not do

Several boxes on one line, and a box beside words, read as before. A contract that exists and
has no such box says nothing new until it is made again.
