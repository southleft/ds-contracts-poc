// The browser the tool starts. The tool writes messages of the DevTools protocol into a pipe and reads the answers from another.
// Here each message goes to the page, which carries it out on a frame of its own (src/frame), and the answer comes back the same way.
type Listener = (said: never) => void;
function emitter() {
  const listeners = new Map<string, Listener[]>();
  const on = (event: string, run: Listener) => (listeners.set(event, [...(listeners.get(event) ?? []), run]), self);
  const self = { on, once: on, setEncoding: () => self, emit: (event: string, said?: unknown) => listeners.get(event)?.forEach((run) => run(said as never)) };
  return self;
}
let last = 0;
const open = new Map<number, ReturnType<typeof emitter>>();

/** Set by the worker: how a message reaches the page. */
export const page = { send: (_browser: number, _text: string) => {} };
/** An answer from the page. */
export const answered = (browser: number, text: string) => open.get(browser)?.emit("data", `${text}\0`);

export function spawn() {
  const [id, child, output] = [++last, emitter(), emitter()];
  open.set(id, output);
  const gone = () => (open.delete(id), queueMicrotask(() => child.emit("exit")));
  const input = {
    on: () => input,
    write: (text: string) => {
      page.send(id, text.replace(/\0$/, ""));
      if (text.includes('"Browser.close"')) gone();
    },
  };
  return Object.assign(child, { stdio: [null, null, null, input, output], kill: gone });
}
/** The tool asks git which stylesheets a build made. There is no git here, and no such stylesheet. */
export const spawnSync = () => ({ stdout: "" });
