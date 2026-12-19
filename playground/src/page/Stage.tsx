// The component, shown to a person: in a frame of its own, from the bundle the worker made of the sources on the page.
import { useEffect, useRef, useState } from "react";
import regular from "inter-ui/Inter (web)/Inter-Regular.woff2";
import italic from "inter-ui/Inter (web)/Inter-Italic.woff2";
import medium from "inter-ui/Inter (web)/Inter-Medium.woff2";
import mediumItalic from "inter-ui/Inter (web)/Inter-MediumItalic.woff2";
import semiBold from "inter-ui/Inter (web)/Inter-SemiBold.woff2";
import semiBoldItalic from "inter-ui/Inter (web)/Inter-SemiBoldItalic.woff2";
import type { Ringed, Told } from "../frame/stage";
import inside from "../frame/stage.ts?text";

/** The fonts the fixture ships, as bytes in the stylesheet: the frame has no address to load a file from. */
let fonts: Promise<Map<string, string>> | undefined;
// Found beside this script, also where the page that runs it stands elsewhere (the docs site's gallery).
const asData = async (file: string) => {
  const bytes = await (await fetch(new URL(file, import.meta.url))).blob();
  return new Promise<string>((done) => Object.assign(new FileReader(), { onload(this: FileReader) { done(this.result as string); } }).readAsDataURL(bytes));
};
let react: Promise<string> | undefined;
/** React, for every component's frame: the bundles ask for it by name (bundle.ts). */
const runtime = () => (react ??= fetch(new URL("react.js", import.meta.url)).then((got) => got.text()));
const load = () => (fonts ??= Promise.all([regular, italic, medium, mediumItalic, semiBold, semiBoldItalic].map(async (file) => [file.split("/").at(-1)!, await asData(file)] as const)).then((all) => new Map(all)));
const FRAME = "html{background:#f7f7f9 radial-gradient(#d3d4da 1px,#0000 1px) 0 0/20px 20px}html,body{margin:0;height:100%}body{position:relative;display:grid;place-content:safe center;box-sizing:border-box;min-height:100%;padding:28px}#grid{display:grid;gap:28px 24px;align-items:center;justify-items:start}";

/** `ringed`: the parts to show a ring around, each new one once. `onHigh`: the height every variant needs, as the frame says it. */
export function Stage({ name, bundle, told, ringed, onAct, onProblem, onHigh }: { name: string; bundle: { js: string; css: string }; told: Told; ringed: (Ringed & { n: number }) | undefined; onAct: (prop: string, value: unknown) => void; onProblem: (problem: string | undefined) => void; onHigh?: (high: number) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState<string>();
  const asked = JSON.stringify(told);
  const latest = useRef(asked);
  latest.current = asked;
  const acted = useRef(onAct);
  acted.current = onAct;
  const high = useRef(onHigh);
  high.current = onHigh;
  const waiting = useRef<Ringed>(undefined);
  const say = (what: unknown) => frame.current?.contentWindow?.postMessage(what, "*");
  useEffect(() => {
    let off = false;
    void Promise.all([load(), runtime()]).then(([files, given]) => {
      if (off) return;
      const css = bundle.css.replace(/url\("?[^"]*?([\w-]+\.woff2)"?\)/g, (_, file: string) => `url("${files.get(file) ?? ""}")`);
      setPage(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name}</title><style>${css.replace(/<\/style/gi, "<\\/style")}</style><style>${FRAME}</style></head><body><div id="grid"></div><script>${given.replace(/<\/script/gi, "<\\/script")}</script><script>${bundle.js.replace(/<\/script/gi, "<\\/script")}</script><script>${inside}</script></body></html>`);
    });
    return () => void (off = true);
  }, [bundle, name]);
  useEffect(() => {
    const hear = ({ source, data }: MessageEvent<{ stage?: true; ready?: true; problem?: string; act?: [string, unknown]; high?: number }>) => {
      if (source !== frame.current?.contentWindow || !data?.stage) return;
      if (data.act) return acted.current(...data.act);
      if (data.high) return high.current?.(data.high);
      if (!data.ready) return onProblem(data.problem);
      say(JSON.parse(latest.current));
      if (waiting.current) say(waiting.current);
    };
    addEventListener("message", hear);
    return () => removeEventListener("message", hear);
  }, [onProblem]);
  useEffect(() => say(JSON.parse(asked)), [asked]);
  // The frame may be about to start again with other sources: then the ring is shown there, once it is ready.
  useEffect(() => {
    if (!ringed) return;
    waiting.current = ringed;
    say(ringed);
    const timer = setTimeout(() => (waiting.current = undefined), 900);
    return () => clearTimeout(timer);
  }, [ringed?.n]);
  // No frame before there is something to put in it: one that starts empty and is filled at once can stay empty.
  return page === undefined ? null : <iframe ref={frame} sandbox="allow-scripts" srcDoc={page} title={`${name}, rendered by React from the source on this page`} />;
}
