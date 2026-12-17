// Markdown to HTML. A file is parsed once, and each link's target is found then. Where that
// target stands on the site, and the way to it, are worked out as a page is written: parts
// of the README stand on several pages, and the design is cut into many.

import { existsSync, statSync } from "node:fs";
import path from "node:path";
import hljs from "highlight.js/lib/common";
import MarkdownIt from "markdown-it";
import { icon } from "./header.mjs";
import { DECISIONS, GITHUB, INTERNAL, KNOWN_DEAD } from "./pages.mjs";

export const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** The way from one page's folder to another file or folder of the output. */
export function relative(from, to) {
  const way = path.posix.relative(`/${from}`, `/${to}`) || ".";
  return to === "" || to.endsWith("/") ? `${way}/` : way;
}

const md = new MarkdownIt({
  highlight: (code, lang) => (lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : ""),
});

const LANGS = { bash: "Terminal", json: "JSON", ts: "TypeScript", tsx: "TypeScript", js: "JavaScript", css: "CSS", html: "HTML" };

md.renderer.rules.fence = (tokens, i, options, env) => {
  const { info, content } = tokens[i];
  const lang = info.trim().split(/\s+/)[0];
  if (lang === "mermaid") return flowchart(content);
  // In a walk a block with no language is what a command prints, or a file that says so in a comment.
  if (lang === "text" || (!lang && env.walk && !content.startsWith("//"))) {
    // A line too long for the page goes on under its own words. The tool indents, so each line knows how far in it begins.
    const line = (row) => `<span style="--in:${/^ */.exec(row)[0].length + 2}ch">${escape(row) || " "}</span>`;
    return `<figure class="printed"><figcaption>It prints</figcaption><pre><code>${content.replace(/\n$/, "").split("\n").map(line).join("")}</code></pre></figure>\n`;
  }
  return codeBlock(options.highlight(content, lang) || escape(content), lang, LANGS[lang] ?? lang);
};

/** A panel with a line that names what is in it, and a button that copies it. */
export function codeBlock(body, lang, name) {
  const head = name ? `<span class="code-name">${escape(name)}</span>` : "";
  return `<figure class="code${head ? "" : " bare"}"><figcaption>${head}<button type="button" class="tool copy" hidden>${icon("copy")}<span>Copy</span></button></figcaption><pre tabindex="0"><code${lang ? ` class="language-${escape(lang)}"` : ""}>${body}</code></pre></figure>\n`;
}

/** A Mermaid flowchart that is one row of boxes, as boxes. The repository holds no other kind. */
function flowchart(source) {
  const row = source.trim().split("\n").filter(Boolean);
  const steps = row.length === 2 && /^flowchart LR$/.test(row[0].trim()) ? row[1].split(/\s*(<-->|-->)\s*/) : [];
  const boxes = steps.map((step, i) => (i % 2 ? { way: step } : { name: /^\s*\w+\["([^"]+)"\]\s*$/.exec(step)?.[1] }));
  if (boxes.length < 3 || boxes.some((box) => !box.way && !box.name)) {
    throw new Error("A Mermaid block is more than one row of named boxes. Teach flowchart() in site/markdown.mjs that kind, or the site cannot show it.");
  }
  return `<p class="flow">${boxes.map((box) => (box.way ? `<span class="way-${box.way === "-->" ? "on" : "both"}"><span>${box.way === "-->" ? "to" : "to and from"}</span></span>` : `<b>${escape(box.name)}</b>`)).join(" ")}</p>\n`;
}

md.renderer.rules.table_open = (tokens, i) => `<div class="table" role="region" aria-label="${escape(tokens[i].meta.name)}" tabindex="0">\n<table role="table"${tokens[i].meta.even ? ' class="even"' : ""}>\n`;
md.renderer.rules.text = (tokens, i) => escape(tokens[i].content).replace(/\d{4}-\d\d-\d\d/g, '<span class="date">$&</span>');
/** Short code stays in one piece: a browser breaks a line at the dashes of "--apply". */
md.renderer.rules.code_inline = (tokens, i) => `<code${tokens[i].content.length < 25 ? ' class="whole"' : ""}>${escape(tokens[i].content)}</code>`;
md.renderer.rules.table_close = () => "</table>\n</div>\n";

md.renderer.rules.link_open = (tokens, i, options, env, self) => {
  const token = tokens[i];
  if (token.meta) {
    const to = env.place(token.meta.src, token.meta.hash);
    // A page this build leaves out: its link is plain text.
    if (!to) {
      tokens.slice(i).find((t) => t.type === "link_close").hidden = true;
      return "";
    }
    token.attrSet("href", to.url === env.from && to.hash ? to.hash : relative(env.from, to.url) + to.hash);
    // A label that is only the file's name says more as the page's.
    const label = tokens[i + 1];
    if (label.type === "text" && label.content === token.meta.src) label.content = to.title;
  }
  return self.renderToken(tokens, i, options);
};

/** The text of an inline token as a reader sees it. */
export const plain = (token) =>
  (token.children ?? [])
    .map((child) => (child.type === "text" || child.type === "code_inline" ? child.content : child.type === "softbreak" ? " " : ""))
    .join("");

/** The ids GitHub gives headings, so a link written for GitHub works here. */
function slugger() {
  const seen = new Map();
  return (text) => {
    const base = text.toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu, "").replaceAll(" ", "-");
    let slug = base;
    for (let n = seen.get(base) ?? 0; seen.has(slug); n += 1) slug = `${base}-${n + 1}`;
    seen.set(base, seen.get(base) ?? 0);
    seen.set(slug, seen.get(slug) ?? 0);
    return slug;
  };
}

/** Where a link written in `src` leads: a file that is on the site, GitHub, or nothing to show. */
function destination(href, src, { root, shown, dead }) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { external: href };
  const [file, ...rest] = href.split("#");
  const hash = rest.length ? `#${rest.join("#")}` : "";
  const target = file ? path.posix.normalize(path.posix.join(path.posix.dirname(src), decodeURI(file))).replace(/\/$/, "") : src;
  if (INTERNAL.test(target)) return { drop: true };
  if (shown.has(target)) return { src: target, hash };
  if (target.startsWith(DECISIONS)) {
    if (!shown.has(DECISIONS)) return { drop: true, decision: true };
  }
  const full = path.join(root, target);
  if (!target.startsWith("..") && existsSync(full)) {
    return { external: `${GITHUB}/${statSync(full).isDirectory() ? "tree" : "blob"}/main/${target}${hash}` };
  }
  if (KNOWN_DEAD.some(([from, to]) => from === src && to === href)) {
    dead.add(`${src} -> ${href}`);
    return { drop: true };
  }
  throw new Error(`${src}: the link "${href}" leads nowhere`);
}

