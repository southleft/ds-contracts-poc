// What the site is made of: which file of the repository stands on which page. It holds
// file names, headings and addresses; the pages' words are read from the repository.

export { GITHUB, NAV } from "./header.mjs";
/** What the trailer's first picture shows, for a page shared somewhere. Its address, its poster and its caption are the README's. */
export const POSTER_ALT = "The trailer's poster: DS Contracts. Change the code, the contract or the Figma set. The other two follow.";

/** Files that get one page each. A `walk` has its steps beside it. */
export const PAGES = [
  { src: "docs/start-from-code.md", url: "start/code/", section: "start", walk: true, have: ["code"] },
  { src: "docs/start-from-figma.md", url: "start/figma/", section: "start", walk: true, have: ["figma"] },
  { src: "docs/start-from-both.md", url: "start/both/", section: "start", walk: true, have: ["code", "figma"] },
  { src: "docs/start-from-the-starter.md", url: "start/starter/", section: "start", walk: true, have: [] },
  { src: "docs/beta-guide.md", url: "guide/", section: "guide", walk: true },
  { src: "docs/spec.md", url: "format/", section: "format" },
  { src: "CONTRIBUTING.md", url: "contributing/" },
];

/** Where each section of the README stands, since it is no page of its own. */
export const README = {
  "What it changes for your team": "",
  "What it looks like": "how-it-works/",
  "What it does": "how-it-works/",
  Install: "start/",
  "Three ways to start": "start/",
  "What it covers": "limits/",
  "Where things are": "contributing/",
  Contributing: "contributing/",
  "How it compares": "",
  License: "",
};

/**
 * The groups of the design that stay off the site unless SITE_DECISIONS=1, as the decision
 * records do: working notes, and the full lists of limits. "What it covers" has what a
 * reader needs of those, and docs/design.md has them whole.
 */
const NOTES = "Project record";
const LISTS = "The full lists of limits";
export const LOCAL = [LISTS, NOTES];
/**
 * docs/design.md, cut into pages. A page begins at the heading, or the paragraph, that
 * starts with `from`, and runs to where the next one begins, so nothing is left out. With
 * no `title` its first heading is its title; with `over` too, the title stands in its place.
 */
export const DESIGN = "docs/design.md";
export const CUTS = [
  { from: "What it is for", url: "how-it-works/", title: "How it works", nav: "Overview" },
  { from: "Decisions the owner has made", url: "how-it-works/settled/", group: NOTES },
  { from: "One shape: facts", url: "how-it-works/facts/", group: "What a contract holds", nav: "Facts" },
  { from: "The contract file", url: "how-it-works/contract/", group: "What a contract holds" },
  { from: "The look", url: "how-it-works/look/", group: "What a contract holds" },
  { from: "The setup file", url: "how-it-works/setup/", group: "Reading and writing" },
  { from: "One reader and one writer per side", url: "how-it-works/react/", group: "Reading and writing", title: "Reading and writing React", nav: "React" },
  { from: "Figma: the interface", url: "how-it-works/figma/", group: "Reading and writing", title: "Reading and writing Figma", nav: "Figma" },
  { from: "The plugin and the bridge", url: "how-it-works/plugin/", group: "Reading and writing" },
  { from: "Five commands", url: "how-it-works/commands/", group: "Running it" },
  { from: "How sync decides", url: "how-it-works/sync/", group: "Running it" },
  { from: "What the report says", url: "how-it-works/report/", group: "Running it" },
  { from: "Named gaps", url: "limits/named-gaps/", group: LISTS, title: "Named gaps: the interface", over: true },
  { from: "The look", url: "limits/named-gaps-look/", group: LISTS, title: "Named gaps: the look", over: true },
  { from: "Known limits the tool does not report", url: "limits/not-reported/", group: LISTS, title: "Not reported: the interface", over: true },
  { from: "The look, in code", url: "limits/not-reported-code/", group: LISTS, title: "Not reported: the look in code", over: true },
  { from: "The look, in Figma", url: "limits/not-reported-figma/", group: LISTS, title: "Not reported: the look in Figma", over: true },
  { from: "Not checked anywhere yet", url: "limits/not-checked/", group: LISTS },
  { from: "Known limits of the bridge", url: "limits/bridge/", group: LISTS, nav: "Limits of the bridge" },
  { from: "Stages", url: "how-it-works/stages/", group: NOTES },
  { from: "Calls the owner has not confirmed", url: "how-it-works/calls/", group: NOTES, nav: "Unconfirmed calls" },
  { from: "Made while building Stage 3", url: "how-it-works/calls-stage-3/", group: NOTES, title: "Calls the owner has not confirmed: Stage 3", nav: "The same, Stage 3" },
  { from: "From Stage 4, made by", url: "how-it-works/calls-stage-4/", group: NOTES, title: "Calls the owner has not confirmed: Stage 4 and after", nav: "The same, Stage 4 on" },
];
/** The groups beside those pages, in the order a reader needs them. */
export const GROUPS = ["", "What a contract holds", "Reading and writing", "Running it", ...LOCAL];

