# 0171. The room beside a part that a prop shows

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total. Two faults
  of one look at a real Button with its icon switched on.
- **Status:** decided

## What is wrong

1. **The gap that is only there with the icon.** `{icon && <Icon className="icon" />}` with
   a margin on the icon is how most buttons leave room between an icon and the words. The
   look of the box is read with the icon off. There is one item then, and so no gap. With
   the icon switched on in Figma it touched the words. The report did say it ("it changes
   gap of root, which a true/false property cannot carry") and asked for a variant.
2. **A default that is no component.** A designer turns a slot's property on by default,
   and sync wrote `renderIcon = true` into the code. `true` is no component.

## What was decided

1. **A gap is read where there is one to see.** A box with fewer than two items in the line
   has no gap anyone can see, in code or in Figma. Where a true/false prop brings the
   second item, the gap of the box is the one it has in that mount. Where several props
   each bring one, and they leave the same room, it is that one. Where they leave other
   rooms it stays as it was, with its line.
2. The line under "Not carried" goes where the gap is carried.
3. **Whether a slot shows its component at first is Figma's to say.** Code shows what it is
   given. A change of it is a line to do by hand, and code is never given `true` for it.
4. On a contract that exists the gap comes as a change in code, and sync draws it.

## The same button, once its gap was read

The button says `space-between` and is as wide as what is in it. There is no room to share
out then, and the browser shows the gap alone. Figma's word for `space-between` is an
automatic gap, and in a frame that hugs that is none: the set was 8 pixels narrower than
the component.

5. **`space-between` in a box that hugs along its line, has no least size there and has a
   gap, is `flex-start` with that gap.** It is what the browser shows, to the pixel. With
   no gap it stays `space-between`, so a contract that exists changes only where its set
   was wrong.
