// Makes the site in site/dist from the Markdown in the repository. A link that leads
// nowhere, on the way in or in the pages that come out, ends the build. So does private
// text in the public build, which is every build without SITE_DECISIONS=1.
//
//   SITE_URL         the site's address, once it has one: for the links a share or a search needs
//   SITE_DECISIONS   1 also makes the decision records' pages, the design's working notes and its full lists of limits.
//                    Not for a public address.
//   PLAYGROUND_DIST  the playground's build, where it is not playground/dist

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EARLY, icon, mark } from "./header.mjs";
import { fixtureStyles, picture } from "./home.mjs";
import { article, page, trailer, walk } from "./layout.mjs";
import { escape, inline, parse, plain, relative, render, sections } from "./markdown.mjs";
import { CUTS, DECISIONS, DESIGN, GROUPS, HELD, LOCAL, NAV, NEXT, PAGES, README } from "./pages.mjs";

const SITE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(SITE);
const DIST = path.join(SITE, "dist");
// Made here and put in place at the end: a build that fails leaves the last good site,
// and two at once (dev is running) do not read each other's half.
const OUT = path.join(SITE, "node_modules", `.dist-${process.pid}`);
const withRecords = process.env.SITE_DECISIONS === "1";

const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
process.on("exit", () => rmSync(OUT, { recursive: true, force: true }));
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

// ---------- Read every file, and say where each of its headings stands ----------

const records = !withRecords
  ? []
  : readdirSync(path.join(ROOT, DECISIONS))
      .filter((name) => name.endsWith(".md"))
      .sort()
      .map((name) => ({ src: `${DECISIONS}/${name}`, url: `decisions/${name.slice(0, -3)}/`, section: "decisions" }));

const source = { root: ROOT, dead: new Set(), problems: [], shown: new Set(["README.md", DESIGN, ...[...PAGES, ...records].map((p) => p.src), ...(withRecords ? [DECISIONS] : [])]) };
const open = (src) => parse(HELD.reduce((text, [file, words, instead, lists]) => (file === src && !(lists && withRecords) ? text.replace(words, instead) : text), read(src)), src, source);

/** Page by address: `title`, the `tokens` it shows, its `section`, and what its kind needs. */
const pages = new Map();
/** For each file: the page it begins on, and the page each heading stands on where that is another. */
const stands = new Map();
const add = (p) => pages.set(p.url, p).get(p.url);

for (const p of [...PAGES, ...records]) {
  const { tokens, title } = open(p.src);
  // The site's name is on every page already.
  const short = title.replaceAll("`", "").replace(/^DS Contracts: (.)/, (_, first) => first.toUpperCase());
  add({ ...p, title: short, tokens });
  stands.set(p.src, { url: p.url, at: new Map() });
}

/** Cuts tokens before each one `begins` says yes to. The first piece is what comes before them. */
function cut(tokens, begins) {
  const pieces = [[]];
  tokens.forEach((token, i) => {
    if (begins(token, i)) pieces.push([]);
    pieces.at(-1).push(token);
  });
  return pieces;
}
const ids = (tokens) => tokens.filter((t) => t.type === "heading_open").map((t) => t.attrGet("id"));

/** Headings so that the page's own title is the one h1, and the next under it h2. */
function leveled(tokens, keepsFirst) {
  const open = tokens.filter((t) => t.type === "heading_open");
  if (!open.length) return tokens;
  const first = keepsFirst ? 2 : 1;
  const by = Number(open[0].tag[1]) - first;
  for (const t of tokens) if (t.type.startsWith("heading_")) t.tag = `h${Math.max(1, Number(t.tag[1]) - by)}`;
  return tokens;
}

// The README: its opening, and its sections by name.
const readme = open("README.md");
const [opening, ...parts] = cut(readme.tokens, (t) => t.type === "heading_open" && t.tag === "h2");
const named = new Map(parts.map((tokens) => [plain(tokens[1]), tokens]));
for (const name of Object.keys(README)) if (!named.has(name)) fail(`README.md has no section "${name}". site/pages.mjs says where each of its sections stands.`);
for (const name of named.keys()) if (!(name in README)) fail(`README.md has a new section, "${name}". Say in site/pages.mjs, under README, which page it belongs to.`);
const section = (name) => named.get(name);
stands.set("README.md", { url: "", at: new Map([...named].flatMap(([name, tokens]) => ids(tokens).map((id) => [id, README[name]]))) });

