// What the bundler makes of a file that is no module (build.mjs).
declare module "*?text" {
  const text: string;
  export default text;
}
declare module "*.woff2" {
  const address: string;
  export default address;
}
declare module "*.css";
declare module "path-browserify";
declare module "esbuild-wasm/esm/browser.js" {
  export * from "esbuild-wasm";
}
declare module "*/build.mjs" {
  export const forNode: () => Promise<typeof import("./node-entry")>;
  export const copyOfFixture: (name: string) => string;
  export const filesOf: (dir: string) => Record<string, string>;
  export const problemsIn: (dir: string) => string[];
  export const serve: (port: number) => Promise<import("node:http").Server>;
}
declare module "*/shared/header.mjs" {
  export const GITHUB: string;
}
