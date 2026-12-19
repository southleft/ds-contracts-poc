// The frame around every page, and the pieces that are not Markdown.

import { header, mark } from "./header.mjs";
import { escape, relative } from "./markdown.mjs";
import { GITHUB, POSTER_ALT } from "./pages.mjs";

const icon = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#111214"/><g stroke="#a3a5ad" stroke-width="1.5" fill="none"><rect x="3.5" y="12.5" width="7" height="7" rx="1.7"/><rect x="21.5" y="12.5" width="7" height="7" rx="1.7"/></g><rect x="12" y="12" width="8" height="8" rx="2" fill="#82b1ff"/></svg>',
)}`;

/**
 * `site` has what is the same on every page: `nav`, `version` (a stylesheet's or script's
 * hash), `address` (empty until the site has one) and `early` (the theme's script).
 * `absolute` is for a page that is shown at any address, as the 404 is.
 */
export function page({ url, title, description, section, body, absolute = false }, site) {
  const link = (to) => (absolute ? `/${to}` : relative(url, to));
  const asset = (name) => `${link(`assets/${name}`)}?v=${site.version[name]}`;
  const full = url === "" ? title : `${title} | DS Contracts`;
  return `<!doctype html>
<html lang="en-US" data-root="${link("")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(full)}</title>
<meta name="description" content="${escape(description)}">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DS Contracts">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${escape(site.trailer.poster)}">
<meta property="og:image:width" content="1920">
<meta property="og:image:height" content="1080">
<meta property="og:image:alt" content="${escape(POSTER_ALT)}">
<meta name="twitter:card" content="summary_large_image">
${site.address && !absolute ? `<meta property="og:url" content="${escape(site.address + url)}">\n<link rel="canonical" href="${escape(site.address + url)}">\n` : ""}<link rel="icon" href="${escape(icon)}">
${site.early}
<link rel="preload" href="${link("assets/fonts/geist.woff2")}" as="font" type="font/woff2" crossorigin>
${["tokens.css", "header.css", "style.css"].map((name) => `<link rel="stylesheet" href="${asset(name)}">`).join("\n")}
${["header.js", "site.js"].map((name) => `<script src="${asset(name)}" defer></script>`).join("\n")}
</head>
<body>
${header({ link, nav: site.nav, current: url === "" && !absolute ? "home" : section, exact: site.nav.some((item) => item.url === url) })}
<main id="main" tabindex="-1">
${body}
</main>
<footer class="bottom">
<p>A draft candidate, under the <a href="${GITHUB}/blob/main/LICENSE">MIT license</a>.</p>
<ul><li><a href="${link("limits/")}">What it covers</a></li><li><a href="${link("contributing/")}">Contributing</a></li><li><a href="${link("")}#trailer">Trailer</a></li><li><a href="${GITHUB}">GitHub</a></li></ul>
</footer>
</body>
</html>
`;
}

const item = (from, p, name = p.title) => `<li><a href="${relative(from, p.url)}"${p.url === from ? ' aria-current="page"' : ""}>${escape(name)}</a></li>`;
const fold = (kind, name, inside) => `<div class="${kind}"><details data-fold><summary>${name}</summary><nav aria-label="${name}">${inside}</nav></details></div>`;

/** The headings of a page, beside it. Nothing where a page is too short to need them. */
const contents = (headings) =>
  headings.length < 4 ? "" : fold("toc", "On this page", `<ul data-spy>${headings.map((h) => `<li class="l${h.level}"><a href="#${escape(h.id)}">${escape(h.text)}</a></li>`).join("")}</ul>`);

/** A page of prose. `groups` are the other pages of its section, each with a name and its pages. */
export function article({ url, html, headings, groups = [], before, after }) {
  const toc = contents(headings.filter((h) => h.level === 2 || h.level === 3));
  const side = groups.length
    ? fold("side", "In this section", groups.map(({ name, pages }) => `${name ? `<p>${escape(name)}</p>` : ""}<ul>${pages.map((p) => item(url, p, p.nav)).join("")}</ul>`).join(""))
    : "";
  const way = (p, label) => (p ? `<a href="${relative(url, p.url)}"><span>${label}</span> ${escape(p.title)}</a>` : "<span></span>");
  const pager = before || after ? `<nav class="pager" aria-label="Pages before and after">${way(before, "Before:")}${way(after, "Next:")}</nav>` : "";
  return `<div class="layout${side ? " with-side" : ""}${toc ? " with-toc" : ""}">
${side}${toc}
<article class="prose">
${html}${pager}</article>
</div>`;
}

/** A page to follow step by step: its steps beside it, each with the mark's square. */
export function walk({ url, html, headings, have, others, next }) {
  const steps = headings.filter((h) => h.level === 2).map((h) => `<li${/^\d+\./.test(h.text) ? ' class="step"' : ""}><a href="#${escape(h.id)}">${escape(h.text)}</a></li>`);
  const rest = others.length ? `<p>If you have something else</p><ul>${others.map((p) => item(url, p)).join("")}</ul>` : "";
  return `<div class="layout with-side walk">
${fold("side", "The steps", `<ul class="steps" data-spy>${steps.join("")}</ul>${rest}`)}
<article class="prose">
${have ? `<p class="have">${mark(...have)} You have ${have.map((side) => ({ code: "code", figma: "a Figma library" })[side]).join(" and ") || "neither yet"}</p>\n` : ""}${html}
<section class="next">
<h2 id="what-next">What next</h2>
<dl>${next.map(([to, name, why]) => `<div><dt><a href="${relative(url, to)}">${escape(name)}</a></dt><dd>${escape(why)}</dd></div>`).join("")}</dl>
</section>
</article>
</div>`;
}

/** The trailer as the README links it: `src`, `poster` and its `caption`. */
export const trailer = ({ src, poster, caption }) => `<figure class="trailer" id="trailer">
<video controls preload="none" playsinline poster="${escape(poster)}" width="1920" height="1080" aria-label="The DS Contracts trailer">
<source src="${escape(src)}" type="video/mp4">
<a href="${escape(src)}">Watch the trailer</a>
</video>
<figcaption>${escape(caption)}</figcaption>
</figure>`;
