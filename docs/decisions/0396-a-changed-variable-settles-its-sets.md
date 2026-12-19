# 0396: A changed variable settles its sets

**Status:** decided by the agent on 2026-12-18, under the owner's standing word to make the calls.

## What was wrong

`a banner that kept its old height`. Coinbase's banner was drawn while the shared file's `space-2` was another system's 8px. The next sync gave
the variable code's 16px. Figma grew the padding bound to it, but the boxes inside, which fill a frame that hugs, kept the height they had: the
text's column stood 28px high with 44px of words in it, and every banner was 16px short. The facts agreed; the pictures did not.

## The decision

After the plugin gives variables new values (`writeTokens` in the plugin's `look.ts`), every set the tool made or wrote to (its `dsc` or
`dsc-names` note) that has a layer bound to a changed variable is settled, as a write to the set is (`settle`). Sets a person made and never
synced, and sets bound to none of the variables, are not touched.
