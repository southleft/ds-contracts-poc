// Writes .board/index.html: storyboards of the playground, each a live frame of the built page in a real state. Left to right is the first
// round as a visitor makes it; under each step stand its other states; the last row is the page on a phone. `pnpm --filter @dsc/playground
// board` writes it and serves it at http://localhost:4173/board/. It is no part of the site.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** What a browser or a network does now and then, and an address cannot ask for: the page as it is, with one thing taken from it before it starts. */
const WITHOUT = {
  data: `window.fetch = () => new Promise(() => {})`,
  network: `window.fetch = () => Promise.reject(new Error("offline"))`,
  map: `delete Element.prototype.computedStyleMap`,
  answer: `window.Worker = class { postMessage() {} terminate() {} }`,
  worker: `window.Worker = class { postMessage() { setTimeout(() => this.onerror({ message: "" })) } terminate() {} }`,
};
/** A frame: the address, its name, what was decided there, and what is missing in it. */
const STEPS = [
  {
    step: "Arrive",
    frames: [
      ["", "All three agree", "The library on the left, the live component and its set side by side, and the three texts under them. The card comes first: it is made of a Badge and a Button, so it says most."],
      ["#button", "An atom", "A set of 90 variants starts at a size that can be read, at the variant the component is in."],
      ["#billingpage", "A pattern", "A page made of four components, which are made of others."],
      ["", "Before the script is there", "All but the component's own picture is in the page from its first byte. Nothing moves when the script takes over.", "data"],
      ["", "The network fails", "One line and one button.", "network"],
      ["", "No script", "The three can be read. What needs a script is gone.", "script"],
      ["", "A browser without what the tool reads with", "Said at once, in the bar. The three can still be looked at.", "map"],
    ],
  },
  {
    step: "Change something",
    frames: [
      ["#badge/padding", "Changed in code", "Amber is a change, and a word always goes with it. The bar counts with the tool's own number, and its button says where the change goes."],
      ["#badge/padding", "The tool is loading", "About 6 MB, once. It is said while a person waits.", "answer"],
      ["#plancard/button", "Changed in a part", "The Button is changed and the card differs. The library marks everything else the Button is in."],
      ["#badge/radius", "Changed in Figma", "The same bar, the other way."],
      ["#badge/option", "Changed in the contract", "Neither side has the new tone yet, and each says so."],
      ["#button/size", "An option the contract lacks", "The contract says which combination its words are about."],
      ["#badge/shadow", "A change the tool does not carry", "All three still agree, and the bar says what the tool leaves alone, in the tool's words."],
      ["#badge/padding", "The tool cannot start", "What stopped, and a way to try again.", "worker"],
    ],
  },
  {
    step: "Sync",
    frames: [
      ["#badge/padding/synced", "Carried to the other two", "Green marks what sync wrote, in the order it travels: the contract, then the side that follows. The change itself stays amber."],
      ["#badge/option/synced", "With something left by hand", "The tool writes what it can prove. The rest is a list for a person, and the bar stays amber."],
      ["#badge/rename/synced", "A rename reaches the contract only", "Code keeps its word and Figma has its own. The bar names only what was written."],
      ["#alert/room/synced", "The Alert", "One that fills is shown at the width its setup file declares."],
    ],
  },
  {
    step: "Decide",
    frames: [
      ["#badge/conflict", "Two sides changed the same thing", "No side is favored. The two that changed are offered first, each by its value."],
      ["#badge/conflict/figma", "Figma's was kept", "The address holds the answer too, so a page of the docs can link to it."],
      ["#badge/delete", "Removed in Figma", "The tool holds a deletion back. The button says what it removes and where."],
      ["#badge/delete/synced", "Removed everywhere", ""],
    ],
  },
  {
    step: "Make a mistake",
    frames: [
      ["#badge/mistake", "The component does not build", "The last picture that worked stays, and says that it is that. There is no sync until it builds."],
      ["#badge/comma", "The contract is no JSON", "The line is worked out from what the tool says, and the cursor goes there."],
    ],
  },
];
const PHONE = [
  ["", "Arrive"],
  ["#badge/padding", "Changed in code"],
  ["#badge/padding/synced", "Carried"],
  ["#badge/conflict", "A conflict"],
  ["#badge/option/synced", "Left by hand"],
  ["#badge/mistake", "A mistake"],
  ["#alert/corners", "The Alert, in Figma"],
];

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const frame = ([hash, name, why, lacks], phone = false) => `<figure class="${phone ? "phone" : "desk"}">
<figcaption><b>${escape(name)}</b> <a href="/playground/${hash}">${hash || "/playground/"}</a>${why ? `<span>${escape(why)}</span>` : ""}</figcaption>
<div class="cut"><iframe title="${escape(name)}" data-src="${WITHOUT[lacks] ? `/board/without-${lacks}.html` : "/playground/"}${hash}"${lacks === "script" ? ' sandbox="allow-same-origin"' : ""}></iframe></div>
</figure>`;

