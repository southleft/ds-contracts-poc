// A disk in memory, for the parts of node:fs the tool uses. A folder is there while a file is under it, or once it was made.
import path from "./path";

type Bytes = string | Uint8Array;
const files = new Map<string, Bytes>();
const folders = new Set<string>(["/"]);

const full = (name: string) => path.resolve("/", name);
const under = (dir: string) => (dir === "/" ? "/" : `${dir}/`);
const isFolder = (dir: string) => folders.has(dir) || [...files.keys()].some((name) => name.startsWith(under(dir)));
const fail = (code: string, name: string) => Object.assign(new Error(`${code}: ${name}`), { code });

/** Puts a file on the disk, or takes it away. For the page, not for the tool. */
export const disk = {
  put: (name: string, bytes: Bytes) => void files.set(full(name), bytes),
  take: (name: string) => void files.delete(full(name)),
  /** Every file under a folder, by its path from there. */
  list: (dir: string) => [...files.keys()].filter((name) => name.startsWith(under(full(dir)))).map((name) => name.slice(under(full(dir)).length)).sort(),
  text: (name: string) => readFileSync(name, "utf8") as string,
  isFolder: (name: string) => isFolder(full(name)),
};

export const existsSync = (name: string) => files.has(full(name)) || isFolder(full(name));
export function readFileSync(name: string, encoding?: string): string | Buffer {
  const found = files.get(full(name));
  if (found === undefined) throw fail("ENOENT", name);
  const bytes = typeof found === "string" ? Buffer.from(found, "utf8") : Buffer.from(found);
  return encoding ? bytes.toString(encoding as BufferEncoding) : bytes;
}
export function writeFileSync(name: string, text: Bytes, how: { flag?: string } = {}): void {
  if (how.flag === "wx" && files.has(full(name))) throw fail("EEXIST", name);
  files.set(full(name), text);
}
export const mkdirSync = (name: string) => void folders.add(full(name));
export const mkdtempSync = (start: string) => start;
export function readdirSync(name: string, how?: { withFileTypes?: boolean }) {
  const dir = under(full(name));
  if (!isFolder(full(name))) throw fail("ENOENT", name);
  const names = [...new Set([...files.keys(), ...folders].filter((one) => one.startsWith(dir) && one !== dir).map((one) => one.slice(dir.length).split("/")[0]!))].sort();
  return how?.withFileTypes ? names.map((one) => ({ name: one, isDirectory: () => isFolder(dir + one), isFile: () => files.has(dir + one) })) : names;
}
export function statSync(name: string, how: { throwIfNoEntry?: boolean } = {}) {
  const [file, folder] = [files.has(full(name)), isFolder(full(name))];
  if (!file && !folder && how.throwIfNoEntry !== false) throw fail("ENOENT", name);
  return file || folder ? { isFile: () => file, isDirectory: () => folder, mtimeMs: 0 } : undefined;
}
export function rmSync(name: string, how: { recursive?: boolean } = {}): void {
  files.delete(full(name));
  if (how.recursive) for (const one of [...files.keys()]) if (one.startsWith(under(full(name)))) files.delete(one);
}
export const rmdirSync = (name: string) => void folders.delete(full(name));
export const unlinkSync = (name: string) => void files.delete(full(name));
