# 0051. The owner hands the stage's evaluation over, and its budget grows

Date: 2026-12-07. This record holds the owner's words of that evening and how his
coordinator reads them. The words are his. The reading is the coordinator's, written
down as the coordinator's. Where the two part, his words stand, and he is asked.

## What was asked

At 5:00 PM Central on 2026-12-07 the coordinator asked the owner two things. The piece
"Parts shown only when their text is given" does not fit under the 10,000 source lines
of Stage 3 (rule 3): 147 lines were left, and the piece was estimated at about 155 for a
first build and 200 to 260 once it has been read twice. So: may Stage 3 go to 10,300
source lines, and may its tests be larger than its source? And earlier that day, whether
the owner would run the stage's demo.

## What the owner said

At 9:18 PM Central, in full:

> Just go. You don't need my permission. If you had enough smarts, then you would do the
> evaluation yourself. That is the purpose of round-tripping. You could go and self-heal.
> If something doesn't look right, you can go back and rectify it and determine what the
> issue is that needs to be resolved. You don't need me for this.

## How the coordinator reads it

1. **Yes to the question of 5:00 PM.** Stage 3 may go to 10,300 source lines, and its
   tests may be larger than its source.
2. **The stage's demo and its evaluation are the agents' now.** They run it, they look,
   they find the cause of what does not look right, they fix it and they look again.
   The owner is not asked to run steps or to accept them.
3. **It is no word to merge.** Nothing is merged.

## What changes in the repository

- `scripts/size.mjs`: the budget of Stage 3 is 10,300 source lines, and it no longer
  fails where tests are larger than source. Nothing else in it changes.
- `CLAUDE.md`, rule 3: the number, and that Stage 3's tests may be larger than its
  source. The other stages' numbers, and that going over needs the owner's yes, stand.
- `CLAUDE.md`, rule 7: a pointer to this record. Its words stand.
- `docs/handoff.md`: the owner's words under what he has said, and the reading under
  what his coordinator decided.

## What does not change

Every other rule. In particular: nothing measured is committed, no side surfaces, one of
each, Figma is written only through this project's plugin and only in the file the setup
file names, and no merge without the owner's word. The evaluation the agents make of the
stage is kept outside the repository, like every other look.
