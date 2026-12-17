// The page's half of the browser the tool starts (node/child_process.ts): a frame for each page the tool opens, and the few messages of the
// DevTools protocol its reader sends, carried out there. The reader's script itself is the tool's own, run as it comes.
//
// Two things a page cannot do for itself are done another way. A state (hover, active, focus) is forced by an attribute that the frame's
// stylesheets are taught to take for the pseudo-class. And the size of the window is the frame's size.
import inside from "./reader.ts?text";

interface Message {
  id: number;
  method: string;
  params: Record<string, unknown>;
  sessionId?: string;
}
/**
 * Where the frames stand: on the screen, where nobody can see or touch them. A browser does not lay out a sandboxed frame that is off the
 * screen, and loads no font for it: the tool then read a component of no width, in another font. Seen in the desktop app on 2026-12-13.
 */
function room(): HTMLElement {
  const made = document.getElementById("reading") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "reading" }));
  made.style.cssText = "position:fixed;inset:0;z-index:-1;overflow:hidden;opacity:0;pointer-events:none";
  return made;
}
/** Carries out one message and answers. */
export function makeBrowser(answer: (browser: number, text: string) => void): (browser: number, text: string) => void {
  const open = new Map<string, HTMLIFrameElement>();
  /** The frames told to take nothing from the network. */
  const offline = new Set<string>();
  const waiting = new Map<string, (said: unknown) => void>();
  let last = 0;
  addEventListener("message", ({ source, data }: MessageEvent<{ reply?: number; said: unknown }>) => {
    if (data?.reply === undefined) return;
    const [target] = [...open].find(([, frame]) => frame.contentWindow === source) ?? [];
    const key = `${target} ${data.reply}`;
    waiting.get(key)?.(data.said);
    waiting.delete(key);
  });
  const heard = (target: string, reply: number) => new Promise<unknown>((done) => waiting.set(`${target} ${reply}`, done));
  const carryOut = async ({ id, method, params, sessionId }: Message): Promise<unknown> => {
    if (method === "Target.createTarget") {
      const frame = document.createElement("iframe");
      // Scripts run in it, and nothing else: it cannot reach this page, and what a person types runs there.
      frame.setAttribute("sandbox", "allow-scripts");
      Object.assign(frame, { width: "1280", height: "800", tabIndex: -1, title: "The component, being read" });
      frame.setAttribute("aria-hidden", "true");
      frame.style.cssText = "width:1280px;height:800px;border:0;color-scheme:light";
      const targetId = `frame-${++last}`;
      open.set(targetId, frame);
      return { targetId };
    }
    if (method === "Target.attachToTarget") return { sessionId: params.targetId };
    if (method === "Target.closeTarget") return open.get(params.targetId as string)?.remove(), open.delete(params.targetId as string), offline.delete(params.targetId as string), {};
    // Offline (0313): the reader takes nothing from the web. The frame is given a policy that lets in only what is in the page itself.
    if (method === "Network.emulateNetworkConditions") return params.offline ? offline.add(sessionId!) : offline.delete(sessionId!), {};
    if (/^Emulation\.|\.enable$/.test(method)) return {};
    const frame = open.get(sessionId!);
    if (!frame) throw new Error("the frame is gone");
    if (method === "Page.getFrameTree") return { frameTree: { frame: { id: sessionId } } };
    if (method === "Page.setDocumentContent") {
      const policy = offline.has(sessionId!) ? `<meta http-equiv="Content-Security-Policy" content="default-src data: blob: 'unsafe-inline' 'unsafe-eval'">` : "";
      frame.srcdoc = (params.html as string).replace("<head>", () => `<head>${policy}<script>${inside.replace(/<\/script/g, "<\\/script")}</script>`);
      const there = heard(sessionId!, 0);
      room().append(frame);
      return there;
    }
    const said = heard(sessionId!, id);
    frame.contentWindow!.postMessage({ ask: id, method, params }, "*");
    return said;
  };
  return (browser, text) => {
    const message = JSON.parse(text) as Message;
    if (message.method === "Browser.close") return;
    void carryOut(message).then(
      (result) => answer(browser, JSON.stringify({ id: message.id, result })),
      (error: Error) => answer(browser, JSON.stringify({ id: message.id, error: { message: error.message } })),
    );
  };
}
