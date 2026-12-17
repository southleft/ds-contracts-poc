// The picture on the home page: one component, its contract, its Figma set, and one value
// that changes in all three. The component is the fixture's Badge in its own stylesheet, the
// contract is the README's, and the change is the one the README reports.

import highlight from "highlight.js/lib/common";
import { mark } from "./header.mjs";

const TONES = ["neutral", "info", "success", "warning", "danger"];
const [WAS, IS] = ["space-3", "space-2"];

/** A value in a pane: what it was and what it is. Without scripts the picture shows the change made in code. */
const value = `<del>${WAS} </del><ins>${IS}</ins>`;

/** Code as text, with the changing token marked where it stands. */
function text(code, language) {
  if (!code.includes(WAS)) throw new Error(`site/home.mjs: "${WAS}" is not in the ${language} the home page shows`);
  const html = highlight.highlight(code.replace(WAS, "MOVING"), { language }).value;
  const line = (row) => `<span class="row${row.includes("MOVING") ? " moving" : ""}" style="--in:${/^ */.exec(row)[0].length + 2}ch">${row.replace("MOVING", value)}</span>`;
  return `<pre><code class="language-${language}">${html.split("\n").map(line).join("")}</code></pre>`;
}

export function picture({ css, tokens, contract }) {
  const size = /\.md \{[^}]*\}/.exec(css)?.[0];
  const root = contract.anatomy.root.styles;
  const excerpt = JSON.stringify({ root: { styles: root } }, null, 2);
  const px = (token) => new RegExp(`--${token}: (\\d+)px`).exec(tokens)[1];
  const badge = (tone, word) => `<span class="padded"><span class="fx-badge fx-${tone} fx-md">${word}</span></span>`;
  const pane = (side, name, at, shown, code) => `<section class="pane" data-side="${side}" data-at="${at}" aria-label="${name}">
<h2>${mark(side)} ${name}</h2>
${shown}${code}
</section>`;
  return `<div class="three" data-was="${WAS}" data-is="${IS}">
${pane("code", "React component", "changed", `<div class="ground"><div class="fx big">${badge("neutral", "Neutral")}</div></div>`, text(size, "css"))}
${pane("contract", "Contract", "after", "", text(excerpt, "json"))}
${pane("figma", "Figma set", "after", `<div class="ground"><div class="fx set">${TONES.map((tone) => badge(tone, tone)).join("")}</div></div>`, `<dl class="layer"><div><dt>Size</dt><dd>md</dd></div><div class="moving"><dt>Padding left, right</dt><dd>${value}</dd></div><div><dt>Gap</dt><dd>${root.gap.slice(1, -1)}</dd></div></dl>`)}
</div>
<div class="change">
<p id="told">Changed in code. <code>dsc sync --apply</code> carries it to the contract and to Figma.</p>
<p class="sides" hidden>Change it in <button type="button" class="btn" data-change="code">the code</button> <button type="button" class="btn" data-change="contract">the contract</button> <button type="button" class="btn" data-change="figma">Figma</button></p>
</div>
<style>.three { --pad-${WAS}: ${px(WAS)}px; --pad-${IS}: ${px(IS)}px; }</style>`;
}

/** The fixture's own stylesheet for the picture: its class names get a prefix, its tokens a box to live in. */
export const fixtureStyles = (css, tokens) =>
  `/* fixtures/ui: the Badge and the tokens, as they are there */\n.fx {${/:root \{([^}]*)\}/.exec(tokens)[1]}}\n${css.replace(/\.([a-z][a-z-]*)(?=[\s:{])/g, ".fx-$1")}`;
