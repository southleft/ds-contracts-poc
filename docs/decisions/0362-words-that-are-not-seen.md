# 0362: Words that are not seen

**Status:** decided by the agent on 2026-12-17, under the owner's standing word to make the calls.

## What was wrong

`words the picture check skips that nobody sees`. Where one side lacks the font, the picture check leaves out the room the words
take (0226): another font draws them its own way. It took every text in the component, also one at opacity 0. Circuit UI's loading
button keeps its label at opacity 0 under its dots, and the label's room was the whole button: twenty small loading variants drawn
with their dots in the top left corner passed as the same. The set was named only because the larger size's dots stood outside it.

## The decision

The picture check leaves out the room of words that are seen: a text whose element, or a box around it up to the component, is at
opacity 0, or that is not visible, takes no room out of the pictures. Said in `ALONE` in `pictures.ts`.

What a set shows where code shows such words is then held as any other part of the picture.
