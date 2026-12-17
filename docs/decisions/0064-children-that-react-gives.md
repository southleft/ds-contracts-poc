# 0064: `children` that React's own types give

Date: 2026-12-10. The agent's call, under the goal for a private beta ("Yes, code
first"). Not read by the owner yet.

## What was seen

The first real component drawn into Figma was the first system's `Kbd`. Every value
matched, and the set was eighteen empty boxes: no text. The component takes its
content as `children`, and it gets that prop from React's types for the element
(`ComponentProps<'kbd'>`), not from a type of its own. The reader leaves out every
prop declared outside the project, so `children` was among "277 props declared
outside the project". All 24 contracts made from that system have one part and no
text. A Button drawn from them would have no label.

A system that types its props this way is common. For the beta's promise (code
first, the tool draws the set) this is the first thing in the way.

## Decision

1. `children` is read though React declares it, in two cases: the contract already
   has a prop bound to it, or the contract is new.
2. A new contract keeps it only where a render shows its sample text. Where no mount
   shows it, or the component does not render with it (an `<input>` throws when it
   is given children), the component is rendered again without it, and the prop is
   counted among the props declared outside the project, as before.
3. After that the contract says it. A person who wants it otherwise takes the prop
   out of the contract, or writes it in.

## Why not the others

- **Always read it.** A component whose root is an `<input>` then renders nothing at
  all, and a separator gets a text.
- **A key in the setup file.** It differs from component to component, and a first
  user would not know to set it. `code.attributes` (0063) is for what a person knows
  about a system; this the render knows.
- **Read it from how the component passes its props on.** That is guessing from
  code's shape, and it breaks on the first helper function.

## What it does not do

- A contract made before this has no `children`. Add the prop by hand, or delete the
  contract and its last agreed copy and generate it again.
- It tells nothing about content that is not text. A card is drawn with the word
  "Children" in it.
- No other prop React declares is read this way. `disabled` stays as it was (the
  setup file names it).

## Cost

A component that takes `children` from React and shows none is rendered twice in the
run that writes its contract.
