# 2 · Contract Specification

> **Current state (2026-08-30).** This is the **universal-contract** field
> reference (`*.contract.json`). It still ships. The v1 proof envelope is
> recipe-IR ([docs/32](32-recipe-ir-pivot.md)), which is not this schema.
> Product v1 is incomplete (F1).

One contract per component, at `contracts/<component>.contract.json`. The authoritative schema is defined in Zod at `scripts/contract-schema.ts`; `npx tsx scripts/emit-schema.ts` emits `contracts/contract.schema.json` so editors validate contracts inline (every contract's `$schema` field points at it).

## Parent-owned component placement

A nested component reference can carry `absolutePlacement: {left, top}` for one
fixed position, or `absolutePlacementByCombination: {props, rows}` for a complete
finite input domain. Each table row contains `values`, `left` and `top`. Tuple
values follow `props` order and use canonical strings, including `"false"` and
`"true"`; `null` means an omitted optional input. Enum and boolean VARIANT axes
are supported, with an explicit native unset option for defaultless optional
inputs. All tuples must appear exactly once, up to 64 combinations. Duplicate,
missing, unknown or conflicting tuples refuse. The two placement fields are
mutually exclusive.

Offsets are CSS pixels from the direct parent's padding edge. The parent must
be explicitly positioned, and the child must be an ordinary generated component
without competing geometry or a placement wrapper. React CSS Modules and inline
React preserve the child root; native variants retain an instance of the same
child main. The table requires one component root and does not infer responsive
constraints or interaction behavior. Static HTML and Web Components refuse this
placement model by name. This additive optional field leaves existing contract
behavior unchanged; live stateful conversion remains subject to the V1 ledger.

## Conditional child text inputs

A nested reference can carry `component.textPropsByCombination`, keyed by the
child's canonical text prop name. Each value is `{props, rows}`: `props` names
the ordered parent VARIANT axes, and each row has their canonical `values` and
a literal string `value`. Every reachable tuple must appear exactly once.
Tables support up to eight axes, 4096 rows, and 65,536 characters per value.
Duplicate, missing, unknown, or conflicting inputs refuse.

`null` omits the child input and preserves its existing default behavior; `""`
is an explicit empty edit. A string such as `"{label}"` remains literal text,
not a link to a parent prop. Fixed inputs, other argument tables, and caller
content cannot also supply the same input. Required child inputs cannot be
omitted.

Both React emitters use the child's public code alias, including `children`,
without duplicating the child component. Native compilation sets an existing
TEXT property on that same child instance. A NONE-only input retains its named
native limitation. HTML and Web Components refuse this table. Automatic
proposal requires matching source ownership and complete observed tuples;
the field alone does not establish source fidelity or live Figma verification.

## Top-level fields

| Field | Type | Purpose |
|---|---|---|
| `id` | `ds.<kebab-name>` | **Stable canonical identity. Never renamed.** Display names can change on either side; the `id` is what survives. |
| `name` | string | Display/export name (`Button`). Drives the code export and the canvas component set name. |
| `version` | semver string | Bumped when the contract changes. The unit of change management. |
| `status` | `draft` \| `stable` \| `deprecated` | Governance lifecycle. |
| `description` | string | Usage intent. Flows into Storybook autodocs and (phase 2) the canvas component description — the same sentence in both surfaces, from one source. |
| `semantics` | `{ element, role? }` | The HTML element the code renderer uses, and the ARIA role if it differs. |
| `props` | `Prop[]` | The canonical API. See below. |
| `states` | `("hover" \| "focus-visible" \| "disabled")[]` | Interaction states the component must support. Drives CSS pseudo-class rules (code) and, in phase 2, variant pseudo-state frames (canvas). |
| `anatomy` | `Record<partName, Part>` | Named internal parts with **token bindings** — where all styling decisions live. |
| `a11y` | object | Executable accessibility requirements (`focusVisible`, `minHitArea`, `contrast`). Phase 1 records them; later phases enforce them. |
| `bindings` | `{ figma: { representation?, statePreviews?, absentVariants?, anchors }, code: { anchors } }` | **Schema 17.** The contract-level per-surface bindings — the same `bindings.<surface>` namespace every prop and slot uses, hoisted to the document. Everything one tool owns lives under its own key (identity anchors, canvas representation, canvas-only state previews); the vendor-neutral core carries no tool name at any level. See [Bindings](#bindings--per-surface-anchors-and-canvas-facts). |

## Props

Each prop declares its canonical name, type, default — and **bindings**, which describe how the one canonical prop manifests on each side. This is the Code Connect idea folded into the source of truth:

```jsonc
{
  "name": "variant",
  "description": "Visual prominence of the action.",
  "type": { "enum": ["primary", "secondary", "danger"] },   // or "boolean" or "text"
  "default": "primary",
  "bindings": {
    "design": {
      "kind": "VARIANT",                    // variant | boolean | text | instance-swap
      "property": "Variant",                // canvas component property name
      "values": { "primary": "Primary", "secondary": "Secondary", "danger": "Danger" }
    },                                      //  ^ canonical value → canvas variant value
    "code": { "prop": "variant" }           // React prop name
  }
}
```

Rules of thumb:

- **The canonical value set lives here and only here.** Canvas spelling (`"Primary"`) and code spelling (`"primary"`) are *renderings* of the canonical value.
- `"text"` props map to `children` in code and a text property on the canvas.
- `"boolean"` props map to the native attribute where the element supports it (`disabled` on `<button>`), otherwise a `data-*` attribute.

## Anatomy & token bindings (v2 — composition)

Anatomy is a **nested tree** of named parts (CEM's slots/parts, Curtis's anatomy). Every part can carry **token bindings** (CSS property → DTCG token reference — the CSS Module and the canvas node styling are both generated from these; there is no handwritten style layer), a **layout** block (`display`/`direction`/`align`/`justify` → flexbox on the code side, auto-layout on the canvas side), and one of three composition roles:

| Part field | Meaning | Code output | Canvas output |
|---|---|---|---|
| `component: { id, props? }` | Fixed instance of another contract; `props` spelled canonically, mapped through the *child's* bindings | imported `<Child prop="…">` | nested instance with properties set |
| `slot: { name, accepts?, acceptsMode?, min?, max?, required?, bindings?: { figma?: { property? } } }` | Constrained insertion point; `accepts` lists contract IDs resolved via anchors | `children` / `ReactNode` prop | instance-swap slot property (Slot-utility default) whose preferred values are the accepted contracts' component keys; optional parts get a `Show X` boolean |
| `content: { prop }` | Text bound to a declared text prop | `{title}` in the part's element | text node linked to the text property |
| `codeOnly: [{ state?, channel, value, reason }]` | **v18 — a capture-side receipt, never hand-authored.** State-plane facts the computed capture observed on this part and the contract grammar refused (a nested part's `focus-visible` `outline-width` — `Part.states` carries plain colour-kind refs only below the root; a state delta outside every mintable kind). Written by `extract/computed` fusion, preserved by promote | ignored (the code surface already renders the real CSS) | repeated verbatim as `capture`-kind **code-only facts** — `bundle.codeOnlyFacts`, the plugin run report, the set's `ds_contracts/codeOnlyFacts` plugin data — so a dropped focus ring is named where the designer reads |

Parts with none of these are structural (frames/elements containing `parts`). `optional: true` renders conditionally in code and toggles visibility on the canvas. Composition rules: part names are unique per contract; cycles and unknown contract refs **fail the build**; sync scripts emit in dependency order. See docs/08 for the design rationale.

For React output, a nested `component` reference can also carry `parts`: these
are caller-owned children passed through the child's unique `children` slot.
Their property references resolve against the parent contract, and nested
component references retain their own implementations and state. The child
slot must be unconstrained: required content, arity bounds and restricted
acceptance need separate projection support. Competing text, slot, content or
repeat declarations are refused. An empty `parts: {}` supplies an empty React
Fragment; omission leaves children unset. Slot `defaultContent` remains
design/story sample content, never a runtime default. The Figma generator can
populate the child's existing native slot, replacing its design defaults only
on that instance. It preserves parent property scope and child typography,
including supported flex and grid layouts. The writer and graph readback support
caller slots below inherited wrappers. Readback follows those wrappers against
the selected main's hierarchy and allocation stamps, then verifies caller-owned
content separately. This deeper-slot rule has regression coverage; a fresh
application journey remains unqualified. Full-width children
require a definite column or grid context; grid content must fit declared or
managed rows. Caller-owned text inside a child slot stays directly editable on the canvas; Figma cannot bind it to a parent TEXT property, so the native generator lowers such a mapping to canvas content and reports it as editable canvas text. Exposing
eligible direct child controls does not create arbitrary property aliases across
nested instances. This writer path has test-host coverage; live canvas behavior,
automatic source integration and reverse reconstruction remain unqualified.
HTML and Web Components emission still refuse caller parts.

`component.initialProps` supplies mount-only values to the child's declared
`bindings.code.initial.prop`. Keys are canonical child enum property names;
values are canonical literals or `{parentEnum}` references. Each side retains
its own public code spelling, including booleans. Omission leaves the child's
initializer unset; changes after mounting do not reset state. Ordinary
`component.props` still targets the controlled input, which takes priority when
both are supplied. Root references and repeated instances currently refuse
`initialProps`, as do HTML and Web Components emission. Figma compilation can
project finite enum initializers into fresh-mount design variants: an omitted
parent value uses the child's declared initializer default when present, and a
supplied controlled value wins. The authored initializer mapping remains in the
compiled instance specification. This static projection does not implement React
state lifetime on the canvas or qualify reverse reconstruction. Child and parent
state inputs must have compatible native variant bindings; text and Boolean
property aliases remain unsupported.

```jsonc
"anatomy": {
  "root": {
    "tokens": {
      "background-color": "{color.action.{variant}.background}",
      "padding-inline":  "{space.inset-x.{size}}",
      "border-radius":   "{radius.control}"
    },
    "states": {
      "hover":  { "background-color": "{color.action.{variant}.background-hover}" },
      "disabled": { "opacity": "{opacity.disabled}" }
    }
  },
  "icon": { "slot": true, "optional": true }
}
```

**Substitution:** a `{propName}` placeholder inside a token path expands over that enum prop's values. `{color.action.{variant}.background}` with `variant: primary|secondary|danger` produces three CSS rules (`.variant-primary { … }` etc.). One placeholder per reference in phase 1.

**The integrity gate:** at generation time, every reference — *after* expansion — must resolve to a real token in `tokens/`. A binding to a nonexistent token fails the build with the exact contract path and missing token named. The contract and the token set cannot silently disagree.

## Events (v6 — the interaction surface)

A contract can declare **what interactions exist** without ever describing how they're implemented:

```jsonc
"events": [{
  "name": "toggle",
  "bindings": { "code": { "prop": "onToggle" } },   // code-only, by declared fidelity limit
  "trigger": "trigger",                              // the anatomy part that fires it
  "toggles": {                                       // optional: a generatable toggle
    "prop": "state",                                 // enum prop being flipped
    "between": ["closed", "open"],                   // activation flips within this pair
    "aria": "expanded"                               // → aria-expanded on the trigger
  }
}]
```

What each surface does with this:

- **Code (generated):** an optional callback prop (`onToggle?: () => void`), and — when `toggles` is present — the complete toggle: an uncontrolled `useState` fallback (so the component is interactive out of the box), the controlled/uncontrolled resolution (`stateProp ?? internal`), a click handler on the trigger, and the ARIA state attribute. Values of the toggled enum *outside* the pair render `aria-*="mixed"` and resolve to the pair's second value on activation — exactly Checkbox's `indeterminate`.
- **Design (description only):** the canvas cannot run behavior, so events surface as component-description text (`Event (code): onToggle — …`) in the properties panel. A declared fidelity limit, like animation.
- **Differ:** the callback is contract API. Deleting `onToggle` from code is `code BEHIND` (eval: `detect-code-removed-event`); a handwritten `onX` prop the contract doesn't declare is `code AHEAD` like any other prop.

Guardrails, enforced at build time: a trigger part must be a `<button>` (keyboard activation comes from the platform, not a bolted-on handler), `toggles.prop` must be an enum containing both `between` values, and event prop names must be `on*` and collision-free.

**What events deliberately do NOT cover:** drag, typeahead, focus trapping, animation timing — behavior whose truth can't be verified on both surfaces. That stays a hand-written layer, and the contract refuses to pretend otherwise.

## v7 additions — the expressiveness round

Five features from the second schema gauntlet, each shipped with a consuming contract and eval coverage.

**Element by prop.** `semantics.elementByProp: { prop, map }` lets the rendered HTML element follow an enum prop. Heading's `level` maps `"2" → h2`; code emits an `ELEMENT_MAP` lookup and renders a dynamic tag (`semantics.element` is the fallback). The canvas is unaffected — text nodes carry no element semantics, a declared fidelity boundary. The element vocabulary now includes `h1`–`h6`. Build-time guardrails: the prop must be a declared enum, the map must cover every value, and every mapped element must be in the vocabulary.

**Layout by prop.** `Part.layoutByProp: { prop, map }` applies per-enum-value layout overrides merged over the base `layout`. Partial coverage is the point — only deviating values appear (ChatMessage: `sender=user` flips `direction: row-reverse` on the root and `align: end` on the body → right-aligned user messages). Code emits the override under the root's enum class; the canvas resolves it per variant at compile time — reversed directions, which have no auto-layout equivalent, render as the same children in reversed order. Overrides support display/direction/align/justify and parent-owned `grow` with optional `growBasis: "zero"`; `overlap` remains invariant. Omitted `growBasis` preserves the existing content basis (`flex: 1 1 auto`). Explicit zero basis allocates remaining space equally (`flex: 1 1 0px`) and clears automatic minimum sizes. New Figma primary-axis fill observations use the explicit zero basis. Component instances accept only these placement fields on a proven generated single root; their internal layout remains child-owned. Unproven hosts, competing minimum-size/flex declarations, overlays and grid children refuse. See [D.111](23-known-limitations.md#d111-primary-axis-fill-can-vary-with-a-prop). The driving prop is a declared enum, or an optional boolean with an omitted VARIANT plane — the condition `tokensByProp` already has: the omitted plane is the base layout and the drawn `false`/`true` planes are the map keys (a checked state that re-aligns a part). A required boolean has no omitted plane and is refused.

**Conditional literal styles.** `Part.stylesWhen: [{ prop, equals?, styles }]` applies literal CSS — never tokens — when a prop matches. Boolean conditions ride the per-boolean data attribute the generator already emits (`.root[data-is-disabled] { … }`; native `disabled` uses `:disabled`); enum conditions ride the root's enum class. The whitelist is deliberately tight (position/insets/z-index/overflow/text-overflow/white-space/display/opacity/pointer-events/transform/transition/flex-direction/justify-content/align-items/cursor/text-decoration): anything with a token vocabulary belongs in `tokens`, and a brace-wrapped value here is refused by name. Fidelity: v1 applies nothing on the canvas — boolean properties can bind visibility, not style — a declared code-side surface, like events.

**Overlay parts.** `Part.overlay: { placement: top | bottom | start | end }` renders the part out of flow, attached to one edge of the root — Tooltip bubbles, Combobox popups. Code: `position: absolute` with placement-derived insets and `position: relative` on the root. Canvas: `layoutPositioning: 'ABSOLUTE'` with placement-derived constraints, including through the amend path. Guardrails: the root cannot be an overlay, and an overlay part cannot also `grow` or `overlap`.

**Structured props.** `type: { arrayOf: Record<field, 'text' | 'number' | 'boolean' | { enum: string[] }> }` declares a list-of-records prop (Breadcrumbs items, Select options). Code-only by declared fidelity limit — the canvas has no list-of-records property type — so the design binding is `{ "kind": "NONE" }` with no `property`, and every design-side consumer (figma generator, differ, diagnose) skips the prop rather than reporting it behind. Code renders `items?: Array<{ … }>`: no default destructure (undefined means "not provided", never a silent `[]`) and excluded from `...rest`. Guardrails: `arrayOf` ⇔ `kind: "NONE"` in both directions, no defaults, at least one field. For a repeated child, scalar fields match the named child prop's type; an enum field declares a nonempty subset of that child's canonical enum. Samples must use the declared choices. React applies the child's code-value binding when forwarding each item. Figma and other static projections render the observed `repeat.sample`; changing a React array does not establish live design-side collection editing. The proposer admits observed per-item enums only when a known child supplies the domain and each item's choice remains constant across parent variants. Otherwise it retains separate child instances for existing property threading.

## Complete joint paint bindings

`anatomy.root.tokensByCombination` carries a complete token table over two
optional enum properties with no defaults. Each entry has `props: [a, b]` and
`rows: [{ values: [aValue, bValue], tokens: { channel: "{token.path}" } }]`.
A `null` tuple member means the property is omitted; it never adds a public enum
value or changes a runtime `null` mapped to a named canonical value. Every named
and omitted Cartesian tuple is required, including `[null, null]`.

The initial supported subset is resting background, text and border color on
one ordinary root. Both axes need explicit Figma `unsetValue` planes. All rows
carry the same channels, and those channels cannot also appear in another base,
per-property, state, conditional or joint binding. Nested parts, component or
shape roots, icon/meter/repeat roots, outside-layout strokes, overrides,
interaction states, missing or duplicate tuples and substituted token refs
refuse before emission. Other channels retain their existing named refusal.

React CSS Modules, inline React, static CSS and shadow CSS select the same row;
the native compiler resolves it for each variant. Native return preserves bound
token identities only with full Cartesian observations and corroborated optional
axis metadata. Extra axes must be fully observed and independent of the paint.
Missing bindings, paint opacity and unsupported root structures cannot certify
a lossless table. See [D.97](23-known-limitations.md#d97-complete-joint-paint-tables-preserve-both-omitted-planes)
for the decision, evidence and remaining live qualification.

## Grid layout (declared tracks and managed row flow)

`layout.display: "grid"` joins the flex vocabulary, carrying the **declared-track
subset** of CSS grid — the half the canvas round-trips byte-exactly
(`layoutMode: "GRID"`, probed in [docs/research/grid-recon-probes.md](research/grid-recon-probes.md);
grammar pinned in [docs/research/layout-grammar-proposal.md](research/layout-grammar-proposal.md), G1–G7).

**Tracks and gaps (G1).** `layout.columns` is required; `layout.rows` is required
unless `layout.flow: "row"` is present. Both are arrays of
track objects — exactly one of `{"px": n}`, `{"fr": n}` (both may be fractional),
or `{"fit": true}` (the canvas HUG track; its exact code spelling is
`fit-content(100%)`, P14). Zero and negative values are schema-invalid: the
Plugin API *silently rewrites* 0px/0fr tracks (P2b), so the schema refuses what
the platform would corrupt. `layout.gap` is the independent `{row, column}` px
pair (or token refs) — there is deliberately NO single-`gap` shorthand in the
contract; proposers lower the CSS shorthand into the pair with a named receipt.
The flex-only fields (`direction`/`justify`/`align`/`wrap`) are schema-invalid
together with `display: "grid"`.

**Child placement (G2/G3).** A part whose parent declares grid carries
`placement: { row, column, rowSpan?, columnSpan?, alignX?, alignY? }` — 0-based
anchors (CSS emission adds the +1; contracts never store 1-based lines), spans
validated against track count and occupancy *before* emit (the two P3 canvas
throw classes, checked contract-side), and a 4-value align vocabulary
(`auto | start | center | end` → `AUTO | MIN | CENTER | MAX`; STRETCH/BASELINE
are refused — stretch is spelled as fill sizing, the canvas default for placed
parts). `grow` is schema-invalid inside a grid parent (the API silently ignores
it — a dead fact is never minted). Overlay parts keep the out-of-flow grammar
inside grid parents (P13) and must not also carry `placement`.

**Named areas are slot anchors (G4).** `layout.areas: { name: rect }` makes each
area name simultaneously a slot name and a placement rect — the CONTRACT owns
the names (the canvas has no native area names; both surfaces carry the rect).
Emitted as `grid-template-areas` + `grid-area: name` when the areas tile
rectangles per CSS rules, lowered to `grid-row`/`grid-column` longhands
otherwise (named LOWERED). An empty area renders the shared placeholder
convention on both surfaces so the grid's shape stays visible.

**Refusals by name (G7).** The solver half of CSS grid is refused, each with its
probe dead-end, via the `GRID_REFUSALS` registry
(`packages/schema/src/contract-schema.ts`): `grid-track-percent`,
`grid-track-minmax`, `grid-track-zero`, `grid-auto-fit-minmax`,
`grid-flow-column`, `grid-flow-dense`, `grid-subgrid`, `grid-implicit-tracks`,
`grid-align-stretch-keyword`, `grid-baseline-align`, `grid-negative-line`,
`grid-child-grow`. Conformance pins nine of these as measured cases
(`conformance/MANIFEST.json`, `grid-*` REFUSED rows).

**Managed row sizing.** With `flow: "row"`, optional `autoRows` supplies one
track object for each row beyond the declared `rows` list. For example:

```json
{"display":"grid","columns":[{"fr":1}],"rows":[{"fit":true},{"fit":true}],"autoRows":{"fit":true},"flow":"row"}
```

React emits the two explicit tracks and `grid-auto-rows: fit-content(100%)`.
The native compiler and caller-content comparison writer materialize enough
explicit Figma rows for the supplied children. The main stays empty when it
has a root content slot. Native metadata retains the original declared rows
and the extra-row rule; reverse extraction validates the observed tracks
against that recipe before restoring it. Removing supplied content drops only
derived rows, retaining explicitly declared empty rows and their gaps.

This is a **managed content operation**, not automatic native CSS behavior.
Adding children directly in Figma beyond its declared rows can leave content
misplaced. Readback refuses an inconsistent row declaration; the companion
must regenerate the track count for the changed content. Existing contracts
without `autoRows` keep their previous behavior. Column flow, dense placement,
repeating implicit-track lists and unresolved intrinsic keywords remain
unsupported. `autoRows` requires forward row flow, and fractional tracks still
require a definite axis rather than intrinsic sizing.

**Conversion boundary.** CSS-module extraction and native extraction both
carry supported grid tracks, gaps and forward row flow. Native extraction
also checks the compiler-owned content carrier before restoring a single React
root. Mixed automatic/explicit placement and unqualified overflow remain
refusals. These shared rules do not qualify arbitrary CSS or complete the
source-derived React Card journey; see [current status](CURRENT.md).

## State previews (`bindings.figma.statePreviews`, v8; spelled `figmaStatePreviews` until schema 17)

Interaction states are declared once (`states` + per-state token overrides on `anatomy.root.states`) and rendered per surface at that surface's fidelity: code gets real `:hover`/`:focus-visible`/`:disabled` CSS; the canvas — which cannot run pseudo-classes — gets nothing by default. Real systems hand-build "State=Hover" variant axes to fill that gap, and those rot (all four drift-research pilots carry them). `bindings.figma.statePreviews: true` makes the design generator own that axis instead: a `State` variant axis (`Default`, `Hover`, `Focus Visible`, …) where each non-default state applies the state's token overrides on top of the variant's base bindings. This is the mirror image of code-only events: events are code-only, state previews are canvas-only, and the code surface is completely unaffected.

Bounds and refusals: previews multiply only the *primary* enum axis (the one the overrides substitute — `{color.action.{variant}.background-hover}` names `variant`); every other axis sits at its default. The opt-in is refused by name when the contract declares no states, when any declared state has no root token overrides (its preview would render identically to Default), when overrides substitute more than one enum prop, or when a prop already binds the design property `State`. Fidelity notes: `opacity` binds directly; the focus outline renders as a bound stroke (outline-offset has no canvas equivalent).

## Bindings — per-surface anchors and canvas facts

```jsonc
"bindings": {
  "figma": {
    "representation": "component",   // optional; "native" = the concept IS a canvas capability, no set is generated
    "statePreviews": true,            // optional; the canvas-only State preview axis (see above)
    "absentVariants": [               // optional; the combinations the design does NOT draw (see below)
      { "variant": "ghost", "size": "lg" }   // ONE complete tuple over every variant axis, never a pattern
    ],
    "anchors": { "fileKey": "…", "componentSetKey": "…", "nodeId": "4:412" }
  },
  "code": {
    "anchors": { "importPath": "src/components/Button", "export": "Button" }
  }
}
```

`absentVariants` (additive, optional; [docs/23 §D.40](23-known-limitations.md)) declares the variant combinations a designer's set does not draw — a component set is often not the full Cartesian product of its axes. Each entry is **one complete tuple** over the contract's variant axes (every enum prop and every `VARIANT`-bound boolean, keyed by prop name; an enum value, a JSON boolean, or `null` for an axis's `unsetValue` option), listed in canonical order — tuples in the product's enumeration order; the order of keys inside a tuple is not part of validity. It is a canvas fact only: the Figma writer emits no variant for a listed combination, the exact variant projection expects the product minus the list **exactly** (a set with no declaration is still held to the full product), and the code surfaces do not read it — they render any prop combination by composition (`undrawn-combination-rendered-by-composition`, named in the emitted component). `validateContract` refuses by name a tuple outside the product, an incomplete or duplicate tuple, a non-variant axis, a non-canonical order, the default combination, a list that erases an axis value or the whole product, a list that leaves more combinations undrawn than drawn (`absent-variants-mostly-undrawn`), a product above 4,096 combinations (`absent-variants-product-too-large`), and the field together with `statePreviews` or a `native` representation.

One rule, at every level of the document: a fact that only one tool owns is spelled under `bindings.<surface>` — on a prop (`bindings.figma.property`, `bindings.code.prop`), on a slot (`bindings.figma.property`), and, since schema 17, on the contract itself. The surface keys are the same short names the prop level established (`figma`, `code`); a DTCG-style `$extensions` bag was considered and rejected because the design surface is a first-class conformance target of this spec, not a foreign extension, and two namespacing conventions in one document would be worse than one. Unknown surface keys are refused by name: a misspelled surface must never pass as a new tool, so adding a surface is a schema change.

`anchors` is the DTCG `$extensions` dual-ID pattern applied to components. After phase 2 first generates the canvas component set, its stable identifiers are written back here (`node scripts/anchors-writeback.mjs`). From then on, renames on either side never fork identity — parity checks match by anchor, not by name.

`bindings.code.runtime` is an optional, strict retained-runtime identity. Its
fields are `version: 1`, `kind: "custom-element"`, and three distinct lowercase
`sha256:…` references: `artifactRevision` binds the original runtime's verified
files, `interfaceRevision` binds its full source interface, and `bindingRevision`
binds the qualified Contract projection. It contains no path, executable code,
loader or authority to fetch a dependency. Existing contracts omit it unchanged.

The host resolves those identities from trusted, hash-checked artifacts; the
existing React emitter then mounts the original custom element through a tested
React 19 adapter. Original typed properties, lifecycle, shadow DOM and refs are
retained, not inferred from captured pixels. The initial lowering requires the
exact qualified Contract and actual token-value revisions. Unsupported changes
refuse instead of returning an unchanged runtime and claiming adoption. Other
targets currently refuse retained-runtime contracts, including composed
dependencies; qualified canvas emission and editable style channels remain
unfinished. The native story examples are not substituted for original source
stories. This additive identity is not evidence of a completed round trip.

A canvas runtime marker is untrusted data. It may corroborate an existing
host-owned baseline and journal revision, but must never introduce or change a
runtime dependency. The pure identity-preservation guard checks this before
code-adoption provenance is stamped; native canvas integration is not yet wired.

**Schema 17 migration (v16 → v17).** Four tool-specific fields used to leak outside the namespace; the schema now refuses each of them by name, with the new spelling in the message, and `ds-contracts migrate <dir>` (`npx tsx packages/cli/src/cli.ts migrate . --quiet` for the whole repo) rewrites a tree in place — key order preserved, every other byte untouched:

| v16 spelling | v17 spelling |
|---|---|
| `figmaRepresentation` | `bindings.figma.representation` |
| `figmaStatePreviews` | `bindings.figma.statePreviews` |
| `anchors.figma` | `bindings.figma.anchors` |
| `anchors.code` | `bindings.code.anchors` |
| `<part>.slot.figmaProperty` | `<part>.slot.bindings.figma.property` |

Nothing was loosened or tightened: the same fields are required, optional and typed exactly as before — they moved.

## Versioning & change policy

- Any change to `props`, `states`, `anatomy`, or `a11y` bumps `version` (semver semantics: added optional prop = minor; removed/renamed prop or value = major).
- Contract changes land as PRs. The PR diff *is* the design-system change review — one artifact, reviewable by designers and engineers alike.
- Phase 3's promotion flow generates these PRs from drift detected on either surface.

## Schema evolution

The schema itself will grow (composition/nesting, layout block, behavior/events, multi-placeholder substitution are known gaps — see [architecture doc](01-architecture.md)). Schema changes happen in `packages/schema/src/contract-schema.ts` (the repo's `scripts/contract-schema.ts` is a re-export shim), are reflected by `npx tsx scripts/emit-schema.ts && npm --prefix packages/schema run build` (`npm run schema:fresh` refuses a stale projection), and follow the schema's own semver: an added optional field is a minor; removing, renaming or repurposing a field is a **major**, and a major ships three things together — the old spelling refused *by name* with the new spelling in the message, a codemod (`ds-contracts migrate`) that rewrites every committed contract, and a `BREAKING` entry in the CHANGELOG. Schema 17 (the `bindings` hoist above) is the first such major; the seven schema bumps of July 2026 (v9 → v16) were additive.


### Qualified caller INSIDE strokes

A generated native root may declare paired `border-color` and `border-width`
`instanceRootInputs`. `component.rootOverrides` must provide both token refs
together. They paint an INSIDE foreground ring on the same host, preserving
layout dimensions, padding, descendant identity and default omission. They do
not imply a layout border or reuse OUTSIDE outline semantics. Exact finite
caller contexts, source ownership, positioning and foreground ordering must be
qualified; arbitrary caller styles remain refused. HTML and Web Components
continue to refuse this root-input API.

REST dump 1.73 and plugin dump 1.83 add `sourceStrokeStack`, the unfiltered
original paint array with original indices, visibility, float color/alpha and
alias IDs, plus `sourceStrokePattern`. The inside path requires one visible
NORMAL SOLID entry and a positively observed empty dash pattern, INSIDE
alignment and non-layout sizing. The REST reader applies the API's empty-array
default for omitted `strokeDashes` at the typed read boundary and records
`defaulted: true`; null or malformed patterns remain unknown. The native
reader requires the actual `dashPattern` array. Neither a missing dump field
nor a representative hex color qualifies historical captures.

Both React emitters use the existing foreground stroke-ring lowering. With
neither input supplied, no ring, position or isolation is added. Native writes
set INSIDE, the exact width, non-layout sizing and an empty dash pattern, and
independent readback verifies paint count, color, alpha, alignment, sizing,
pattern and absence of invented aliases. Unresolved source aliases stay
explicitly unqualified for native binding; literal write/readback is not a
claim of source binding fidelity.
