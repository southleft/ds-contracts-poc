// Writes .board/index.html: storyboards of the docs site, each a live frame of the built
// page. Left to right is the way a visitor walks; under each step stand its other states;
// the last rows are the same pages on a phone. `pnpm --filter @dsc/site dev` serves it at
// /.board/, beside the pages it shows. It is no part of the site.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { escape } from "./markdown.mjs";

/** A frame: the page, its name, what was decided there, and what is done to it once it is up (see `DO` below). */
const STEPS = [
  {
    step: "Arrive",
    frames: [
      ["", "Home", "One sentence, then the idea as a picture: a value changes on one side and the other two follow."],
      ["", "Home, changed in Figma", "The change can start on any side. The struck value is where it began.", "figma"],
      ["", "Home, no script", "The picture stands at the end of the change, as it does for who wants no motion. Every control that needs a script is gone.", "noscript"],
      ["", "The trailer does not load", "A line and a link to the video stand in its place.", "novideo"],
    ],
  },
  {
    step: "Choose",
    frames: [
      ["start/", "What do you have?", "A question and three answers. The filled squares are what you bring. The commands stand beside each, for somebody who only needs reminding."],
      ["limits/", "What it covers", "Linked from Home, from this choice and from the end of each walk, at full size."],
    ],
  },
  {
    step: "Walk",
    frames: [
      ["start/code/", "Start from code", "A walk: the steps stand beside it, each with the mark's square, and the one in view is filled."],
      ["start/code/#4-draw-the-sets-in-figma", "Typed and printed", "What you type is a panel with Copy. What the tool prints has a line down its side, wraps, and has nothing to copy."],
      ["start/code/#what-next", "The end of a walk", "What next, after what to do when a set does not look like its component."],
      ["start/figma/", "Start from Figma", "The third square. The same walk, the other way."],
      ["start/both/", "Start from both", "The first and the third."],
      ["guide/", "The guide", "The first hour is a walk too."],
    ],
  },
  {
    step: "Look something up",
    frames: [
      ["format/", "The format", "One page, since a program is written against it. Its sections stand beside it."],
      ["format/#8-the-looks-fields", "Its tables", "A wide table scrolls in its own box and keeps its first column."],
      ["format/", "Search", "Opens with / on every page. A hit says its section and its page.", "search"],
      ["format/", "Search, with no hits", "Says what was searched, and offers the pages.", "nohits"],
    ],
  },
  {
    step: "Go deep",
    frames: [
      ["how-it-works/", "How it works", "What it is for, what it looks like, what it does. The design is cut into pages, in groups."],
      ["how-it-works/sync/", "One section, one page", "Before and Next go through all of them in order."],
      ["how-it-works/#how-sync-decides", "An old address", "A link from before the design was cut lands on the section's new page."],
    ],
  },
  {
    step: "Help, or get lost",
    frames: [
      ["contributing/", "Contributing", "In the footer. Where things are in the repository stands at its end."],
      ["404.html", "No such page", "Three empty squares, what may have happened, and where to go."],
    ],
  },
];
const PHONE = [
  ["", "Home"],
  ["", "The three sides, one under another", "three"],
  ["start/", "What do you have?"],
  ["start/code/", "A walk, its steps folded"],
  ["start/code/", "Its steps open", "fold"],
  ["limits/", "A table as a list", "table"],
  ["format/", "Search", "search"],
  ["how-it-works/react/", "A long page"],
  ["404.html", "No such page"],
];

const frame = ([url, name, why, act = ""], phone = false) => `<figure class="${phone ? "phone" : "desk"}">
<figcaption><b>${escape(name)}</b> <a href="/${url}">/${escape(url)}</a>${why ? `<span>${escape(why)}</span>` : ""}</figcaption>
<div class="cut"><iframe title="${escape(name)}" data-src="/${url}" data-act="${act}" loading="lazy"${act === "noscript" ? ' sandbox="allow-same-origin"' : ""}></iframe></div>
</figure>`;

