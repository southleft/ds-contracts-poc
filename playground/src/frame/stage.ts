// Runs inside the frame that shows the component to a person. It is told the props and the state, and mounts the component with them in a
// box of the width its contract declares (0050): one at its own size in the middle, or every variant in the set's rows and columns. What
// is mounted is live: it takes the pointer and the keyboard, and a press that gives a new value is handed to the page.
import { force } from "./force";
import { ring } from "./ring";
import type { Tone } from "./ring";

export interface Told {
  items: { props: Record<string, unknown>; state: string }[];
  columns: number;
  /** The declared width, in pixels, and how large one is shown at most. */
  width: number;
  most: number;
  /** A callback, and the prop its value is for. */
  acts: Record<string, string>;
  /** What takes the focus, where there is one in the component: what the reader asks (0128). */
  focused: string;
}
export interface Ringed {
  ring: string[][];
  tone: Tone;
}

declare global {
  interface Window {
    /** Left by the component's bundle (bundle.ts): mounts it, or gives what is mounted other props. */
    show(at: Element, props: Record<string, unknown>): void;
  }
}
const grid = document.getElementById("grid")!;
const FORCED: Record<string, string[]> = { hover: ["hover"], active: ["hover", "active"], "focus-visible": ["focus", "focus-visible"] };
const PAD = 28;
let told: Told | undefined;
let said = 0;
const say = (what: object) => parent.postMessage({ stage: true, ...what }, "*");

/** As large as there is room for. One that is tall gets a scrollbar before its words get too small to read. */
function place() {
  if (!told) return;
  const alone = told.items.length === 1;
  grid.style.zoom = "1";
  const [across, down] = [(innerWidth - 2 * PAD) / grid.offsetWidth, (innerHeight - 2 * PAD) / grid.offsetHeight];
  // The height every variant needs at the zoom its width allows, for a page that gives the frame as much as that (the gallery).
  const high = Math.ceil(grid.offsetHeight * Math.min(1, across) + 2 * PAD);
  if (high !== said) say({ high: (said = high) });
  grid.style.zoom = String(Math.min(alone ? told.most : 1, across, Math.max(down, alone ? 0.62 : 0.4)));
}
function mount({ items, columns, width, acts, focused }: Told) {
  while (grid.children.length > items.length) grid.lastElementChild!.remove();
  while (grid.children.length < items.length) grid.append(document.createElement("div"));
  grid.style.zoom = "1";
  grid.style.gridTemplateColumns = `repeat(${columns}, auto)`;
  const does = items.length > 1 ? {} : Object.fromEntries(Object.entries(acts).map(([name, prop]) => [name, (value: unknown) => say({ act: [prop, value] })]));
  let empty = false;
  items.forEach(({ props, state }, i) => {
    const box = grid.children[i] as HTMLElement;
    box.style.cssText = `width:${width}px`;
    window.show(box, { ...props, ...does });
    const root = box.firstElementChild;
    if (!root) return void (empty = true);
    const states = FORCED[state] ?? [];
    const field = state === "focus-visible" ? root.querySelector(focused) : null;
    for (const at of box.querySelectorAll("[data-dsc-forced]")) if (at !== root && at !== field) force(at, [], true);
    force(root, field ? ["focus-within"] : states, true);
    if (field) force(field, states, true);
    // One that is as wide as its words takes no more room than that, also once its font is there.
    if (root.getBoundingClientRect().width < width - 0.5) box.style.cssText = `display:flex;width:max-content;max-width:${width}px`;
  });
  return empty;
}
addEventListener("error", ({ message }) => say({ problem: message }));
addEventListener("resize", place);
document.fonts.addEventListener("loadingdone", place);
addEventListener("message", ({ source, data }: MessageEvent<Told | Ringed>) => {
  if (source !== parent || !data) return;
  // Each step of a part's way is a selector under the last one. A pseudo-element has no box to ask for, so what it is in stands for it.
  if ("ring" in data) {
    const root = told?.items.length === 1 ? grid.firstElementChild?.firstElementChild : null;
    return root ? ring(document.body, data.ring.map((way) => way.reduce<Element | null>((at, step) => (step.startsWith("::") ? at : (at?.querySelector(`:scope > ${step}`) ?? null)), root)), data.tone) : undefined;
  }
  if (!data.items) return;
  told = data;
  try {
    const empty = mount(data);
    place();
    say({ problem: empty ? "The component rendered nothing." : undefined });
  } catch (error) {
    say({ problem: String((error as Error).message) });
  }
});
say({ ready: true });
