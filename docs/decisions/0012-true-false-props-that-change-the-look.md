# 0012. True/false props that change the look

Date: 2026-12-06. Decided by the agent, under the owner's word of that day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

A true/false prop was always a true/false property in Figma, and such a property can only
show or hide a layer. So a prop that changes how the parts look (the fixture's
`fullWidth`, or a `selected`, a `compact`, a `loading`) was named `not carried`, and the
look with the prop on was not drawn at all.

## Decision

**A true/false prop can be drawn in Figma as a variant property with two options.** That
is what designers do for such a prop, and Figma still shows it as a switch. The contract
says so on the prop, where it already says how each prop is shown in Figma:

```json
{ "name": "fullWidth", "type": "boolean", "default": false,
  "bindings": { "figma": { "kind": "VARIANT", "property": "Full width" }, "code": { "prop": "fullWidth" } } }
```

- **The options** are `True` and `False`, named by the same rule as every label.
- **The look.** Such a prop is one of the things the look is told apart by, like an enum
  prop: a rule can name it (`"if": { "fullWidth": "true" }`), and Figma has variants for
  both.
- **In code** the reader mounts every combination of these props, with each other and
  with the options and states.
- **A fact for both sides.** How the prop is shown in Figma (`VARIANT` or `BOOLEAN`) is a
  fact the contract and Figma have. When it changes in the contract, sync takes the
  true/false property away and adds the variant property with its variants, or the other
  way round. When a designer makes the change in Figma, the contract takes it.
- **Proposed once, with the parts.** The first time code is rendered, a true/false prop is
  given the kind `VARIANT` when switching it changes what the look carries of elements
  that are there both ways, and brings or takes away none. After that it is the
  contract's: a person sets or removes `"kind": "VARIANT"` by hand.
- **Read from Figma.** A variant property whose options are exactly `True` and `False` is
  read as a true/false prop of that kind, not as an enum with two options.

## Outside the decision

- **A prop that shows a part and also changes the look** stays a true/false property: a
  part's `visible` needs one. What else it changes stays `not carried`.
- **A prop that starts to change the look later** is not turned into a variant by itself.
  The `not carried` line says how to do it in the contract.
- **Options with other labels** (`On`, `Off`) are not taken for true and false. The tool
  never adds or removes an option of such a property once it exists.
- **A component that fills.** With `fullWidth` on, the Button's own frame fills, and a
  variant has nothing to fill (record 0008). So that variant is drawn hugging, and looks
  like the one beside it. What is carried is the property and the fact.

## Changing it

A new numbered record in this folder.
