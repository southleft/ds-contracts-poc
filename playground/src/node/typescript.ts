// TypeScript, the same version the tool runs, given the disk in memory. The files of its library and of React's types never change here,
// so each is read once and kept from one run to the next. Everything under src/ is read anew every time.
import ts from "typescript/lib/typescript.js";
import { disk, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "./fs";
import path from "./path";

type Inside = typeof ts & { setSys(sys: ts.System): void; matchFiles(...args: unknown[]): string[] };
const inside = ts as Inside;
const isFile = (name: string) => existsSync(name) && statSync(name)!.isFile();
const entries = (dir: string) => {
  const all = disk.isFolder(dir) ? (readdirSync(dir, { withFileTypes: true }) as { name: string; isDirectory(): boolean }[]) : [];
  return { files: all.filter((one) => !one.isDirectory()).map((one) => one.name), directories: all.filter((one) => one.isDirectory()).map((one) => one.name) };
};
const sys: ts.System = {
  args: [], newLine: "\n", useCaseSensitiveFileNames: true,
  write: () => {}, exit: () => {}, createDirectory: () => {},
  readFile: (name) => (isFile(name) ? (readFileSync(name, "utf8") as string) : undefined),
  writeFile: (name, text) => writeFileSync(name, text),
  resolvePath: (name) => path.resolve("/", name),
  fileExists: isFile,
  directoryExists: disk.isFolder,
  getExecutingFilePath: () => "/lib/typescript.js",
  getCurrentDirectory: () => "/work",
  getDirectories: (dir) => entries(dir).directories,
  readDirectory: (dir, endings, exclude, include, depth) => inside.matchFiles(dir, endings, exclude, include, true, "/work", depth, entries, (name: string) => name),
  realpath: (name) => name,
};
inside.setSys(sys);

const kept = new Map<string, ts.SourceFile>();
function createProgram(how: ts.CreateProgramOptions): ts.Program {
  const host = ts.createCompilerHost(how.options);
  const read = host.getSourceFile;
  host.getSourceFile = (name, ...rest) => {
    if (!name.startsWith("/lib/") && !name.includes("/node_modules/")) return read(name, ...rest);
    const found = kept.get(name) ?? read(name, ...rest);
    if (found) kept.set(name, found);
    return found;
  };
  return ts.createProgram({ ...how, host });
}
// The compiler hands out its parts through getters, so the one changed function is laid over it and the rest is asked of it.
export default new Proxy(ts, { get: (all, name) => (name === "createProgram" ? createProgram : all[name as keyof typeof ts]) });
