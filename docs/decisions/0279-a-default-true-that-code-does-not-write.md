# 0279. A true/false prop that is true by default where code does not say so

Date: 2026-12-15. The agent's call, under the owner's word of 2026-12-11 ("you have
full access here") and of 2026-12-15 ("Yes, 16,500"). The owner has not read it. This
record was written before any code for it.

## What was wrong

PatternFly's project wraps the package's switch in a component of its own that hands every
prop on and writes no default. The package's class gives `isChecked: true` in its
`defaultProps`. By 0121 a true/false prop with no default written is left out at rest and given
as true where it is on: the switch was read on in both, `false` was never given, and the
report said "switching it changes nothing the look carries". The set was drawn switched on in
every variant, with "0 differ" and every picture the same, since the pictures hold the same
mounts. A wrong set that looked right.

## Decision

**A true/false prop that may be left out and has no default written is mounted once more at
rest, given as false** (`without: "=" + its name` on the case, in `renderPlan`). Where the
component left without it looks as it does given true, and not as it does given false, its
default is true (`trueByDefault` in core): `sync.ts` reads code once more with that default, so
the resting mounts give it true and the mounts where it is off give it false. Where neither
holds, it stays as 0121 has it.

On a contract that exists the default comes as a conflict, settled with `--prefer code`, and
the set is then drawn with the look it has off.

## What it costs

A dozen lines in core and in `sync.ts`, a line in `render.ts` that keeps the mount out of
what is told by mounts without a text, and a test.