const html = `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Storyboards: the docs site</title>
<link rel="stylesheet" href="/assets/tokens.css">
<link rel="stylesheet" href="/assets/header.css">
<style>
body { padding: 2rem; width: max-content; }
header { max-width: 62rem; margin-bottom: 2rem; }
h1 { margin: 0 0 0.5rem; font-size: var(--t-2xl); }
h2 { margin: 0 0 1rem; font-size: var(--t-xl); }
.walk { display: flex; gap: 4rem; align-items: start; }
.walk > section { width: 800px; }
.phones { display: flex; gap: 2rem; align-items: start; }
figure { margin: 0 0 2.5rem; }
figcaption { min-height: 5rem; }
figcaption a { color: var(--act); font: var(--t-xs) var(--mono); margin-left: 0.5rem; }
figcaption span { display: block; color: var(--dim); font-size: var(--t-s); max-width: 44rem; }
.phone { width: 375px; }
.cut { border: 1px solid var(--edge); overflow: hidden; }
.desk .cut { width: 802px; height: 527px; }
.phone .cut { width: 377px; height: 762px; }
iframe { border: 0; display: block; background: var(--bg); }
.desk iframe { width: 1280px; height: 840px; transform: scale(0.625); transform-origin: 0 0; }
.phone iframe { width: 375px; height: 760px; }
</style>
</head>
<body>
<header>
<h1>The docs site, as a visitor walks it</h1>
<p>Each frame is the built page, live. Left to right is the path: arrive, choose, walk, look something up, go deep. Under each step are its other states. The phone is at the bottom.</p>
<p><button type="button" class="btn" id="theme">Show every frame in dark</button></p>
</header>
<div class="walk">
${STEPS.map(({ step, frames }) => `<section><h2>${escape(step)}</h2>\n${frames.map((one) => frame(one)).join("\n")}\n</section>`).join("\n")}
</div>
<h2>On a phone, 375 wide</h2>
<div class="phones">
${PHONE.map(([url, name, act]) => frame([url, name, "", act], true)).join("\n")}
</div>
<script>
const type = (doc, words) => {
  doc.querySelector("#search-open").click();
  const field = doc.querySelector("#q");
  field.value = words;
  field.dispatchEvent(new Event("input", { bubbles: true }));
};
const DO = {
  figma: (doc) => doc.querySelector('[data-change="figma"]').click(),
  search: (doc) => type(doc, "padding token"),
  nohits: (doc) => type(doc, "kubernetes"),
  novideo: (doc) => { doc.querySelector(".trailer source").dispatchEvent(new Event("error")); doc.querySelector(".trailer").scrollIntoView({ block: "center", behavior: "instant" }); },
  three: (doc) => doc.querySelector(".three").scrollIntoView({ behavior: "instant" }),
  fold: (doc) => (doc.querySelector(".side details").open = true),
  table: (doc) => doc.querySelector(".table").scrollIntoView({ behavior: "instant" }),
};
let theme = new URL(location).searchParams.get("theme") ?? "light";
const paint = () => {
  document.documentElement.dataset.theme = theme;
  document.querySelector("#theme").textContent = theme === "dark" ? "Show every frame in light" : "Show every frame in dark";
  for (const frame of document.querySelectorAll("iframe")) if (frame.contentDocument?.documentElement) frame.contentDocument.documentElement.dataset.theme = theme;
};
for (const frame of document.querySelectorAll("iframe")) {
  const act = frame.dataset.act;
  frame.addEventListener("load", () => { paint(); DO[act]?.(frame.contentDocument); });
  frame.loading = "eager";
  frame.src = frame.dataset.src;
}
document.querySelector("#theme").addEventListener("click", () => { theme = theme === "dark" ? "light" : "dark"; paint(); });
paint();
</script>
</body>
</html>
`;

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), ".board");
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, "index.html"), html);
console.log("site/.board/index.html. See it with: pnpm --filter @dsc/site dev, then http://localhost:4321/.board/");
