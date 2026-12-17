// Forcing a state inside a frame. A page cannot put an element under a pointer, so every rule that names a state is taught to take an
// attribute for it. An attribute weighs what a pseudo-class does, so no rule gains or loses.
const FORCED = "data-dsc-forced";

let taught = false;
function teach(keep: boolean): void {
  if (taught) return;
  taught = true;
  const each = (rules: CSSRuleList): void => {
    for (const rule of [...rules]) {
      if ("selectorText" in rule) {
        const said = rule as CSSStyleRule;
        const now = said.selectorText.replace(/:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g, (own, state: string) => (keep ? `:is(${own},[${FORCED}~="${state}"])` : `[${FORCED}~="${state}"]`));
        if (now !== said.selectorText) said.selectorText = now;
      }
      if ("cssRules" in rule) each(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of [...document.styleSheets]) each(sheet.cssRules);
  // The ring the browser itself gives what has the focus. In a layer, it gives way to everything a stylesheet says, as the browser's own does.
  document.head.appendChild(document.createElement("style")).textContent = `@layer browser { [${FORCED}~="focus-visible"] { outline: auto 1px -webkit-focus-ring-color } }`;
}
/** `keep`: the real pointer and the real focus still count too. */
export function force(element: Element, states: string[], keep = false): void {
  teach(keep);
  element.setAttribute(FORCED, states.join(" "));
}
