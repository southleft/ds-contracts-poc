# 0268. A family's variable made before the setup named its stand-in

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500", for the faults that systems read
cold turn up). The owner has not read it. This record was written before any code for it.

## What was wrong

Blueprint's sets were drawn in SF Pro, which Figma lists and draws no words in (0267). Its
font token got a variable worth "SF Pro", and that was recorded as agreed. Naming the
stand-in afterwards (`"figma.fonts": { "SF Pro": "Inter" }`) changed nothing: what comes
back from Figma is read in code's words, a stand-in as the family it stands for, and
"SF Pro" read back as "SF Pro", the same as code and the agreed value. "Nothing to write."
A probe of two components on 2026-12-15 held it.

## Decision

1. **A variable worth a family the setup file has Figma draw as another reads as that,
   not as the family**: `SF Pro, which the setup file has Figma draw as Inter` (`read` in
   `asCode` in `sync.ts`, `drawnAs` in `tokens.ts`).
2. **The variable is given code's value, through the table**, whatever was agreed
   (`stale` in `holdTokens`): a dry run says `give the variable ... in place of ...`, and
   `--apply` writes the stand-in. Every text bound to it follows.

## What it does not do

A family written on a layer as a plain value, not through a token, is not read this way:
the last agreed copy holds Figma's look in code's words, and cannot tell a layer at the
stand-in from one at the family. Such a set is removed and drawn again. It is named in
`docs/design.md` under the known limits.
