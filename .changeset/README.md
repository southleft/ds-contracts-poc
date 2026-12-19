# Changesets

This folder holds one small file for each change that a user of the tool will notice. The
files are read when a release is made, then removed. How releases are made is in
[docs/releasing.md](../docs/releasing.md).

Add one with:

```bash
pnpm changeset
```

Pick the packages your change touches and how much it moves them. The three packages,
`@dsc/core`, `@dsc/cli` and `@dsc/plugin`, always move together, so one choice moves all
three. Then write one or two plain sentences for the change log: what a user sees, not
how the code does it.
