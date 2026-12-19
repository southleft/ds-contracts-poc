# 0400: A starter to clone

**Status:** decided on 2026-12-18. The owner asked where a person sees the code side today, and suggested a public Storybook, or a
starter with React components, a Figma library and a component viewer, so that a team without a design system has something to use
once it clones the repository. The agent recommended a starter in the repository and a page of the docs site that shows it, and no
Storybook. The owner then said: "Yeah, let's create a starter design system. [...] Let's make it fairly robust. Like, let's make it
match [...] as closely as we can to what we have in the component playground. So that way they can see the likeness between what's
in the playground and what they can actually do with the system itself. And then we can get some reuse out of the work that you've
done there." A public Figma library of the starter, and putting the site on the web, are his.

## What was missing

The code side could be seen in two places: the fixture on GitHub, and the playground. Neither is a design system a team takes and
uses. The fixture is the proving ground: it grows with what the tool learns to carry, so its button has a sheen and a dashed ghost
line, its alert a pattern picture and the word "now" in its title, its toast two marks on its border. It holds no contracts on
purpose (0006): the loop starts from code, and its eleventh step makes contracts from Figma for components that are in code. The
playground's library is closer, but it is a part of a page, read from that page's build.

## The decision

1. **The starter is the playground's twenty components** (`starter/`): Avatar, Badge, Button, Checkbox, Switch and Tag; Alert,
   MenuItem, Person, SettingRow, Stat, TextField and Toast; Comment, NavBar, PlanCard and SignInForm; BillingPage, SettingsPage and
   TeamPage. The same code and the same look, so what a person tries in the playground is what they get. The sixteen that stood in
   `playground/library` move to `starter/src`, and the playground's build reads them from there: one copy (rule 1). Button, Badge,
   Alert and Toast are the fixture's, copied byte for byte, and a test holds that they stay so; the fixture keeps its own, since it
   is the proving ground and the loop works on it. So the starter's Button has the fixture's sheen and dashed ghost line: what the
   playground shows. The tokens are a copy of the fixture's `tokens.css`, the team's to change.
2. **Its contracts are committed**, with their last agreed copies in `contracts/.base/`, as a team's own would be. They are made by
   `dsc generate` from the starter's code, at the widths the playground shows them at (320px, and 720px for the bar and the three
   pages). Its setup file names no Figma file: a person names one of their own and runs `dsc sync --apply`, which draws the twenty
   sets there, each page made of instances of the sets it uses. "The fixture holds no contracts" stands as it is: that is the
   fixture, and the starter is another folder. Nothing of the fixture, its Tailwind twin or the loop changes, so `pnpm loop` is as it
   was.
3. **It is no package of the tool and no surface.** Like the fixtures, the site and the playground it is a member of the workspace,
   so that `pnpm install` gives it React and the `dsc` command. Rule 2's three packages stay three. Nothing in `packages` imports
   from it.
4. **The gallery is a page of the docs site, "Components"** (rule 6 allows two side surfaces, and a Storybook would be a third).
   It shows each component live in every variant of its set, beside the set and the contract, by the playground's levels, with the
   playground's words for each (`src/page/library.ts`). The site holds no engine and builds no React: the playground's build, which
   runs the tool already, also makes the gallery. It copies the starter, runs `dsc sync --apply` for each contract on an empty
   stand-in for Figma (0160), in the playground's order, smallest first, as a person's first sync into their own file would, and
   then `dsc status`. A component that does not agree ends the build. The page draws the set as the playground draws the stand-in's,
   and says that it is a stand-in. Where there is no playground build, the site has no Components page, as it has no Playground
   entry.
5. **A test holds the starter's contracts to its code** (`packages/cli/test/starter.test.ts`): `dsc status` in a copy against code
   alone, then `dsc sync --apply` into an empty stand-in and `dsc status` again. A new reading that moves a contract fails it, and
   the starter is brought up to date in the same change, as a team's contracts would be by the next `dsc sync`.

## What it does not do

- No picture of a real Figma set is committed or shown: nothing measured is committed (rule 4). The set on the page is the
  stand-in's, drawn from the committed contract.
- The playground makes its own contracts from the code each time it is built, as its page starts from code; it does not read the
  starter's committed ones. Both are made by the same engine from the same code.
- The starter is not published as a package or a template of its own. It is used from a clone of the repository, or copied out of
  it with the CLI installed from the packed file (`docs/beta-guide.md`).