// The design: one file, cut into pages.
const design = open(DESIGN);
let from = 0;
const starts = CUTS.map((c) => {
  const at = design.tokens.findIndex((t, i) => i >= from && t.type === "inline" && plain(t).startsWith(c.from) && ["heading_open", "paragraph_open"].includes(design.tokens[i - 1].type) && design.tokens[i - 1].level === 0);
  if (at < 0) fail(`${DESIGN} has no heading or paragraph that starts "${c.from}" after the ones before it. site/pages.mjs cuts it there.`);
  from = at + 1;
  return at - 1;
});
const status = design.tokens.slice(3, starts[0]);
stands.set(DESIGN, { url: CUTS[0].url, at: new Map() });
const pieces = CUTS.map((c, i) => {
  const tokens = design.tokens.slice(starts[i], starts[i + 1]);
  for (const id of ids(tokens)) stands.get(DESIGN).at.set(id, c.url);
  leveled(tokens, c.title && !c.over);
  if (c.over) tokens[1].children = parse(c.title, DESIGN, source).tokens[1].children;
  return { ...c, section: "how", tokens, title: c.title ?? plain(tokens[1]).replaceAll("`", ""), titled: !c.title || c.over };
});

const [overview, ...rest] = pieces;
const boxes = opening.filter((t) => t.type === "fence" && t.info === "mermaid");
const [purpose, ...more] = cut(overview.tokens, (t, i) => i > 0 && t.type === "heading_open" && t.tag === "h2");
add({ ...overview, tokens: [...boxes, ...purpose, ...section("What it looks like"), ...section("What it does"), ...more.flat()] });
add({ url: "limits/", title: "What it covers", section: "how", tokens: leveled(section("What it covers")), titled: true });
for (const p of rest) if (withRecords || !LOCAL.includes(p.group)) add(p.url === "how-it-works/stages/" ? { ...p, tokens: [...p.tokens.slice(0, 3), ...status, ...p.tokens.slice(3)] } : p);
pages.get("contributing/").tokens.push(...section("Where things are"));
const ways = section("Three ways to start");
add({ url: "start/", title: "What do you have?", section: "start", tokens: ways });
const tagline = plain(opening[4]);
/** The trailer: the README's picture that links to a video, and the line in italics under it. */
const film = (() => {
  const at = opening.findIndex((t) => t.type === "inline" && t.children.some((c) => c.type === "link_open" && /\.mp4$/.test(c.attrGet("href"))));
  const parts = opening[at]?.children ?? [];
  const src = parts.find((c) => c.type === "link_open")?.attrGet("href");
  const poster = parts.find((c) => c.type === "image")?.attrGet("src");
  const caption = opening.slice(at + 1).find((t) => t.type === "inline" && t.children[0]?.type === "em_open");
  if (at < 0 || !poster || !caption) fail("README.md's opening has no picture that links to the trailer's video, with a line in italics under it");
  return { src, poster, caption: plain(caption) };
})();
add({ url: "", title: `DS Contracts: ${tagline.charAt(0).toLowerCase()}${tagline.slice(1).replace(/\.$/, "")}`, tokens: opening.slice(3) });

/** Where a heading of a file stands on the site, or nothing where its page is not in this build. */
function place(src, hash) {
  if (src === DECISIONS) return { url: "decisions/", hash, title: "Decisions" };
  const { url, at } = stands.get(src);
  const id = decodeURIComponent(hash.slice(1));
  const to = at.get(id) ?? url;
  // The sections a page is made around have no heading of their own there.
  const bare = src === "README.md" && ["Three ways to start", "Install", "License", "Contributing"].includes(readme.headings.find((h) => h.id === id)?.text);
  return pages.has(to) && { url: to, hash: bare ? "" : hash, title: pages.get(to).title };
}
const html = (tokens, url, more) => render(tokens, { from: url, place, ...more });
if (source.problems.length) fail(source.problems.join("\n"));