/**
 * Parses a file. `site.shown` has the files that are on the site, `site.dead` collects the
 * known dead links that were met, `site.problems` what ends the build.
 */
export function parse(text, src, site) {
  const { problems } = site;
  const tokens = md.parse(text, {});
  const slug = slugger();
  const headings = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type === "heading_open") {
      const inline = tokens[i + 1];
      const level = Number(token.tag.slice(1));
      const heading = { level, id: slug(plain(inline)), text: plain(inline), markdown: inline.content };
      headings.push(heading);
      token.attrSet("id", heading.id);
    }
    if (token.type === "table_open") rows(tokens, i);
    if (token.type !== "inline") continue;
    const open = [];
    for (const child of token.children) {
      if (child.type === "image" && !/^https?:/.test(child.attrGet("src"))) {
        problems.push(`${src}: the image "${child.attrGet("src")}" is a file of the repository, which the site does not copy`);
      }
      if (child.type === "link_open") {
        open.push(child);
        try {
          const to = destination(child.attrGet("href"), src, site);
          if (to.external) child.attrSet("href", to.external);
          else if (to.drop) {
            child.hidden = true;
            if (to.decision) token.meta = { decision: true };
          }
          else child.meta = to;
        } catch (error) {
          problems.push(error.message);
        }
      }
      if (child.type === "link_close") {
        if (open.pop().hidden) child.hidden = true;
      }
    }
  }
  // A link that was dropped renders nothing, and its words stay.
  for (const token of tokens) if (token.children) token.children = token.children.filter((child) => !(child.hidden && child.type.startsWith("link_")));
  return { tokens, headings, title: headings[0]?.text ?? src };
}

/** Says what each cell is, also where a narrow page shows the table as a list. */
function rows(tokens, at) {
  const heads = [];
  const firsts = [];
  for (let i = at, column = 0; tokens[i].type !== "table_close"; i += 1) {
    const token = tokens[i];
    if (token.type === "tr_open") {
      token.attrSet("role", "row");
      column = 0;
    }
    if (token.type === "th_open") {
      heads.push(plain(tokens[i + 1]));
      token.attrSet("role", heads.at(-1) ? "columnheader" : "cell");
      // A corner with nothing in it names no column.
      if (!heads.at(-1)) token.tag = tokens[i + 2].tag = "td";
    }
    if (token.type === "td_open") {
      token.attrSet("role", column ? "cell" : "rowheader");
      if (!column) firsts.push(plain(tokens[i + 1]).length);
      if (column && heads.length > 2) token.attrSet("data-label", heads[column]);
      column += 1;
    }
  }
  // A first column of sentences needs its share of the width; one of names does not.
  const even = heads.length === 2 && firsts.reduce((sum, n) => sum + n, 0) / firsts.length > 35;
  const over = tokens.slice(0, at).findLastIndex((token) => token.type === "heading_open");
  tokens[at].meta = { even, name: `${plain(tokens[over + 1])}: ${heads.filter(Boolean).join(", ")}` };
}

/** HTML for some tokens, as the page at `env.from` shows them. `env.place` says where a file's heading stands. */
export function render(tokens, env) {
  const out = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type === "heading_close") {
      const open = tokens[i - 2];
      if (open.tag !== "h1") out.push(`<a class="anchor" href="#${escape(open.attrGet("id"))}" aria-label="Link to this section">#</a>`);
    }
    out.push(md.renderer.render([token], md.options, env));
  }
  return out.join("");
}

export const inline = (markdown) => md.renderInline(markdown);

/** A file cut at its headings, as text to search. */
export function sections(tokens) {
  const out = [{ id: "", heading: "", text: [] }];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type === "heading_open") {
      if (token.tag !== "h1") out.push({ id: token.attrGet("id"), heading: plain(tokens[i + 1]), text: [] });
      i += 2;
    } else if (token.type === "inline") out.at(-1).text.push(plain(token));
    else if (token.type === "fence") out.at(-1).text.push(token.content);
  }
  return out.map((s) => ({ ...s, text: s.text.join(" ").replace(/\s+/g, " ").trim() })).filter((s) => s.text || s.heading);
}
