# 0206. The picture comes along

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`the contract has its picture's hash and names no file for it`. A component written from a set that
shows a picture had none, and a person was told to put the file there. In one kit that is the photo in
its avatar, and the placeholder that fills the slot of its card, its dialog, its hover card, its
blockquote and its scroll area. A person who designs first expects the picture to be there.

## What was decided

- With a new component, its pictures are written beside it: `src/Slot/background.png`, named after
  the part that shows it. The contract names the file.
- The bytes are asked of Figma by the picture's hash, and are written only where they have that hash
  and are a PNG, a JPEG, a GIF or a WebP.
- Over 4 MB (the limit the other way has too), or where the file is gone in Figma, it is left by hand
  as before.
- Only with a new component. A picture a designer puts into a set whose component exists is still a
  line for a person: where its files belong is the project's to say.
- The bridge has one more question, `images`: protocol 12.