// ---------- What is the same on every page ----------

const playground = process.env.PLAYGROUND_DIST ?? path.join(ROOT, "playground", "dist");
const playable = existsSync(playground);
if (playable) pages.set("playground/", { url: "playground/", title: "The playground" });
// The starter's gallery (0400): the playground's build draws it, as it runs the tool already, and this page holds it.
const gallery = playable && existsSync(path.join(playground, "gallery.html"));
if (gallery) pages.set("components/", { url: "components/", title: "Components", section: "components", tokens: [] });

const files = {
  ...Object.fromEntries(["tokens.css", "header.css", "header.js", "site.js"].map((name) => [name, read(`site/assets/${name}`)])),
  "style.css": `${read("site/assets/style.css")}\n${fixtureStyles(read("fixtures/ui/src/Badge/Badge.module.css"), read("fixtures/ui/src/tokens.css"))}`,
};
const version = Object.fromEntries(Object.entries(files).map(([name, text]) => [name, createHash("sha256").update(text).digest("hex").slice(0, 8)]));
const address = process.env.SITE_URL ? `${process.env.SITE_URL.replace(/\/$/, "")}/` : "";
if (address && !/^https?:\/\/[^/]+\/$/.test(address)) fail(`SITE_URL is "${process.env.SITE_URL}". It is the address of the site's first page, such as https://example.com.`);
const nav = [...NAV.filter((item) => (item.key !== "playground" || playable) && (item.key !== "components" || gallery)), ...(withRecords ? [{ key: "decisions", label: "Decisions", url: "decisions/" }] : [])];
const frame = { nav, version, address, early: EARLY, trailer: film };

const description = (tokens) => {
  const at = tokens.findIndex((t) => t.type === "paragraph_open" && t.level === 0);
  const text = at < 0 ? "" : plain(tokens[at + 1]).replace(/\s+/g, " ");
  return text.length > 170 ? `${text.slice(0, text.lastIndexOf(" ", 167))}...` : text;
};

function write(file, text) {
  mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  writeFileSync(path.join(OUT, file), text);
}
const put = (p, body, more) => write(`${p.url}index.html`, page({ url: p.url, title: p.title, description: description(p.tokens), section: p.section, body, ...more }, frame));
rmSync(OUT, { recursive: true, force: true });

// ---------- Home, and the page that asks what you have ----------

/** The three ways, each with its words, its commands and its own page. */
const three = cut(ways, (t) => t.type === "heading_open" && t.tag === "h3").slice(1).map((tokens) => {
  const to = tokens.flatMap((t) => t.children ?? []).map((t) => t.meta && pages.get(place(t.meta.src, t.meta.hash).url)).find((p) => p?.have);
  if (!to) fail("README.md: a way to start has no link to its start page");
  const [about] = cut(tokens.slice(3), (t) => t.type === "fence");
  return { to, name: tokens[1].content, about, commands: tokens.filter((t) => t.type === "fence") };
});
const way = (url, { to, name, about, commands }, long) => {
  const h = long ? "h2" : "h3";
  return `<li class="way"><div>${mark(...to.have)}<${h}>${inline(name)}</${h}>
${html(about, url)}<p><a class="${long ? "btn primary" : "go"}" href="${relative(url, to.url)}">${escape(to.title)}${icon("arrow-right")}</a></p></div>${long ? `<div class="commands">${html(commands, url)}</div>` : ""}</li>`;
};
const legend = `<p class="legend">${mark()} Code, contract, Figma. A filled square is what you start from.</p>`;

