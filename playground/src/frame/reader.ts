// Runs inside a frame the tool reads a component in, before anything else of it. It answers what the reader asks of a page through the
// DevTools protocol (browser.ts). The reader asks for nodes by number, so each element it is told of gets one.
import { force } from "./force";

const nodes: Element[] = [];
const idOf = (element: Element | null): number => (element ? (nodes.includes(element) ? nodes.indexOf(element) : nodes.push(element) - 1) + 1 : 0);

const methods: Record<string, (params: Record<string, never>) => unknown> = {
  async "Runtime.evaluate"({ expression }) {
    try {
      // Run in the page itself, not in here. As JSON, which is how the protocol gives a value back.
      const value: unknown = await (0, eval)(expression);
      return { result: value === undefined ? {} : { value: JSON.parse(JSON.stringify(value)) as unknown } };
    } catch (error) {
      return { result: {}, exceptionDetails: { text: "Uncaught", exception: { description: String(error) } } };
    }
  },
  "DOM.getDocument": () => ({ root: { nodeId: idOf(document.documentElement) } }),
  "DOM.querySelectorAll": ({ selector }) => ({ nodeIds: [...document.querySelectorAll(selector)].map(idOf) }),
  "DOM.setAttributeValue": ({ nodeId, name, value }) => (nodes[nodeId - 1]!.setAttribute(name, value), {}),
  "CSS.forcePseudoState": ({ nodeId, forcedPseudoClasses }) => (force(nodes[nodeId - 1]!, forcedPseudoClasses), {}),
};
addEventListener("message", ({ source, data }: MessageEvent<{ ask?: number; method: string; params: never }>) => {
  if (source !== parent || data?.ask === undefined) return;
  const run = methods[data.method];
  void Promise.resolve(run?.(data.params)).then((said) => parent.postMessage({ reply: data.ask, said }, "*"));
});
// The page is there once it has a size too. A browser gives a frame its size when it next draws the page around it, which can be after this:
// read before that, everything is of no width.
const there = () => (innerWidth ? parent.postMessage({ reply: 0, said: {} }, "*") : setTimeout(there, 10));
addEventListener("DOMContentLoaded", there);
