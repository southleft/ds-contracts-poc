# 0005. Text case, decoration and alignment

Date: 2026-12-06. Decided by the agent. The owner was shown the choice with a
recommendation and answered, the same day:

> You don't have to ask me these questions. I trust your recommendations on what you think
> is best. We're aiming for the highest fidelity, and we're looking for nearly, if not
> fully, identical matches aesthetically. However it takes to get there, I know it could be
> a hill climb, but I want to move with your recommendations for all of this. I am using
> the highest-level frontier model for coding at the maximum level, so I trust you more
> than I would trust myself at this point.

This widens [0001](0001-vocabulary-v1.md), whose text list ends at letter spacing. The
owner was shown text case and decoration. Alignment is added here by the agent, because
a text that is wider than its words (see the record on size) looks wrong without it.

## Decision

A text carries three more fields. None takes a token.

| Field | Written as | In Figma |
|---|---|---|
| `text-transform` | `none`, `uppercase`, `lowercase` or `capitalize` | the text's case: as typed, upper, lower, title |
| `text-decoration-line` | `none`, `underline` or `line-through` | the text's decoration: none, underline, strikethrough |
| `text-align` | `left`, `center`, `right` or `justify` | the text's horizontal alignment |

- **In code** each is read from the element that holds the text. `text-align` reads
  `left` for `start` and `right` for `end`. A decoration is drawn through everything
  inside the element that sets it, so the nearest element above that sets one counts.
- **In Figma** each is read from the text layer and written to it.

## Outside the decision

Each of these reads `can't compare`:

- Two decorations at once, an overline, and a decoration's own color, style or thickness.
- Small caps and any other case Figma or CSS has that is not one of the four.
- A text in Figma with more than one case, decoration or alignment.

Text that runs right to left is not handled: `start` is taken for `left`.

## Changing it

A new numbered record in this folder.