const example = section("What it looks like").find((t) => t.type === "fence" && t.info === "json");
const paragraphs = cut(opening.slice(6), (t) => t.type === "paragraph_open" && t.level === 0);
const paragraph = (start) => paragraphs.find((tokens) => tokens[1] && plain(tokens[1]).startsWith(start)) ?? fail(`README.md's opening has no paragraph that starts "${start}", which the home page shows`);
const covers = cut(section("What it covers").slice(3), (t) => t.type === "table_open" || t.type === "table_close");
const after = cut(covers[2].slice(1), (t) => t.type === "paragraph_open" && t.level === 0);
/** The rows of the table: what is covered, and what of it is kept in step. */
const kept = cut(covers[1], (t) => t.type === "tr_open").slice(2).map((row) => row.filter((t) => t.type === "inline"));
const covered = (start) => html(after.find((tokens) => tokens[1] && plain(tokens[1]).startsWith(start)) ?? fail(`README.md's "What it covers" has no paragraph that starts "${start}", which the home page shows`), "");
/** The opening's first two sentences are the problem. The rest, what a contract is, comes after the picture. */
const twice = plain(paragraph("A design system component lives twice")[1]);
const lead = /^[^.]*\.[^.]*\./.exec(twice)[0];
/** What it changes for a team: the README's four cases, each with the side its change starts from, and the paragraphs around them. */
const team = section("What it changes for your team");
const [said, cases = [], after2 = []] = cut(team.slice(3), (t) => t.type === "bullet_list_open" || t.type === "bullet_list_close");
const items = cut(cases, (t) => t.type === "list_item_open").slice(1).map((tokens) => /^\*\*(.+?)\*\*\s*([\s\S]*)$/.exec(tokens.find((t) => t.type === "inline").content));
const FROM = [["Figma to code", "figma"], ["Code to Figma", "code"], ["In CI", "code", "contract"], ["An audit", "code", "figma"]];
if (items.length !== FROM.length || items.some((m) => !m)) fail(`README.md's "What it changes for your team" has ${items.length} cases, each starting with words in bold. The home page shows ${FROM.length}.`);
const closing = cut(after2.slice(1), (t) => t.type === "paragraph_open" && t.level === 0).filter((tokens) => tokens.length);
const compared = section("How it compares");
const onward = [["guide/", "Install it and take five components around the loop."], ["format/", "Every field, rule and value of a contract, apart from the tool."], ["how-it-works/", "How the tool reads, compares, merges and writes."], ["contributing/", "Run the tests, change something, or report a set that looks wrong."]];

put(
  pages.get(""),
  `<div class="home">
<section class="opening">
<h1>${escape(tagline)}</h1>
<p class="lead">${escape(lead)}</p>
<p class="actions">${playable ? `<a class="btn primary big" href="playground/#badge/padding">Try it in the playground</a> ` : ""}<a class="btn big${playable ? "" : " primary"}" href="start/">Start with what you have</a></p>
${picture({ css: read("fixtures/ui/src/Badge/Badge.module.css"), tokens: read("fixtures/ui/src/tokens.css"), contract: JSON.parse(example.content) })}
</section>
<section class="team">
<h2>${escape(plain(team[1]))}</h2>
${html(said, "")}
<ul>${items.map(([, title, rest], i) => `<li><p class="from">${mark(...FROM[i].slice(1))} ${FROM[i][0]}</p><h3>${inline(title)}</h3><p>${inline(rest.replace(/\s+/g, " "))}</p></li>`).join("\n")}</ul>
<div class="then">${closing.map((tokens) => html(tokens, "")).join("")}</div>
</section>
<section class="watch">
<div><h2>A contract sits between the two</h2>
<p>${escape(twice.slice(lead.length).trim())}</p>
${html(paragraph("Change any one of the three"), "")}${html(paragraph("The format is a candidate"), "")}</div>
${trailer(film)}
</section>
<section class="ways">
<div><h2>Three ways to start</h2>
${legend}
<p class="neither">Have neither yet? <a class="go" href="start/starter/">Start from the starter${icon("arrow-right")}</a></p></div>
<ul>${three.map((one) => way("", one)).join("\n")}</ul>
</section>
<section class="covers">
<h2>What it covers</h2>
${html(covers[0], "")}
<h3>${escape(plain(covers[1].filter((t) => t.type === "inline")[1]))}</h3>
<dl class="kept">${kept.map(([name, what]) => `<div><dt>${escape(plain(name))}</dt><dd>${inline(what.content)}</dd></div>`).join("")}</dl>
<div class="then">${covered("Stays in code:")}${covered("Your code stays yours.")}</div>
<p><a class="go" href="limits/">More on what it covers, and how to get a good result${icon("arrow-right")}</a></p>
</section>
<section class="compare">
<h2>${escape(plain(compared[1]))}</h2>
${html(compared.slice(3), "")}
</section>
<section class="onward">
<h2>Where to go next</h2>
<dl>${onward.map(([url, why]) => `<div><dt><a class="go" href="${url}">${escape(pages.get(url).title)}${icon("arrow-right")}</a></dt><dd>${why}</dd></div>`).join("")}</dl>
</section>
</div>`,
);