/** Where a walk leads, and why one would go there. A third entry is the link's words, where they are not the page's title. */
export const NEXT = [
  ["limits/", "What is kept in step, what stays in code, and how to get a good result."],
  ["how-it-works/sync/", "What happens when two sides change, and when nothing is written."],
  ["format/", "What each line of a contract means."],
  ["playground/", "Change one side of a component and see the other two follow."],
  ["contributing/#report-a-set-that-does-not-look-like-its-component", "What to send when the report does not explain it.", "A set still looks wrong"],
];

/** Every file here is a decision record. Off the site unless SITE_DECISIONS=1. */
export const DECISIONS = "docs/decisions";

/** Working notes that stay off the site. A link to one becomes plain text. */
export const INTERNAL = /^docs\/(handoff\.md|demo-stage-[^/]*\.md)$/;

/**
 * Links in the decision records that already lead nowhere. Each is shown as plain text, so
 * the build can fail on any new one. Take a line out when its record is put right.
 */
export const KNOWN_DEAD = [
  ["docs/decisions/0124-a-part-a-variant-shows-and-a-text-with-no-words.md", "0084-an-element-that-is-not-there.md"],
  ["docs/decisions/0125-a-percent-of-a-box-that-fills.md", "0050-shown-at-a-declared-width.md"],
  ["docs/decisions/0156-a-drawing-given-another-size.md", "0139-which-drawing-a-part-is.md"],
  ["docs/decisions/0174-placed-against-a-box-further-up.md", "0103-the-place-the-browser-gave-it.md"],
  ["docs/decisions/0177-a-field-is-not-sized-by-its-words.md", "0166-the-words-in-a-field.md"],
  ["docs/decisions/0237-a-row-whose-only-item-is-hidden.md", "0211-where-two-words-are-as-true.md"],
  ["docs/decisions/0243-a-color-token-in-a-shadow.md", "0211-where-two-words-are-as-true.md"],
  ["docs/decisions/0249-a-length-token-in-a-shadow.md", "0211-where-two-words-are-as-true.md"],
];

/**
 * Words of the repository the site shows otherwise: [file, words, what stands there instead].
 * Each points to a list of limits by its name, and a build that has the lists (`lists`)
 * leaves them as they are. A line whose words are gone does nothing: take it out then.
 */
export const HELD = [
  ["docs/design.md", `gets no line: what is left of it is listed under "Known limits"\n`, "gets no line\n", "lists"],
  ["docs/design.md", `\nSee "Named gaps" and "Known limits".\n`, "\n", "lists"],
  ["README.md", "what it carries, and its known limits.", "and what it carries.", "lists"],
  ["CONTRIBUTING.md", ` under "Known limits the tool does not report"`, "", "lists"],
];
