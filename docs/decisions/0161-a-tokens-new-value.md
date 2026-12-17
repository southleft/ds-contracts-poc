# 0161. A token's new value, and light and dark

- **Date:** 2026-12-13
- **Decided by:** the agent, on the owner's word that coverage is to be total ("I want it to
  be able to have total coverage, right?") and that the line cap goes to 15,000. It closes
  what [0072](0072-a-variable-worth-something-else.md) left open: a variable that is worth
  something else than its token is a difference.
- **Status:** decided

## What is wrong

The tool makes a Figma variable for a token, with the value the token has that day. The
token then gets another value in code. Every set bound to the variable keeps the old
color, both sides still read `{accent}`, and the report counts a match. "Not carried"
says so in one line (0072). The same holds the other way round: a designer changes a
variable, and no line says that code has another value.

For a system this is the change that matters most. It is one edit, and it moves every
component.

Light and dark are the same gap. A token is read with one value, in the light look, and a
variable is made with one value, in its collection's first mode. Seven of the 16 real
systems read so far have a dark theme in their stylesheets.

## What was decided

**First, one value a token.**

1. A token's value is a fact of its own, with two sides: what code's custom property is
   worth, and what the variable that stands for it is worth. The contract goes on naming
   tokens and holds no value.
2. The last agreed value of each token is kept beside the last agreed copies
   (`contracts/.base/`). With it the rule for every other fact holds: changed on one side,
   it goes to the other; changed on both, it is a conflict and a person names the side.
3. A change in code is written to the variable, in its collection's first mode, by the
   plugin. Only a variable that stands for the token is written to, and only where its
   value is a plain one. One that is an alias of another variable is named and left.
4. A change in Figma is written to the custom property's declaration, where a stylesheet
   the setup file names (`code.styles`) declares it once, with a plain value, and no build
   made that file (0073). The proof of 0088 cannot serve here: a token moves everything
   that uses it. The proof is that the browser then gives this token the new value and no
   other token another one. Elsewhere it is a line that says what to change by hand.
5. **With no last agreed value, nothing is written.** That is the first run in a file that
   had variables before, the case 0072 was about: a `--muted` of another system. The two
   values are said, and a person names the side.

**Then, modes.** The setup file names each further mode of Figma's and how code shows it:

```json
"code": { "modes": { "Dark": "[data-theme=dark]" } }
```

6. How code shows it is a class (`.dark`), an attribute, or
   `(prefers-color-scheme: dark)`. The reader puts the class or the attribute on the page's
   root and on everything around a mount, as a theme does, reads every token again, and
   takes it away. A mode is never guessed from a stylesheet.
7. A token then has one value a mode, and each is a fact of its own. The first mode of a
   variable's collection is the look at rest.
8. A mode a collection does not have is added to the tool's own collection
   (`figma.collection`) and to no other. Figma limits how many a file may have by the
   plan it is on: what Figma answers then is said.

**Which tokens.** Those the contracts of the run name, and what a variable of theirs is an
alias of, where code has a token for that too.

**Which variable.** Of several with the token's name, the one a layer of the run's sets is
bound to, else the one in the collection the setup names (`figma.collection`), else the
first. A new binding takes the collection's one too.

**Where it is kept.** `contracts/.base/tokens.json`, by token and mode. A run without
`--apply` writes nothing to it. `dsc check` reads code alone, so it says nothing of values.

**How it is said.** Under "Tokens", once for the run and not once a component: what differs,
what was written, and what is to be changed by hand. A value that differs ends `status` and
`sync` with code 1, as any other difference does. The line of 0072 goes.

## What it does not do

Rename or delete a variable, write to what an alias leads to where code has no token for
it, change a variable in a published library, or write a mode into code where the
stylesheet has no declaration of the token for that mode.

## How it is held

Unit tests over what is decided; the stand-in for Figma; and a step of the live loop that
changes a token in code and reads it in Figma, and changes the variable and reads it in the
stylesheet.