put(
  pages.get("start/"),
  `<div class="home choose">
<h1>What do you have?</h1>
${legend}
<ul class="ways">${three.map((one) => way("start/", one, true)).join("\n")}</ul>
<p>Have neither yet? <a href="starter/">Start from the starter</a>: the playground's twenty components with their contracts, to draw into a Figma file of your own.</p>
<p>Read <a href="../limits/">what it covers</a> before you point it at a library you care about.</p>
</div>`,
  { description: "Start from code, from a Figma library, or from both. Each has a page that goes step by step." },
);

// ---------- One page for each file, and for each piece of the design ----------

const how = [...pages.values()].filter((p) => p.section === "how");
const groups = GROUPS.map((name) => ({ name, pages: how.filter((p) => (p.group ?? "") === name) })).filter((g) => g.pages.length);
const inOrder = groups.flatMap((g) => g.pages);
const note = `<p class="note">Four figures such as 0057 name one of the project's decision records. They are working notes, and are not on this site.</p>\n`;

/** The sections under a page made by hand: its headings, for the list beside it. */
const headingsOf = (tokens) => tokens.flatMap((t, i) => (t.type === "heading_open" ? [{ level: Number(t.tag[1]), id: t.attrGet("id"), text: plain(tokens[i + 1]) }] : []));

for (const p of pages.values()) {
  if (["", "start/", "playground/", "components/"].includes(p.url)) continue;
  const headings = headingsOf(p.tokens);
  const title = p.section === "how" && !p.titled ? `<h1>${escape(p.title)}</h1>\n` : "";
  let words = title + html(p.tokens, p.url, { walk: p.walk });
  if (p.tokens.some((t) => t.meta?.decision)) words += note;
  if (p.walk) {
    const next = NEXT.map(([to, why, name]) => [to, name ?? pages.get(to)?.title, why]).filter(([, name]) => name);
    put(p, walk({ url: p.url, html: words, headings, have: p.have, others: p.have ? PAGES.filter((o) => o.have && o.url !== p.url).map((o) => pages.get(o.url)) : [], next }));
    continue;
  }
  if (p.url === CUTS[0].url) {
    // Links from before the design was cut still find their section.
    const moved = Object.fromEntries([...stands.get(DESIGN).at].filter(([, url]) => url !== p.url && pages.has(url)).map(([id, url]) => [id, relative(p.url, url)]));
    words += `<script type="application/json" id="moved">${JSON.stringify(moved)}</script>\n`;
  }
  const list = p.section === "how" ? inOrder : records.map((r) => pages.get(r.url));
  const at = list.indexOf(p);
  if (p.section === "decisions") words = `<p class="up"><a href="../">All decisions</a></p>\n${words}`;
  put(p, article({ url: p.url, html: words, headings, groups: p.section === "how" ? groups : [], before: list[at - 1], after: at < 0 ? undefined : list[at + 1] }));
}

if (withRecords) {
  const rows = records.map(({ src, url }) => {
    const p = pages.get(url);
    const [, number, title] = /^(\d{4})[.:]?\s*(.*)$/.exec(p.tokens[1].content) ?? fail(`${src}: its first heading does not start with a number`);
    const date = /^Date:\s*(\d{4}-\d{2}-\d{2})/m.exec(read(src))?.[1] ?? "";
    return `<li><a href="${relative("decisions/", url)}"><span class="number">${number}</span><span class="title">${inline(title)}</span></a>${date ? `<time datetime="${date}">${date}</time>` : ""}</li>`;
  });
  put(
    { url: "decisions/", title: "Decisions", section: "decisions", tokens: [] },
    `<div class="layout"><div class="prose">
<h1>Decisions</h1>
<p>${records.length} numbered records, one for each decision. A record says what was seen, what was decided and what it does not do.</p>
<p class="filter" hidden><label for="filter">Filter by number or words</label> <input type="search" id="filter" autocomplete="off"> <span id="shown" role="status"></span></p>
<ol class="records">
${rows.join("\n")}
</ol>
</div></div>`,
    { description: "Numbered records of each decision." },
  );
}