const html = () => `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Storyboards: the playground</title>
<link rel="stylesheet" href="/playground/tokens.css">
<link rel="stylesheet" href="/playground/header.css">
<style>
body { padding: 2rem; width: max-content; }
header { max-width: 62rem; margin-bottom: 2rem; }
h1 { margin: 0 0 0.5rem; font-size: var(--t-2xl); }
h2 { margin: 0 0 1rem; font-size: var(--t-xl); }
.walk { display: flex; gap: 4rem; align-items: start; }
.walk > section { width: 902px; }
.phones { display: flex; gap: 2rem; align-items: start; }
figure { margin: 0 0 2.5rem; }
figcaption { min-height: 5rem; }
figcaption a { color: var(--act); font: var(--t-xs) var(--mono); margin-left: 0.5rem; }
figcaption span { display: block; color: var(--dim); font-size: var(--t-s); max-width: 44rem; }
.phone { width: 377px; }
.cut { border: 1px solid var(--edge); overflow: hidden; background: var(--panel); }
.desk .cut { width: 902px; height: 564px; }
.phone .cut { width: 377px; height: 814px; }
iframe { border: 0; display: block; background: var(--bg); }
.desk iframe { width: 1440px; height: 900px; transform: scale(0.625); transform-origin: 0 0; }
.phone iframe { width: 375px; height: 812px; }
</style>
</head>
<body>
<header>
<h1>The playground, as a visitor walks it</h1>
<p>Each frame is the built page, live, with the tool running in it. Left to right is the first round: arrive, change something, sync, decide, make a mistake. Under each step are its other states. The phone is at the bottom. A frame starts when it comes into view and stops when it is gone, since each has a whole tool in it.</p>
<p><button type="button" class="btn" id="theme">Show every frame in dark</button></p>
</header>
<div class="walk">
${STEPS.map(({ step, frames }) => `<section><h2>${escape(step)}</h2>\n${frames.map((one) => frame(one)).join("\n")}\n</section>`).join("\n")}
</div>
<h2>On a phone, 375 wide</h2>
<div class="phones">
${PHONE.map((one) => frame(one, true)).join("\n")}
</div>
<script>
let theme = new URL(location).searchParams.get("theme") ?? "light";
const button = document.querySelector("#theme");
const paint = () => {
  document.documentElement.dataset.theme = theme;
  button.textContent = theme === "dark" ? "Show every frame in light" : "Show every frame in dark";
  for (const frame of document.querySelectorAll("iframe")) if (frame.contentDocument?.documentElement) frame.contentDocument.documentElement.dataset.theme = theme;
};
const seen = new IntersectionObserver((all) => {
  for (const { target, isIntersecting } of all) {
    if (isIntersecting === target.hasAttribute("src")) continue;
    if (isIntersecting) target.src = target.dataset.src;
    else target.removeAttribute("src");
  }
}, { rootMargin: "200px" });
for (const frame of document.querySelectorAll("iframe")) {
  frame.addEventListener("load", paint);
  seen.observe(frame);
}
button.addEventListener("click", () => { theme = theme === "dark" ? "light" : "dark"; paint(); });
paint();
</script>
</body>
</html>
`;

export function board() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const out = path.join(here, ".board");
  mkdirSync(out, { recursive: true });
  const page = readFileSync(path.join(here, "dist/index.html"), "utf8");
  for (const [name, script] of Object.entries(WITHOUT)) writeFileSync(path.join(out, `without-${name}.html`), page.replace("<head>", `<head>\n<base href="/playground/">\n<script>${script}</script>`));
  writeFileSync(path.join(out, "index.html"), html());
}
