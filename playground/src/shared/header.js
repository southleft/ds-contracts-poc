// Theme and search, for the docs site and the playground. Load it with defer. Each
// control is hidden until this runs, so a page without scripts offers none that is dead.
{
  const html = document.documentElement;
  const $ = (selector) => document.querySelector(selector);

  // ---------- Theme ----------

  const theme = $("#theme");
  const system = matchMedia("(prefers-color-scheme: dark)");
  const dark = () => (html.dataset.theme ? html.dataset.theme === "dark" : system.matches);
  /** The button says, and shows, the theme it leads to. */
  const label = () => {
    theme.dataset.to = dark() ? "light" : "dark";
    theme.title = dark() ? "Light theme" : "Dark theme";
    theme.setAttribute("aria-label", theme.title);
  };
  const take = (choice) => {
    if (choice) html.dataset.theme = choice;
    else delete html.dataset.theme;
    label();
  };
  theme.hidden = false;
  label();
  system.addEventListener("change", label);
  addEventListener("storage", (event) => event.key === "dsc-theme" && take(event.newValue));
  theme.addEventListener("click", () => {
    // Back to what the system says is no choice to keep: it would pin the theme unseen.
    const choice = dark() === system.matches ? (dark() ? "light" : "dark") : "";
    take(choice);
    try {
      if (choice) localStorage.setItem("dsc-theme", choice);
      else localStorage.removeItem("dsc-theme");
    } catch {}
  });

  // ---------- Search: the index is a script, so it needs no server ----------

  const dialog = $("#search");
  const input = $("#q");
  const found = $("#found");
  const results = $("#results");
  let index;

  const load = () => {
    if (index) return;
    index = [];
    const script = document.createElement("script");
    script.src = `${html.dataset.root}assets/search-index.js`;
    script.onload = () => {
      index = window.dscSearch.map((entry) => ({ ...entry, lower: [entry.t, entry.h, entry.x].map((part) => part.toLowerCase()) }));
      search();
    };
    script.onerror = () => {
      index = undefined;
      found.textContent = "The search index did not load. Close this and try again.";
    };
    document.head.append(script);
  };

  /** An entry has every word. A word in a heading counts for more than one in the text. */
  const score = (entry, words) => {
    const [title, heading, text] = entry.lower;
    let total = 0;
    for (const word of words) {
      const times = Math.min(text.split(word).length - 1, 5);
      if (!times && !heading.includes(word) && !title.includes(word)) return 0;
      // A page's title counts for its opening, not again for every section under it.
      total += times + (heading.includes(word) ? 20 : 0) + (title.includes(word) && !entry.h ? 20 : 0);
    }
    const phrase = words.join(" ");
    if (heading.includes(phrase) || text.includes(phrase)) total += 10;
    return total * (entry.w ?? 1);
  };

  /** The words around the first match, with each match marked. */
  const snippet = (text, words) => {
    const lower = text.toLowerCase();
    const first = Math.min(...words.map((word) => lower.indexOf(word)).filter((at) => at >= 0), Infinity);
    const start = first === Infinity ? 0 : Math.max(0, first - 60);
    const cut = `${start ? "..." : ""}${text.slice(start, start + 180)}${text.length > start + 180 ? "..." : ""}`;
    const out = document.createElement("p");
    const pattern = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    cut.split(pattern).forEach((piece, i) => out.append(i % 2 ? Object.assign(document.createElement("mark"), { textContent: piece }) : piece));
    return out;
  };

  const show = (entry, name, under, text) => {
    const link = Object.assign(document.createElement("a"), { href: `${html.dataset.root}${entry.u}` });
    link.append(Object.assign(document.createElement("strong"), { textContent: name }));
    if (under) link.append(Object.assign(document.createElement("span"), { textContent: under }));
    if (text) link.append(text);
    const item = document.createElement("li");
    item.append(link);
    results.append(item);
  };

  const search = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    results.replaceChildren();
    if (!words.length || !index?.length) {
      found.textContent = words.length ? "Loading..." : "";
      return;
    }
    // At most three places of one page, so a long page does not fill the list.
    const pages = new Map();
    const hits = index
      .map((entry) => [score(entry, words), entry])
      .filter(([points]) => points > 0)
      .sort((a, b) => b[0] - a[0])
      .filter(([, entry]) => {
        pages.set(entry.t, (pages.get(entry.t) ?? 0) + 1);
        return pages.get(entry.t) <= 3;
      });
    if (!hits.length) {
      const main = index.filter((entry) => entry.m);
      found.textContent = `Nothing has ${words.length > 1 ? `all of "${words.join('", "')}"` : `"${words[0]}"`}. Searched: the text of all ${new Set(index.map((entry) => entry.t)).size} pages. ${words.length > 1 ? "Try fewer words, or one" : "Try another word, or one"} of these pages:`;
      for (const entry of main) show(entry, entry.t);
      return;
    }
    found.textContent = hits.length > 20 ? `The first 20 of ${hits.length} places.` : `${hits.length} ${hits.length === 1 ? "place" : "places"}.`;
    for (const [, entry] of hits.slice(0, 20)) show(entry, entry.h || entry.t, entry.h ? entry.t : "", snippet(entry.x, words));
  };

  const open = () => {
    if (dialog.open) return;
    load();
    dialog.showModal();
    input.select();
  };

  const opener = $("#search-open");
  opener.hidden = false;
  opener.addEventListener("click", open);
  input.addEventListener("input", search);
  results.addEventListener("click", (event) => event.target.closest("a") && dialog.close());
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  addEventListener("keydown", (event) => {
    const typing = event.target.closest?.("input, textarea, select, [contenteditable]");
    if ((event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) || (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey))) {
      event.preventDefault();
      open();
    }
  });
  // Arrows walk the results; Enter in the field takes the first.
  dialog.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    // A search field takes the first Escape to empty itself. Here one press closes.
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
    const links = [...results.querySelectorAll("a")];
    if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      links[0]?.click();
    }
    if (!links.length || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    const at = links.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1);
    (at < 0 ? input : links[Math.min(at, links.length - 1)]).focus();
  });
}
