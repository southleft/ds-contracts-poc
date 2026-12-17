# 0163: words in a see-through color

2026-12-13. Found by the picture check (0162), in its first run over the sets that are drawn.

## What was wrong

A token can be a color with transparency: the first system's links are its accent at 77%, and the
words of its disabled buttons its gray at 56%. The tool binds the color of the words to the
variable of that token. Figma gives a frame's bound fill the variable's own opacity by itself. It
does not do so for a text: the words stood there at full strength, a link in `#002bb7` where the
browser shows `#3a5bc7` on white. The report said "in agreement", because the layer is bound to
the right variable (0061 and the line on a see-through variable in `docs/design.md`).

## What is decided

1. The plugin writes a bound color at the opacity its variable has for that layer. For a frame
   that changes nothing, since Figma sets the same. For a text it is what makes the words show as
   the browser shows them.
2. What is read stays as it is: a text bound to such a variable counts as bound at full opacity
   and at the variable's own. Else every set drawn before would read as if a designer had changed
   the color, and sync would carry that into code.
3. A set drawn before is not changed by it and differs in nothing in its facts. The picture check
   names it. Remove the set and draw it again.