if (gallery) {
  // By what is in them, as the site's own assets are: a browser that has an older gallery asks again. The script takes its data by the same mark.
  const mark = (name) => `../playground/${name}?v=${createHash("sha256").update(readFileSync(path.join(playground, name))).update(readFileSync(path.join(playground, "gallery.json"))).digest("hex").slice(0, 8)}`;
  put(
    pages.get("components/"),
    `<div class="layout gallery-page"><div>
<h1>Components</h1>
<p class="lead">The starter: the twenty React components of the playground, with their contracts, to clone and use. Each is shown live in every variant of its set, beside the set the contract draws in Figma and the contract itself. <a href="../start/starter/">Start from the starter</a> to draw them into a Figma file of your own.</p>
<link rel="stylesheet" href="${mark("gallery.css")}">
<div id="gallery">${readFileSync(path.join(playground, "gallery.html"), "utf8")}</div>
<script type="module" src="${mark("gallery.js")}"></script>
</div></div>`,
    { description: "The starter's twenty components, live in every variant, beside their Figma sets and their contracts." },
  );
}

write(
  "404.html",
  page(
    {
      url: "",
      title: "No page here",
      description: "This address leads to no page of DS Contracts.",
      absolute: true,
      body: `<div class="layout"><div class="prose lost">
<p class="big-mark">${mark()}</p>
<h1>No page has this address</h1>
<p>It may have moved, or the address has a typing mistake. Search the documentation with <kbd>/</kbd>, or go to one of these:</p>
<ul>${[["", "Home"], ...nav.map((item) => [item.url, item.label]), ["limits/", "What it covers"]].map(([url, name]) => `<li><a href="/${url}">${name}</a></li>`).join("")}</ul>
</div></div>`,
    },
    frame,
  ),
);

// ---------- Search, styles, fonts, playground, and what Cloudflare Pages reads ----------

const main = new Set(["start/", "guide/", "format/", "how-it-works/", "limits/", "contributing/"]);
const searchable = [...pages.values()].filter((p) => p.tokens).flatMap((p) =>
  sections(p.tokens).map((s, i) => ({ u: s.id && !["", "start/"].includes(p.url) ? `${p.url}#${s.id}` : p.url, t: p.title, h: s.heading === p.title ? "" : s.heading, x: s.text, ...(i === 0 && main.has(p.url) && { m: 1 }), ...((p.section === "decisions" || LOCAL.includes(p.group)) && { w: 0.5 }) })),
);
write("assets/search-index.js", `window.dscSearch=${JSON.stringify(searchable).replaceAll("<", "\\u003c")};\n`);
for (const [name, text] of Object.entries(files)) write(`assets/${name}`, text);
const modules = path.join(SITE, "node_modules");
for (const [from, to] of [
  ["inter-ui/Inter (web latin)/Inter-roman.var.woff2", "inter.woff2"],
  ["@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", "geist.woff2"],
  ["@fontsource-variable/geist/files/geist-latin-wght-italic.woff2", "geist-italic.woff2"],
  ["@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", "geist-mono.woff2"],
]) cpSync(path.join(modules, from), path.join(OUT, "assets", "fonts", to));
if (playable) cpSync(playground, path.join(OUT, "playground"), { recursive: true });

