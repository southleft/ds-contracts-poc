# 0227. A set that was deleted and still answers

- **Date:** 2026-12-14
- **Decided by:** the agent
- **Status:** decided

## What is wrong

`deleted-set-answers`. Figma hands over a component set by its id for some time after it was
deleted, with `removed` false and no page above it (seen on 2026-12-14, through the plugin and
through Figma's own connector). The tool asked for `removed` alone. So status compared the
contract with a set nobody can see, and a sync wrote to it.

## What was decided

A set counts only where it stands on a page. One that does not is gone, and the report says what
it says for any set that is: bring it back in Figma, or take its id out of the contract to have
a new one made.
