# 0177. A field is not sized by its placeholder

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word of that day ("total coverage")
- **Status:** decided

## What is wrong

`typed`. A text area is as high as its rows and as wide as its columns, and an input is as wide
as its size says, whatever words are in them. Since a placeholder is a part
([0166](0166-the-words-in-a-field.md)), a field has something in it, so it was read as a box
that is as large as what is in it. The first system's text area was 40px high in Figma, its
least height, where the browser has 100px: 40 of its 48 variants looked wrong.

## What was decided

Where a text area would hug, or would fill a box that has its size from nothing else
([0146](0146-an-empty-box-that-makes-its-box-wide.md)), it is the size it is laid out at, in both
directions. So is an input's width. An input's height stays "hug": it is one line of its words.
