// The header the docs site and the playground share: its markup, here; its styles in
// assets/header.css; its theme and search in assets/header.js. It needs assets/tokens.css
// and nothing else of the site.

export const GITHUB = "https://github.com/southleft/ds-contracts";

/** The order a newcomer needs. `url` is the page's folder, counted from the site's root. */
export const NAV = [
  { key: "playground", label: "Playground", url: "playground/" },
  { key: "components", label: "Components", url: "components/" },
  { key: "start", label: "Start", url: "start/" },
  { key: "guide", label: "Guide", url: "guide/" },
  { key: "format", label: "Format", url: "format/" },
  { key: "how", label: "How it works", url: "how-it-works/" },
];

/** The mark: code, contract, Figma, in that order. A filled square is the one meant. */
export const mark = (...filled) =>
  `<span class="mark" aria-hidden="true">${["code", "contract", "figma"].map((side) => `<i${filled.includes(side) ? ' class="on"' : ""}></i>`).join("")}</span>`;

/** Phosphor's icons, the regular weight (@phosphor-icons/core 2.1.1, MIT). The playground has the same family. */
const ICONS = {
  "magnifying-glass": "M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z",
  sun: "M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm72,88a64,64,0,1,1-64-64A64.07,64.07,0,0,1,192,128Zm-16,0a48,48,0,1,0-48,48A48.05,48.05,0,0,0,176,128ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z",
  moon: "M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z",
  "github-logo": "M208.31,75.68A59.78,59.78,0,0,0,202.93,28,8,8,0,0,0,196,24a59.75,59.75,0,0,0-48,24H124A59.75,59.75,0,0,0,76,24a8,8,0,0,0-6.93,4,59.78,59.78,0,0,0-5.38,47.68A58.14,58.14,0,0,0,56,104v8a56.06,56.06,0,0,0,48.44,55.47A39.8,39.8,0,0,0,96,192v8H72a24,24,0,0,1-24-24A40,40,0,0,0,8,136a8,8,0,0,0,0,16,24,24,0,0,1,24,24,40,40,0,0,0,40,40H96v16a8,8,0,0,0,16,0V192a24,24,0,0,1,48,0v40a8,8,0,0,0,16,0V192a39.8,39.8,0,0,0-8.44-24.53A56.06,56.06,0,0,0,216,112v-8A58.14,58.14,0,0,0,208.31,75.68ZM200,112a40,40,0,0,1-40,40H112a40,40,0,0,1-40-40v-8a41.74,41.74,0,0,1,6.9-22.48A8,8,0,0,0,80,73.83a43.81,43.81,0,0,1,.79-33.58,43.88,43.88,0,0,1,32.32,20.06A8,8,0,0,0,119.82,64h32.35a8,8,0,0,0,6.74-3.69,43.87,43.87,0,0,1,32.32-20.06A43.81,43.81,0,0,1,192,73.83a8.09,8.09,0,0,0,1,7.65A41.72,41.72,0,0,1,200,104Z",
  "arrow-right": "M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z",
  copy: "M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z",
};
export const icon = (name) => `<svg class="icon" viewBox="0 0 256 256" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

/** Goes in <head>, before any stylesheet: the reader's own choice of theme, before a thing is drawn. */
export const EARLY = `<script>try{var t=localStorage.getItem("dsc-theme");if(t)document.documentElement.dataset.theme=t}catch{}</script>`;

/**
 * `link` turns a folder of the site into an address on this page ("../" for the playground).
 * The page's <html> needs data-root with what `link("")` gives: the search finds its index by it.
 * `current` is the key of the section, `exact` whether this is that section's first page.
 */
export function header({ link, current = "", exact = true, nav = NAV }) {
  const item = ({ key, label, url }) => `<li><a href="${link(url)}"${key === current ? ` aria-current="${exact ? "page" : "true"}"` : ""}>${label}</a></li>`;
  return `<a class="skip" href="#main">Skip to content</a>
<header class="top">
<a class="brand" href="${link("")}"${current === "home" ? ' aria-current="page"' : ""}>${mark("contract")}DS Contracts</a>
<nav aria-label="Main"><ul>
${nav.map(item).join("\n")}
</ul></nav>
<div class="tools">
<button type="button" class="tool find" id="search-open" hidden aria-label="Search" aria-haspopup="dialog">${icon("magnifying-glass")}<span>Search</span><kbd aria-hidden="true">/</kbd></button>
<button type="button" class="tool" id="theme" hidden>${icon("sun")}${icon("moon")}</button>
<a class="tool" href="${GITHUB}" aria-label="GitHub" title="GitHub">${icon("github-logo")}</a>
</div>
</header>
<dialog id="search" aria-labelledby="search-label">
<div class="search-bar">
<label id="search-label" for="q">Search the documentation</label>
<input type="search" id="q" autocomplete="off" spellcheck="false">
<form method="dialog"><button class="btn">Close</button></form>
</div>
<p id="found" role="status"></p>
<ol id="results"></ol>
</dialog>`;
}
