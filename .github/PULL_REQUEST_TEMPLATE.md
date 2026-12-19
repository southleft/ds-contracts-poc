## What this changes

<!-- In plain words: what a user sees after this change that they did not before. Link the issue. -->

## What an existing contract reports after it

<!-- A new reading changes contracts that already exist. Say what they report, and how a user settles it. Write "nothing" if nothing. -->

## Checks

- [ ] `pnpm build`, `pnpm typecheck`, `pnpm size` and `pnpm test` pass
- [ ] A decision record in `docs/decisions/`, written before the code, if this changes what a user sees or the format
- [ ] `docs/spec.md` changed in this pull request, if the format changes
- [ ] A row in `packages/cli/test/cases.test.ts`, if this changes how CSS is read
- [ ] Both fixtures changed, if the look of one changes
- [ ] A changeset (`pnpm changeset`), if a user of the tool will notice. Minor or more if `PROTOCOL` changed
- [ ] For a change to the plugin or to anything that writes to Figma: run against a real Figma file (`pnpm loop`). Say so here.
- [ ] Nothing measured is committed: no reports, captures or screenshots
