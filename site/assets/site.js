// What a docs page does in the browser, beside the header's theme and search. Every page
// reads without it: each control it works is hidden until it is here.
{
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  // ---------- A link from before the design was cut into pages still finds its section ----------

  const moved = $("#moved") && JSON.parse($("#moved").textContent);
  const follow = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (moved?.[id] && !document.getElementById(id)) location.replace(`${moved[id]}#${id}`);
  };
  follow();
  addEventListener("hashchange", follow);

  // ---------- Copy ----------

  for (const button of $$(".copy")) {
    const said = button.lastElementChild;
    button.hidden = false;
    button.addEventListener("click", async () => {
      const code = button.closest(".code").querySelector("code");
      try {
        await navigator.clipboard.writeText(code.textContent);
        said.textContent = "Copied";
      } catch {
        // The browser said no: the text is selected, for the reader to copy.
        getSelection().selectAllChildren(code);
        said.textContent = "Not copied: it is selected";
      }
      setTimeout(() => (said.textContent = "Copy"), 2500);
    });
  }

  // ---------- The lists beside a page: open where there is room, folded above it where not ----------

  const wide = matchMedia("(min-width: 64rem)");
  for (const list of $$("[data-fold]")) {
    const fit = () => (list.open = wide.matches);
    fit();
    wide.addEventListener("change", fit);
    list.addEventListener("click", (event) => !wide.matches && event.target.closest("a") && (list.open = false));
  }
  /** Scrolls a list, and not the page, so that a link in it is in view. */
  const reveal = (link) => {
    const box = link?.closest(".side, .toc");
    if (!box || !wide.matches) return;
    const [at, around] = [link.getBoundingClientRect(), box.getBoundingClientRect()];
    if (at.top < around.top || at.bottom > around.bottom) box.scrollTop += at.top - around.top - around.height / 2;
  };
  reveal($(".side [aria-current]"));

  // ---------- Which heading is in view ----------

  const spied = $$("[data-spy] a").map((link) => [link, document.getElementById(decodeURIComponent(link.hash.slice(1)))]);
  if (spied.length) {
    let waiting = false;
    const see = () => {
      waiting = false;
      const bottom = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const now = bottom ? spied.at(-1) : spied.findLast(([, heading]) => heading.getBoundingClientRect().top < innerHeight * 0.3);
      for (const one of spied) {
        if (one !== now) one[0].removeAttribute("aria-current");
        else if (!one[0].hasAttribute("aria-current")) {
          one[0].setAttribute("aria-current", "true");
          reveal(one[0]);
        }
      }
    };
    addEventListener("scroll", () => !waiting && (waiting = requestAnimationFrame(see)), { passive: true });
    see();
  }

  // ---------- The picture on the home page ----------

  const three = $(".three");
  if (three) {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const { was, is } = three.dataset;
    const panes = Object.fromEntries($$(".pane").map((pane) => [pane.dataset.side, pane]));
    const told = $("#told");
    const IN = { code: "code", contract: "the contract", figma: "Figma" };
    let run = 0;
    let now = is;
    const set = (pane, at, from, to) => {
      const shown = at === "before" ? from : to;
      pane.dataset.at = at;
      pane.style.setProperty("--pad", `var(--pad-${shown})`);
      for (const del of pane.querySelectorAll("del")) del.textContent = `${from} `;
      for (const ins of pane.querySelectorAll("ins")) ins.textContent = shown;
    };
    /** One value changes on one side, and the other two follow. With `pace` 0 the end of it is there at once. */
    const change = async (side, from, to, pace) => {
      const mine = (run += 1);
      now = to;
      const others = Object.keys(panes).filter((name) => name !== side);
      const steps = [
        [0, () => Object.values(panes).forEach((pane) => set(pane, "before", from, to)), () => told.replaceChildren("All three agree.")],
        [700, () => set(panes[side], "changed", from, to), () => told.replaceChildren(`Changed in ${IN[side]}: 10 values differ.`)],
        [1300, () => set(panes[others[0]], "after", from, to)],
        [450, () => set(panes[others[1]], "after", from, to)],
      ];
      for (const [ms, draw, tell] of steps) {
        if (pace) await new Promise((done) => setTimeout(done, ms));
        if (mine !== run) return;
        draw();
        if (pace) tell?.();
      }
      const command = Object.assign(document.createElement("code"), { textContent: "dsc sync --apply" });
      told.replaceChildren(`Changed in ${IN[side]}. `, command, ` carried it to ${others.map((name) => IN[name]).join(" and to ")}.`);
    };
    $(".sides").hidden = false;
    for (const button of $$("[data-change]")) {
      button.addEventListener("click", () => {
        told.setAttribute("role", "status");
        change(button.dataset.change, now, now === is ? was : is, still.matches ? 0 : 1);
      });
    }
    // Once, as the page opens, and in under five seconds.
    if (!still.matches) change("code", was, is, 1);
  }

  // ---------- The trailer, where it does not load ----------

  const source = $(".trailer source");
  source?.addEventListener("error", () => {
    const line = Object.assign(document.createElement("p"), { className: "missing", textContent: "The trailer did not load. " });
    line.append(Object.assign(document.createElement("a"), { href: source.src, textContent: "Open the video by itself" }));
    source.closest("video").replaceWith(line);
  });

  // ---------- The decisions filter ----------

  const filter = $("#filter");
  if (filter) {
    const records = $$(".records li");
    filter.parentElement.hidden = false;
    filter.addEventListener("input", () => {
      const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
      for (const record of records) record.hidden = !words.every((word) => record.textContent.toLowerCase().includes(word));
      $("#shown").textContent = words.length ? `${records.filter((record) => !record.hidden).length} of ${records.length}` : "";
    });
  }
}
