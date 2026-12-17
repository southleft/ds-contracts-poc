# 0168. A prop that takes another component: an icon that is swapped, a slot that is filled

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total and that the
  limits a user will expect not to meet are closed first. It is the second half of the third
  of the six ([0167](0167-a-component-inside-another.md) is the first).
- **Status:** decided

## What is wrong

A button takes an icon (`startIcon={<Check />}`), a card takes a footer. Today a person
names such a prop under `code.attributes` and it is gone from the contract and the set, or
does not, and it is read as a text: the set shows the words "Start icon" where an icon
belongs. Icon or section props were set aside that way in at least 5 of 16 real systems. In
Figma both are ordinary: an instance-swap property, and a slot. A designer's set with one
gets a line under "Not carried".

## What was decided

1. **The setup file says which props they are, and what fills them.** The type does not: in
   code a label and an icon are both a `ReactNode`. `code.slots` names the prop, for every
   component or for one file as `code.attributes` does (0133), and the contract of the
   component it is shown with:

   ```json
   "slots": { "startIcon": "ui.icon", "src/Card/Card.tsx:footer": "ui.button" }
   ```

2. **A fourth type of prop.** `"type": { "slot": "ui.icon" }`: it takes a component, and is
   shown with that one. Its default is `false`, with nothing in it, or `true`.
3. **For the look it is a question of yes or no.** The component is mounted with it and
   without it, as with a true/false prop that shows a part. Everything that holds for such a
   prop holds here: the part it shows, what else it changes, and `"kind": "VARIANT"` where
   the rest of the component changes with it.
4. **The part is a component part (0167)**, with the prop it comes from:
   `"icon": { "component": "ui.icon", "slot": "startIcon", "visible": { "prop": "startIcon" } }`.
5. **In Figma it is two properties**, as designers make it by hand: a true/false property
   that shows the layer, and an instance swap on it, whose default is the set of the
   component it is shown with. Their labels are the prop's, and the prop's with "swap".
6. **Which component a designer swaps in where the set is used** is theirs, and is no
   difference. Which one the set itself shows by default is a fact, and is compared.
7. **A slot that takes anything** (Figma's own slot property) is the same prop with a
   component to show in it. Reading one a designer made, and drawing one, is a step after
   this one, and is said as not carried until then.

## What it does not do

Guess. A `ReactNode` prop nobody named is read as content, as before (0068), and the report
says how to name it.

## How it is held

Rows of the case table; the stand-in for Figma with both properties; a step of the live
loop; and the icon props of real systems that are set aside today, drawn and looked at
beside the browser.
