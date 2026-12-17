// What both stages share: the ring that shows for a moment where a change is. One stage is in a frame of its own and one is on the page.
export type Tone = "changed" | "followed";
/** The page's amber and green (tokens.css) as they are on white, which both stages stand on in either theme. */
const COLORS: Record<Tone, string> = { changed: "#855000", followed: "#0a6a3f" };
const HELD = 1800;

export function ring(within: HTMLElement, targets: (Element | null)[], tone: Tone): void {
  within.querySelectorAll(":scope > [data-ring]").forEach((old) => old.remove());
  const from = within.getBoundingClientRect();
  for (const target of targets) {
    const at = target?.getBoundingClientRect();
    if (!at?.width) continue;
    const made = within.appendChild(document.createElement("div"));
    made.dataset.ring = tone;
    made.style.cssText = `position:absolute;z-index:9;pointer-events:none;box-sizing:border-box;border:2px solid ${COLORS[tone]};border-radius:4px;left:${at.left - from.left + within.scrollLeft - 6}px;top:${at.top - from.top + within.scrollTop - 6}px;width:${at.width + 12}px;height:${at.height + 12}px`;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) made.animate([{ opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], HELD);
    setTimeout(() => made.remove(), HELD);
  }
}
