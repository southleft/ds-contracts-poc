# 0231. A button in the line

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`inline-button`. A browser lays a `button` out as a box also where its styles say
`display: inline`, and answers `inline` when asked. The tool took the answer. Seen on the
eleventh system's button: its link form is a button told `inline` when it fills nothing and
submits. In those combinations the room around its words was not seen, its part read as not
there, and two variants of 288 were drawn with a focus ring and no words, with "0 differ".

## What was decided

1. A button whose styles say `inline` is read as `inline-block`, which is what is shown.
2. The box for a line's room ([0218](0218-the-room-a-line-keeps.md)) is left out only where the
   same element, by its classes, has no such room in another mount. Another element that stands
   in its place there says nothing about it.
