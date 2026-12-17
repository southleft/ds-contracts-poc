# 0262. Props a package declares are named, with the key that reads them

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have full access here")
and of 2026-12-15 ("I trust you to keep going until we meet those goals"). The owner has not read it.

## What was wrong

A prop declared outside the project is not read (0113): React's own attributes would give every
component hundreds. The report counts them in one line under "Not carried": "5 props declared outside
the project (DOM attributes and the like)".

A project's own components over a library often take the library's props type as it is
(`export type BadgeProps = PolarisBadgeProps`). Then every prop that makes the component what it is
(`tone`, `size`, `progress`) is declared in the library's package. Polaris's Badge, read from an empty
folder on 2026-12-15, got a contract with no props and "all in agreement". The line named none of
the five and called them DOM attributes. The key that reads them, `code.props`, is in the beta guide
alone.

## Decision

**Where some of the props declared outside the project come from a package other than React's own
types, the line names them, six at most in the alphabet's order, and says to name them under
`code.props` to read them.**

- A prop from React's own types (`@types/react`) stays in the count alone, as before.
- The start pages' table of keys gains `code.props`.

## What it does not do

- It does not read such props by itself. Which of a library's props a set should have is the
  person's to say: a library's Button has some thirty.