// No address matches two rules that say the same thing: Cloudflare would join their values.
const forever = "  Cache-Control: public, max-age=31536000, immutable";
write(
  "_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
${Object.keys(files).map((name) => `/assets/${name}\n${forever}`).join("\n")}
/assets/fonts/*
${forever}
/assets/search-index.js
  Cache-Control: public, max-age=300
`,
);

// ---------- Every link of every page leads somewhere ----------

const problems = [];
const list = (dir, skip = []) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return skip.includes(entry.name) ? [] : entry.isDirectory() ? list(full, skip) : [full];
  });
const made = list(OUT, ["playground"]).filter((file) => file.endsWith(".html"));
const idsIn = new Map(made.map((file) => [file, [...readFileSync(file, "utf8").matchAll(/\sid="([^"]*)"/g)].map((m) => m[1])]));
for (const file of made) {
  const name = path.relative(OUT, file);
  const own = idsIn.get(file);
  if (new Set(own).size < own.length) problems.push(`${name}: the id "${own.find((id, i) => own.indexOf(id) < i)}" is there twice`);
  for (const [, value] of readFileSync(file, "utf8").matchAll(/\s(?:href|src|poster)="([^"]*)"/g)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) continue;
    const [way, hash] = value.replaceAll("&amp;", "&").split("#");
    const bare = decodeURI(way.replace(/\?.*$/, ""));
    let target = !bare ? file : bare.startsWith("/") ? path.join(OUT, bare) : path.resolve(path.dirname(file), bare);
    if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, "index.html");
    if (!existsSync(target)) problems.push(`${name}: "${value}" leads to no file`);
    else if (hash && idsIn.has(target) && !idsIn.get(target).includes(decodeURIComponent(hash).replaceAll('"', "&quot;"))) problems.push(`${name}: "${value}" leads to no heading`);
  }
}

// ---------- Nothing private in the public build ----------

if (!withRecords) {
  const key = /\/design\/([A-Za-z0-9]+)/.exec(JSON.parse(read("fixtures/ui/dsc.config.json")).figma?.file ?? "")?.[1];
  if (!key) problems.push("fixtures/ui/dsc.config.json names no Figma file, so the build cannot look for its key");
  const titles = readdirSync(path.join(ROOT, DECISIONS)).filter((name) => /^\d{4}-.*\.md$/.test(name)).map((name) => name.slice(0, -3));
  // A list can come back on a page of its own, or by its words on another: the start of each piece is looked for.
  const left = pieces.filter((p) => LOCAL.includes(p.group));
  const begins = left.flatMap((p) => sections(p.tokens).map((s) => s.text.slice(0, 80)).filter((text) => text.length === 80));
  for (const s of searchable) if (/Named gaps|Known limits|Not checked anywhere yet/.test(`${s.t} ${s.h} ${s.x}`) || begins.some((text) => s.x.includes(text))) problems.push(`${s.u}: holds words of the working notes or of a list of limits, or names one. The public build may not.`);
  for (const file of list(OUT)) {
    const name = path.relative(OUT, file);
    if (name.startsWith("decisions") || /^(limits\/(?!index\.html)|how-it-works\/(settled|stages|calls))/.test(name) || left.some((p) => name.startsWith(p.url))) problems.push(`${name}: a page of working notes or of a list of limits is in the public build`);
    const text = readFileSync(file, "latin1");
    for (const [what, found] of [
      ["a folder of somebody's machine (/Users/)", text.includes("/Users/")],
      ["a folder of the owner's (~/ds-contracts)", text.includes("~/ds-contracts")],
      ["the key of the project's Figma file", key && text.includes(key)],
      ["the name of a decision record's file", titles.some((title) => text.includes(title))],
    ]) if (found) problems.push(`${name}: holds ${what}. The public build may not.`);
  }
}
if (problems.length) fail(problems.join("\n"));
rmSync(DIST, { recursive: true, force: true, maxRetries: 5 });
renameSync(OUT, DIST);

// ---------- What was made ----------

const lines = list(SITE, ["node_modules", "dist", ".board", ".DS_Store"]).reduce((sum, file) => sum + readFileSync(file, "utf8").replace(/\n$/, "").split("\n").length, 0);
console.log(`site/dist: ${made.length} pages, every link checked. ${withRecords ? "With the decision records: not for a public address" : "Public: no decision record, no working notes, no list of limits, no private text"}`);
if (source.dead.size) console.log(`Shown as plain text, since they lead nowhere in docs/ (site/pages.mjs lists them):\n  ${[...source.dead].join("\n  ")}`);
console.log(playable ? "Playground: copied to site/dist/playground" : "Playground: no playground/dist, so no Playground entry");
console.log(`Address: ${address || "none (SITE_URL is not set), so no canonical links"}`);
console.log(`site: ${lines} lines of source`);
