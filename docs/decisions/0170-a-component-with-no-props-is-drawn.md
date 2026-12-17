# 0170. A component with no props is drawn

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total. It takes
  back one sentence of [0036](0036-paste-and-copy.md).
- **Status:** decided

## What is wrong

A component with no props or states that Figma can show got no component in Figma, and a
line under "Not carried" said so. That was decided when a set was its properties. Since
then a component has a look, and others hold it as an instance
([0167](0167-a-component-inside-another.md), [0168](0168-a-prop-that-takes-another-component.md)).

Most icons have no props. The live loop met it: an icon with none, in a slot of another
component, agreed on every value, and the other component could not be drawn ("Plus has no
set in Figma yet"). No later sync would have settled it.

## What was decided

1. **Where the contract says a look** (it has an `anatomy`), a component is made in Figma
   with no properties, and drawn. This holds for sync and for Paste.
2. **Where it says none**, nothing is made, as before: there would be a gray box and
   nothing to say about it. The line names that reason too.
3. Nothing changes for a component that has a set. A folder that has such a contract and
   no set for it gets the component at its next `dsc sync --apply`, and the dry run says
   so.
