# 0196. A slot with no switch

- **Date:** 2026-12-13
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`an instance-swap property`. A slot is a prop that takes a component, and Figma has it as two
properties: whether it shows, and which component it is (0168). An icon button always shows its icon, so
its set has only the second. The component written from it had the kit's own sample icon built in and no
prop to give another, and the report said so under "Not carried". Seen on the kit's Icon Button on
2026-12-13.

## What was decided

- In a set a designer drew, an instance with a swap on it that nothing shows or hides is a slot that is
  always given. Its prop has the swap's name, and the contract says it has no switch:
  `"figma": { "kind": "INSTANCE_SWAP", "swap": "icon" }`. Figma is asked for no other property for it.
- In code it is a prop that has to be given: `icon: ReactNode`, with no question mark.
- A component with such a prop in code is drawn as before: with the switch, on at first.
