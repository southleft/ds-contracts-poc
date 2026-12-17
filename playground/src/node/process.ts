// The two globals of Node's that the tool and the compiler look for.
import { Buffer } from "buffer/";

const process = { env: { PATH: "/bin" } as Record<string, string>, platform: "linux", browser: true, argv: [], cwd: () => "/work", nextTick: (run: () => void) => queueMicrotask(run) };
export { Buffer, process };
