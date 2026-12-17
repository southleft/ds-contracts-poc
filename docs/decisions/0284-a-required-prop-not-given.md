# 0284. A required prop the tool does not give is named

Date: 2026-12-16. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-16 ("Keep this going throughout the night"). The owner has
not read it. This record was written before any code for it.

## What was wrong

Where a component does not render, the line says so and points at `code.wrapper`. Gestalt's
banner stopped because a prop it requires was not given (0283), and the line sent the user
looking for a theme or a provider. Nothing said which required prop the tool had left out.

## Decision

**Where a new component does not render, the line names each prop code requires that the tool
does not read, with the reason** (`required` on a prop not carried, set in `readComponent`;
said in `unbuilt` in `sync.ts`): "Code requires props the tool does not give it: message
(content other than children)." A user can then name it under `code.attributes` with a sample
(`code.samples`), or under `code.props`, or know it is a type the tool does not read.

## What it costs

Three lines and a test.
