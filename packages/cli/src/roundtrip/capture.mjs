import {callerPolicy} from './caller-pseudo.mjs';
import {captureCallerContexts} from './caller-context-capture.mjs';
import { observeDisclosure } from './authored-disclosure.mjs';
import {observeOccurrences} from './reference-occurrence.mjs';
import {sampleReferenceContext} from './reference-capture.mjs';
import {referenceGroups,referenceWitness} from './reference-selection.mjs';
import { readFieldPlaceholders } from './capture-fields.mjs';
import { authoredBehavior } from './authored-behavior.mjs';
import { instancePaint, observePaint } from './instance-paint.mjs';
import { fileHash, declaredInputs } from "./files.mjs";
import { inspectProfile } from "./profile.mjs";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { build } from "esbuild";
import { canonical, hash, contractFromCapture } from "./surface.mjs";
import {inspectOwnership} from './story-ownership.mjs';
import {renderStory} from './story-render.mjs';
import {callerCodec,callerWitness,validateCallerWitness} from './caller-tree.mjs';
import { resolved, seal } from "./model.mjs";

export const randomScript = (seed) => `{let s=${seed >>> 0};Math.random=()=>{s=(s+0x6d2b79f5)>>>0;
let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}`;

// Observation only: the pinned runtime HTML retains its original animation.
export async function sampleDeclaredSpin(selectors) {
  const declared = new Set();
  for (const selector of selectors) {
    const nodes = [...document.querySelectorAll(selector)];
    if (nodes.length > 1) throw Error('ambiguous animated part');
    if (!nodes.length) continue; // observe() independently checks declared presence.
    const node = nodes[0], animations = node.getAnimations();
    if (animations.length !== 1) throw Error('declared spin not observed');
    const animation = animations[0], effect = animation.effect;
    if (!(animation instanceof CSSAnimation) || animation.timeline !== document.timeline || effect?.target !== node || effect.pseudoElement ||
        effect.composite !== 'replace' || animation.playbackRate !== 1 || animation.playState !== 'running' || declared.has(animation))
      throw Error('unsupported animation owner');
    const style = getComputedStyle(node);
    if (['rotate', 'translate', 'scale'].some(key => style[key] !== 'none')) throw Error('unsupported independent transform');
    const t = effect.getTiming(), frames = effect.getKeyframes();
    if (t.delay !== 0 || t.endDelay !== 0 || t.duration !== 800 || t.easing !== 'linear' ||
        t.iterations !== Infinity || t.iterationStart !== 0 || t.direction !== 'normal' || t.fill !== 'none' ||
        frames.length !== 2 || frames[0].offset !== 0 || frames[1].offset !== 1 ||
        frames[0].transform !== 'none' || frames[1].transform !== 'rotate(360deg)' ||
        frames.some(f => f.easing !== 'linear' || !['auto','replace'].includes(f.composite) ||
          Object.keys(f).some(k => !['offset','computedOffset','easing','composite','transform'].includes(k))))
      throw Error('unsupported spin timing or keyframes');
    declared.add(animation);
  }
  if (document.getAnimations().some(animation => !declared.has(animation))) throw Error('undeclared animation');
  // Validate every animation before changing any of them.
  for (const animation of declared) animation.cancel();
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (document.getAnimations().length) throw Error('animation restarted during sampling');
  return declared.size;
}

export function observe({ P, variant, fields = {}, ownership }) {
  function measureText(node) {
    const fail = reason => { throw Error('measured-text-' + reason); };
    if (node.childNodes.length !== 1 || node.firstChild.nodeType !== 3 || !/^\S+(?: \S+)*$/u.test(node.textContent)) fail('ownership');
    const s = getComputedStyle(node), range = document.createRange(); range.selectNodeContents(node.firstChild);
    const rects = [...range.getClientRects()], r = range.getBoundingClientRect(), box = node.getBoundingClientRect();
    const typography = {fontStyle:'normal',fontSizeAdjust:'none',textEmphasisStyle:'none',textRendering:'auto',wordSpacing:'0px',textIndent:'0px',direction:'ltr',webkitTextStrokeWidth:'0px',fontVariantCaps:'normal',fontVariantLigatures:'normal',fontVariantNumeric:'normal',fontVariantEastAsian:'normal',fontVariantPosition:'normal',fontVariantAlternates:'normal',fontFeatureSettings:'normal',fontVariationSettings:'normal',fontStretch:'100%',fontKerning:'auto',fontOpticalSizing:'auto',textTransform:'none',writingMode:'horizontal-tb',textOrientation:'mixed'};
    for (const [key,value] of Object.entries(typography)) if (s[key] !== value) fail('typography-' + key);
    if (!['normal','isolate'].includes(s.unicodeBidi)) fail('bidi');
    if (s.webkitTextFillColor !== s.color || !['normal','nowrap'].includes(s.whiteSpace) || !['left','start'].includes(s.textAlign)) fail('typography');
    if (!['flex','inline-flex'].includes(s.display) || s.flexDirection !== 'row' || s.flexWrap !== 'nowrap' || !['normal','start','flex-start','center'].includes(s.justifyContent) || !['normal','stretch','start','flex-start','center'].includes(s.alignItems)) fail('layout');
    for (let ancestor = node; ancestor; ancestor = ancestor.parentElement) {
      const a = getComputedStyle(ancestor);
      if (a.opacity !== '1' || a.clip !== 'auto' || a.textDecorationLine !== 'none' || a.visibility !== 'visible' || a.zoom !== '1' || a.mixBlendMode !== 'normal' || ancestor.getAnimations().length || a.overflowX !== 'visible' || a.overflowY !== 'visible' || /paint|strict|content/.test(a.contain) || ['transform','translate','rotate','scale','perspective','filter','backdropFilter','clipPath','maskImage','offsetPath'].some(k => a[k] !== 'none')) fail('clipped-or-transformed');
    }
    if (!['static','relative'].includes(s.position) || Number(s.order) !== 0 || ['top','right','bottom','left'].some(k=>s[k]!=='auto'&&parseFloat(s[k])!==0) || ['marginTop','marginRight','marginBottom','marginLeft'].some(k=>parseFloat(s[k])!==0)) fail('placement');
    if (['::before','::after'].some(p => !['none','normal'].includes(getComputedStyle(node,p).content))) fail('pseudo');
    if (rects.length !== 1 || [r,box].some(b => !['x','y','width','height'].every(k=>Number.isFinite(b[k])) || b.width <= 0 || b.height <= 0)) fail('single-line');
    const edges = ['Top','Right','Bottom','Left'].map(side => parseFloat(s['padding'+side]) + parseFloat(s['border'+side+'Width']));
    if (!edges.every(v=>Number.isFinite(v) && v >= 0)) fail('edges');
    const width = box.width-edges[1]-edges[3], height = box.height-edges[0]-edges[2], line = s.lineHeight === 'normal' ? r.height : parseFloat(s.lineHeight);
    if (!Number.isFinite(line) || line <= 0 || Math.abs(height-line) > .01 || r.width > width+.01) fail('line-box');
    const x = box.x+edges[3]+(s.justifyContent==='center'?(width-r.width)/2:0), y = box.y+edges[0]+(height-r.height)/2;
    if (Math.abs(r.x-x) > .01 || Math.abs(r.y-y) > .01) fail('origin');
    return {text:node.textContent,width:r.width,height:line,whiteSpace:s.whiteSpace};
  }
  const num = (s) => parseFloat(s) || 0,
    color = (s) => {
      if (!/^rgba?\([\d\s.,]+\)$/.test(s)) throw Error("unsupported computed color: " + s);
      const n = s.match(/[\d.]+/g)?.map(Number);
      if (!n || n[3] === 0) return null;
      if (n[3] != null && n[3] !== 1) throw Error("unsupported translucent paint");
      return (
        "#" +
        n
          .slice(0, 3)
          .map((x) => Math.round(x).toString(16).padStart(2, "0"))
          .join("")
      );
    },
    parts = {},
    assets = {};
  for (const [id, p] of Object.entries(P.appearance.parts)) {
    const matches = document.querySelectorAll(p.selector);
    const active = !p.presentWhen || p.presentWhen.some(c => Object.entries(c).every(([k, value]) => variant.axes[k] === value));
    if (!active) {
      if (matches.length) throw Error('unexpected rendered part: ' + id);
      parts[id] = { absent: true };
      continue;
    }
    if (matches.length !== 1) throw Error("ambiguous part: " + id);
    const n = matches[0];
    let s = getComputedStyle(n);
    const measured = p.textMeasurement === "single-line" ? measureText(n) : undefined;
    let r = n.getBoundingClientRect(),
      text = n.textContent;
    if(p.fieldPlaceholder){const f=fields[id];if(!f||!(n instanceof HTMLInputElement)||n.value||n.placeholder!==f.text||n.disabled!==f.disabled||n.required!==f.required||["x","y","width","height"].some(k=>r[k]!==f.host[k])||f.styles.fontStyle!=="normal")throw Error("native field changed during observation: "+id);r=f.range;text=f.text;s=f.styles;}
    if (p.textNode) {
      if (
        document.querySelector(P.appearance.parts[p.parent]?.selector) !== n ||
        p.sizing[0] !== "hug" ||
        (s.whiteSpace !== "nowrap" && !measured && !(P.capture.storyOwnership==='declared-parts'&&ownership?.measurements[id]))
      )
        throw Error("unsupported text-node ownership: " + id);
      const nodes = [...n.childNodes].filter((x) => x.nodeType === 3 && x.textContent.trim());
      if (nodes.length !== 1) throw Error("ambiguous text: " + id);
      const range = document.createRange();
      range.selectNodeContents(nodes[0]);
      r = range.getBoundingClientRect();
      text = nodes[0].textContent;
    }
    if (s.transform !== "none" || s.filter !== "none" || s.backgroundImage !== "none" || s.textShadow !== "none")
      throw Error("unsupported CSS effect: " + id);
    const styles = {
      visible: s.display !== "none",
      opacity: p.textNode ? 1 : num(s.opacity),
      width: r.width,
      height: p.textNode ? measured?.height ?? ownership?.measurements[id]?.height ?? num(s.lineHeight) : r.height,
      "width-sizing": p.sizing[0],
      "height-sizing": p.sizing[1],
    };
    if (p.kind === "text") {
      if (
        (!p.textNode && !["left", "start", "center"].includes(s.textAlign)) ||
        s.textTransform !== "none" ||
        s.textDecorationLine !== "none" ||
        s.position === "absolute" ||
        s.fontFamily.split(",")[0].replace(/["']/g, "").trim() !== P.capture.font.family ||
        !P.capture.font.styles[s.fontWeight]
      )
        throw Error("unsupported typography: " + id);
      Object.assign(styles, {
        text,
        "font-family": P.capture.font.family,
        "font-style": P.capture.font.styles[s.fontWeight],
        "font-weight": num(s.fontWeight),
        "font-size": num(s.fontSize),
        "line-height": measured?.height ?? (s.lineHeight === "normal" ? r.height : num(s.lineHeight)),
        "letter-spacing": num(s.letterSpacing),
        color: color(s.color),
        "text-align": s.textAlign === "center" ? "center" : "left",
        "text-case": "original",
        "text-decoration": "none",
        positioning: "flow",
      });
    } else {
      if (p.assetContainer) {
        const svg = n.children[0],
          box = svg?.getBoundingClientRect();
        if (
          n.children.length !== 1 ||
          svg.tagName.toLowerCase() !== "svg" ||
          [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) ||
          !p.sizing.every((x) => x === "fixed") ||
          ["x", "y", "width", "height"].some((k) => Math.abs(box[k] - r[k]) > 0.001) ||
          [
            s.paddingTop,
            s.paddingRight,
            s.paddingBottom,
            s.paddingLeft,
            s.borderTopWidth,
            s.borderRightWidth,
            s.borderBottomWidth,
            s.borderLeftWidth,
          ].some((x) => num(x))
        )
          throw Error("unsupported asset container: " + id);
      } else if(p.fieldBox===true){
        if(!(n instanceof HTMLInputElement)||n.type!=='text'||n.value||n.children.length||!['block','inline-block'].includes(s.display)||s.appearance!=='none'||[s.top,s.right,s.bottom,s.left].some(v=>!['auto','0px'].includes(v))||[s.marginTop,s.marginRight,s.marginBottom,s.marginLeft].some(v=>v!=='0px'))throw Error('unsupported native field box: '+id);
      } else if (p.leafBox === true) {
        if (s.display !== 'block' || n.children.length || n.textContent.trim() || !['div','span'].includes(n.tagName.toLowerCase()) ||
          !p.sizing.every(x => x === 'fixed') || [s.marginTop,s.marginRight,s.marginBottom,s.marginLeft].some(x => x !== '0px') ||
          [s.top,s.right,s.bottom,s.left].some(x => !['auto','0px'].includes(x)) ||
          ['::before','::after'].some(pseudo => !['none','normal'].includes(getComputedStyle(n,pseudo).content)))
          throw Error('unsupported leaf box: ' + id);
      } else if (!["flex", "inline-flex"].includes(s.display)) throw Error("unsupported layout: " + id);
      if (
        !["row", "column"].includes(s.flexDirection) ||
        !["normal", "flex-start", "start", "center"].includes(s.justifyContent) ||
        !["normal", "stretch", "flex-start", "start", "center"].includes(s.alignItems) ||
        s.flexWrap !== "nowrap" ||
        !["static", "relative"].includes(s.position) ||
        s.boxShadow !== "none"
      )
        throw Error("unsupported structure: " + id);
      Object.assign(styles, {
        layout: s.flexDirection === "column" ? "column" : "row",
        gap: num(s.gap),
        padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(num),
        radius: num(s.borderTopLeftRadius),
        fill: color(s.backgroundColor),
        clip: ["hidden", "clip"].includes(s.overflow),
        "align-main": s.justifyContent === "center" ? "center" : "start",
        "align-cross": s.alignItems === "center" ? "center" : "start",
        shadow: [],
        stroke: num(s.borderTopWidth) ? color(s.borderTopColor) : null,
        "stroke-width": num(s.borderTopWidth) || null,
        "stroke-align": num(s.borderTopWidth) ? "inside" : null,
        "stroke-in-layout": !!num(s.borderTopWidth),
      });
    }
    if (P.appearance.preview && id === 'root') {
      const active = s.outlineStyle !== 'none' && num(s.outlineWidth) > 0;
      if (active && (s.outlineStyle !== 'solid' || num(s.outlineOffset) < 0 || s.overflow !== 'visible' || s.mixBlendMode !== 'normal' || !/^\d+(?:\.\d+)?px$/.test(s.borderTopLeftRadius) || [s.borderTopRightRadius,s.borderBottomLeftRadius,s.borderBottomRightRadius].some(r => r !== s.borderTopLeftRadius))) throw Error('unsupported source outline');
      Object.assign(styles, {'outline-style': active ? 'solid' : 'none', 'outline-color': active ? color(s.outlineColor) : null,
        'outline-width': active ? num(s.outlineWidth) : null, 'outline-offset': active ? num(s.outlineOffset) : null});
    }
    const conditional = p.bindingVariants?.find(b => Object.entries(b.axes).every(([k, value]) => variant.axes[k] === value));
    parts[id] = { styles, tokens: { ...p.bindings, ...conditional?.bindings } };
  }
  const selected = instance => { const c = instance.componentByAxis; if (!c) return instance.component; if (!Object.hasOwn(variant.axes, c.axis) || !Object.hasOwn(c.values, variant.axes[c.axis])) throw Error("unmapped instance component"); return c.values[variant.axes[c.axis]]; };
  for (const [id, d] of Object.entries(P.dependencies)) {
    const slots = Object.entries(P.instances).filter(([, instance]) => [instance.component, ...Object.values(instance.componentByAxis?.values ?? {})].includes(id));
    const active = !slots.length || slots.some(([slot, instance]) => !parts[slot]?.absent && selected(instance) === id);
    const matches = document.querySelectorAll(d.selector);
    if (!active) {
      const alternatives = slots.filter(([slot, instance]) => instance.componentByAxis && !parts[slot]?.absent && selected(instance) !== id && P.dependencies[selected(instance)].selector === d.selector).map(([slot]) => document.querySelector(P.appearance.parts[slot].selector)?.querySelector('svg'));
      if ([...matches].some(node => !alternatives.includes(node))) throw Error('unexpected rendered dependency: ' + id);
      continue;
    }
    if (!matches.length) throw Error('missing rendered dependency: ' + id);
    const svg = matches[0];
    if (!svg || svg.tagName.toLowerCase() !== "svg") throw Error("missing rendered dependency: " + id);
    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    for (const other of matches) {
      const candidate = other.cloneNode(true); candidate.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      if (other.tagName.toLowerCase() !== 'svg' || candidate.outerHTML !== clone.outerHTML) throw Error('ambiguous rendered dependency: ' + id);
    }
    assets[id] = { svg: clone.outerHTML, viewport: svg.getAttribute("viewBox") };
  }
  for (const [slot, dependency] of Object.entries(P.instances)) {
    if (parts[slot]?.absent) continue;
    const svg = document.querySelector(P.appearance.parts[slot].selector)?.querySelector("svg")?.cloneNode(true);
    svg?.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (svg?.outerHTML !== assets[selected(dependency)]?.svg)
      throw Error("dependency instance differs from contract: " + slot);
  }
  return { key: variant.key, axes: variant.axes, parts, assets };
}

export async function capture(P, root, out, reader, { onGenerated = () => {}, referenceEpoch, callerEpoch } = {}) {
  callerEpoch??=referenceEpoch?.callerEpoch;
  P = JSON.parse(canonical(P)); // Fresh and persisted profiles must generate identical preview bytes.
  referenceEpoch?.verify();callerEpoch?.verify();
  root = path.resolve(root);
  const B = inspectProfile(P, root),
    read = (p) => readFileSync(path.resolve(root, p), "utf8");
  assert(!P.capture.callerTree||!referenceEpoch||referenceEpoch.callerEpoch===callerEpoch&&P.capture.storyOwnership==='declared-parts','caller-tree-source-only');
  mkdirSync(out, { recursive: true });
  const inputs = declaredInputs(P, root);
  for (const step of P.capture.build ?? []) {
    const args = step.args.map((a) => a.replaceAll("$OUT", out));
    execFileSync(step.command, args, { cwd: root, stdio: "pipe" });
    for (const file of P.capture.generated ?? [])
      if (existsSync(path.resolve(root, file))) onGenerated(path.resolve(root, file), hash(read(file)));
  }
  const depImports = Object.entries(P.dependencies)
    .filter(([, d]) => d.export)
    .map(([id, d], i) => ({ id, ...d, local: "Dependency" + i }));
  const borrowed=Object.entries(referenceEpoch?.children??Object.values(referenceEpoch?.variantChildren??{})[0]??{});
  const referenceImports=borrowed.map(([,c],i)=>`import {${c.export} as Reference${i}} from ${JSON.stringify(c.source)};`).join('');
  const witness=referenceWitness(borrowed,referenceEpoch?.variantChildren,observeOccurrences);
  const imports = referenceImports + depImports
    .map((d) => `import {${d.export} as ${d.local}} from ${JSON.stringify(path.resolve(root, d.source))};`)
    .join("");
  const props = depImports
    .flatMap((d) => (d.props ?? []).map((p) => JSON.stringify(p) + ":React.createElement(" + d.local + ")"))
    .join(",");
  let entry = `import React from 'react';import {createRoot} from 'react-dom/client';import {${P.component.export} as Component} from ${JSON.stringify(path.resolve(root, P.source))};${imports}const root=createRoot(document.getElementById('subject'));let key=0;window.render=(p={})=>root.render(React.createElement(Component,{key:++key,...${JSON.stringify(P.capture.props ?? {})},${props}${props ? "," : ""}...p}));window.render();${witness}`;
  if(P.capture.storyExport){
    assert(!referenceEpoch||P.capture.storyOwnership==='declared-parts','story-native-ownership-required');
    assert(!P.capture.storyOwnership||referenceEpoch,'story-ownership-reference-required');
    entry=`import React from 'react';import {createRoot} from 'react-dom/client';import {${P.component.export} as Component} from ${JSON.stringify(path.resolve(root,P.source))};import * as Story from ${JSON.stringify(path.resolve(root,P.story))};${referenceImports}const root=createRoot(document.getElementById('subject'));let key=0;window.render=(p={})=>{const element=(${renderStory.toString()})(React,Story,Component,${JSON.stringify(P.capture.storyExport)},JSON.parse(${JSON.stringify(JSON.stringify(P.capture.props??{}))}),p);${P.capture.callerTree?"if(element.key!==null||Object.hasOwn(element.props,'ref'))throw Error('caller-tree-root-key-or-ref');":''}root.render(React.cloneElement(element,{key:++key}));};window.render();${witness}`;
    if(P.capture.storyOwnership){const groups=Object.fromEntries(P.appearance.variants.map(v=>[v.key,Object.fromEntries(Object.entries(referenceEpoch.variantChildren?.[v.key]??referenceEpoch.children).map(([id,c])=>[id,{member:c.member,selector:c.selector,...(c.callerContext?{callerContext:c.callerContext}:{inputs:c.inputs})}]))]));entry+=`window.__dsInspectOwnership=key=>(${inspectOwnership.toString()})(document.getElementById('subject'),JSON.parse(${JSON.stringify(JSON.stringify(P.appearance.parts))}),JSON.parse(${JSON.stringify(JSON.stringify(groups))})[key],new Map([${borrowed.map(([,c],i)=>`[${JSON.stringify(c.member)},Reference${i}]`).join(',')}]),Component,(${observeOccurrences.toString()}));`;}
  }
  const callers=Object.entries(P.capture.callerTree?.exports??{});
  if(P.capture.callerTree){
    entry=callers.map(([,d],i)=>`import {${d.export} as Caller${i}} from ${JSON.stringify(path.resolve(root,d.source))};`).join('')+entry;
    entry+=`const callerExports=new Map([[${JSON.stringify(P.component.id)},Component],${callers.map(([id],i)=>`[${JSON.stringify(id)},Caller${i}]`).join(',')}]);if(new Set(callerExports.values()).size!==callerExports.size)throw Error('caller-tree-duplicate-export');const codec=(${callerCodec.toString()});let callerPolicy={};window.__dsSetCallerPolicy=p=>callerPolicy=p;window.__dsCallerTree=()=>(${callerWitness.toString()})(document.getElementById('subject'),callerExports,Component,key,codec,callerPolicy);window.__dsReplayCallerTree=tree=>{const element=codec(tree,callerExports,'decode',React.createElement);if(element.type!==Component)throw Error('caller-tree-replay-root');root.render(React.cloneElement(element,{key:++key}));};`;
  }
  if(callerEpoch){assert(P.capture.callerTree&&(!referenceEpoch||referenceEpoch.callerEpoch===callerEpoch),'caller-context-source-only');entry+=`let contextComponent;window.__dsRenderCallerContext=(tree,context)=>{const element=codec(tree,callerExports,'decode',React.createElement);contextComponent=element.type;Object.assign(document.getElementById('subject').style,context);root.render(React.cloneElement(element,{key:++key}));};window.__dsContextWitness=()=>(${callerWitness.toString()})(document.getElementById('subject'),callerExports,contextComponent,key,codec,callerPolicy);`;}
  const built = await build({
    absWorkingDir: root,
    stdin: { contents: entry, resolveDir: root, loader: "tsx" },
    bundle: true,
    write: false,
    outfile: "browser.js",
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    jsxImportSource: "react",
    tsconfigRaw: {},
    metafile: true,
  });
  for (const file of Object.keys(built.metafile.inputs).filter((f) => f !== "<stdin>")) {
    const full = path.resolve(root, file);
    if (!inputs.some((g) => g.file === full)) inputs.push({ file: full, sha256: fileHash(full) });
  }
  inputs.sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : 0);
  const js = built.outputFiles.find((f) => f.path.endsWith(".js")).text,
    css = built.outputFiles.find((f) => f.path.endsWith(".css"))?.text ?? "",
    font = readFileSync(path.resolve(root, P.capture.font.file)).toString("base64");
  const sheets = (P.capture.styles ?? []).map((p) => read(p.replaceAll("$OUT", out))).join("\n");
  const orderedCSS=P.capture.stylesOrder==='after-bundle'?`${css}\n${sheets}`:`${sheets}\n${css}`;
  const html = `<!doctype html><html><head><style>@font-face{font-family:${JSON.stringify(P.capture.font.family)};src:url(data:font/woff2;base64,${font});font-weight:100 900;font-style:normal}body{background:white;padding:40px}#subject{width:${P.capture.width ?? 280}px}${P.capture.contextCSS ?? ""}</style><style>${orderedCSS}</style></head><body><div id="subject"></div><script>${randomScript(reader.PAGE.randomSeed)}${js}</script></body></html>`;
  const pinned = await reader.pinnedBrowser();
  try {
    const { clock, randomSeed, ...options } = reader.PAGE,
      context = await pinned.browser.newContext(options),
      page = await context.newPage();
    await page.clock.setFixedTime(new Date(clock));
    if(referenceEpoch||P.capture.callerTree)await page.addScriptTag({content:"window.__REACT_DEVTOOLS_GLOBAL_HOOK__={renderers:new Map(),supportsFiber:true,checkDCE(){},inject(r){this.renderers.set(this.renderers.size+1,r);return this.renderers.size},onScheduleFiberRoot(){},onCommitFiberRoot(){},onCommitFiberUnmount(){},onPostCommitFiberRoot(){}};"});
    await page.setContent(html);
    await page.addScriptTag({ content: "window.__name=(f)=>f;" });
    if(referenceEpoch||P.capture.callerTree){const versions=await page.evaluate(()=>[...window.__REACT_DEVTOOLS_GLOBAL_HOOK__.renderers.values()].map(r=>[r.rendererPackageName,r.version]));assert(versions.length===1&&versions[0][0]==='react-dom'&&reader.REACT_TESTED.test(versions[0][1]),'reference-renderer-not-tested');}
    await page.evaluate(async (family) => {
      await document.fonts.load("500 14px " + JSON.stringify(family));
      if (!document.fonts.check("500 14px " + JSON.stringify(family))) throw Error("missing font: " + family);
    }, P.capture.font.family);
    const capture = { variants: [], assets: {}, gaps: [],...(callerEpoch?{callerContext:callerEpoch.resolution.digest}:{}) };
    const readCaller=async()=>{const {render,...witness}=await page.evaluate(()=>window.__dsCallerTree());return {...witness,renderSha256:hash(render)};};
    if(P.capture.callerTree)capture.callerTree={version:1,witnessSha256:hash(callerCodec.toString()+callerWitness.toString()),environmentSha256:hash(pinned.environment),settings:reader.PAGE};
    const spins = Object.entries(P.appearance.parts).filter(([, p]) => p.sampleSpin === true);
    for (const variant of P.appearance.variants) {
      const policy=P.capture.callerTree?await callerPolicy(page,callerEpoch,P,variant,reader.PAGE.clock):{};
      if(P.capture.callerTree)await page.evaluate(p=>window.__dsSetCallerPolicy(p),policy);
      await page.evaluate((p) => window.render(p), variant.props ?? {});
      await page.waitForTimeout(100);
      if (P.appearance.preview) {
        await page.mouse.move(0, 0); await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
        const subject = page.locator(P.appearance.parts.root.selector);
        if (variant.captureState === 'hover') await subject.hover();
        if (variant.captureState === 'focus-visible') await page.keyboard.press('Tab');
        await page.evaluate(() => document.body.removeAttribute('tabindex'));
      }
      const assertState = async () => {
        if (P.appearance.preview) assert(await page.locator(P.appearance.parts.root.selector).evaluate((n, state) =>
          n.matches(':hover') === (state === 'hover') && n.matches(':focus-visible') === (state === 'focus-visible'), variant.captureState), 'source state was not reached');
      };
      await assertState();
      if (spins.length) await page.evaluate(sampleDeclaredSpin, spins.map(([, p]) => p.selector));
      const fields=await readFieldPlaceholders(page,P),field=authoredBehavior(B.components[B.root])?.semantics.nativeTextInput;
      if(field){const observed=fields.placeholder,inputs={...P.capture.props,...variant.props};assert(observed,'missing observed native field');for(const key of ['disabled','required']){const prop=field.attrs[key].slice(1,-1),fallback=field.bindings.props.find(p=>p.bindings.code.prop===prop).default;assert.equal(observed[key],inputs[prop]??fallback,'native field attribute differs: '+key);}if(field.sourceValueInk){const rgb=observed.valueColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/);assert(rgb&&'#'+rgb.slice(1).map(v=>Number(v).toString(16).padStart(2,'0')).join('')===resolved(B,field.sourceValueInk.slice(1,-1)),'source-owned value ink differs');}}
      const disclosure=authoredBehavior(B.components[B.root])?.semantics.nativeDisclosure;
      const context=disclosure?await observeDisclosure(page,P,variant,disclosure,id=>resolved(B,id)):undefined;
      const callerContext=callerEpoch?await captureCallerContexts(page,callerEpoch,P,variant,observe,reader.PAGE.clock,policy):undefined;
      const contextReferences=callerEpoch&&referenceEpoch?await sampleReferenceContext(page,referenceEpoch,observe,variant.key,reader.PAGE.clock):undefined;
      const ownership=P.capture.storyOwnership?await page.evaluate(k=>window.__dsInspectOwnership(k),variant.key):undefined;
      const v = await page.evaluate(observe, { P, variant, fields, ownership });
      const callerPaint=P.capture.callerTree?canonical({parts:v.parts,assets:v.assets}):undefined;
      if(P.capture.callerTree){v.callerTree=await readCaller();validateCallerWitness(v.callerTree,new Map([[P.component.id,true],...callers.map(([id])=>[id,true])]));}
      if(ownership)v.ownership=ownership;
      if(callerEpoch)v.callerContext=callerContext;
      if(referenceEpoch)v.references=contextReferences??await sampleReferenceContext(page,referenceEpoch,observe,variant.key,reader.PAGE.clock);
      if(disclosure)v.sourceContentContext=context;
      if(field)v.fieldInputs=fields;
      for (const [slot, dep] of Object.entries(P.instances)) if ((dep.colorByAxis !== undefined||dep.paint==='monochrome') && !v.parts[slot].absent) {
        const token = instancePaint(dep, variant.axes);
        v.parts[slot].instancePaint = { token, ...await page.evaluate(observePaint, { selector: P.appearance.parts[slot].selector + ' > svg', paint: dep.paint ?? 'fills', expected: resolved(B, token) }) };
      }
      for (const [part] of spins) if (!v.parts[part].absent)
        capture.gaps.push({ variant: variant.key, part, reason: 'Declared spin sampled at its initial phase; this still capture does not represent motion.' });
      for (const [id, asset] of Object.entries(v.assets)) {
        if (capture.assets[id]) assert.equal(canonical(asset), canonical(capture.assets[id]), 'variant-dependent SVG requires separate dependencies: ' + id);
        else capture.assets[id] = asset;
      }
      delete v.assets;
      capture.variants.push(v);
      await page.locator(P.appearance.parts.root.selector).screenshot({ path: path.join(out, variant.key + ".png") });
      if(P.capture.callerTree){
        assert.equal(canonical(await readCaller()),canonical(v.callerTree),'caller-tree-changed-during-capture');
        const after=await page.evaluate(observe,{P,variant,fields,ownership});assert.equal(canonical({parts:after.parts,assets:after.assets}),callerPaint,'caller-tree-original-appearance-changed');
        await page.evaluate(tree=>window.__dsReplayCallerTree(tree),v.callerTree.occurrences[0].tree);await page.waitForTimeout(100);
        assert.equal(canonical(await readCaller()),canonical(v.callerTree),'caller-tree-replay-changed');
        const replay=await page.evaluate(observe,{P,variant,fields,ownership});assert.equal(canonical({parts:replay.parts,assets:replay.assets}),callerPaint,'caller-tree-replay-appearance-changed');
      }
      if(callerEpoch)assert.equal(canonical(await captureCallerContexts(page,callerEpoch,P,variant,observe,reader.PAGE.clock,policy)),canonical(v.callerContext),'caller-context-changed-during-capture');
      if(referenceEpoch)assert.equal(canonical(await sampleReferenceContext(page,referenceEpoch,observe,variant.key,reader.PAGE.clock)),canonical(v.references),'reference-occurrence-changed-during-capture');
      if(ownership)assert.equal(canonical(await page.evaluate(k=>window.__dsInspectOwnership(k),variant.key)),canonical(ownership),'story-ownership-changed-during-capture');
      await assertState();
      if (spins.length) assert.equal(await page.evaluate(() => document.getAnimations().length), 0, 'animation restarted during capture');
    }

    for (const id of Object.keys(P.dependencies)) assert(capture.assets[id], 'unobserved dependency: ' + id);
    for (const id of Object.keys(P.appearance.parts)) {
      const template = capture.variants.find(v => !v.parts[id].absent);
      assert(template, 'unobserved part: ' + id);
      for (const v of capture.variants) if (v.parts[id].absent) {
        v.parts[id] = { styles: { ...template.parts[id].styles, visible: false }, tokens: { ...template.parts[id].tokens },
          projection: { kind: 'absent-dom', templateVariant: template.key } };
        capture.gaps.push({ variant: v.key, part: id, reason: 'Source element absent; hidden geometry is a projection template.' });
      }
    }
    const appearance = contractFromCapture(P.appearance, capture, {
      kind: "code-capture",
      path: "capture.json",
      sha256: hash(capture),
      previewSha256: hash(html),
      pairing: { path: "profile.json", sha256: hash(P) },
      storybook: { url: P.story, indexSha256: fileHash(path.resolve(root, P.story)), ...(P.capture.storyExport?{export:P.capture.storyExport,...(P.capture.storyOwnership?{ownership:P.capture.storyOwnership}:{}),...(P.capture.callerTree?{callerTree:1}:{})}:{}) },
    });
    for (const [id, asset] of Object.entries(capture.assets)) Object.assign(B.components[id], asset);
    seal(B);
    const parent = B.components[B.root];
    for (const d of parent.requires) d.revision = B.components[d.id].revision;
    parent.appearance = appearance;
    if(referenceEpoch){
      B.references=structuredClone(referenceEpoch.resolution);
      for(const id of new Set(Object.values(referenceGroups(B.references,P.appearance.variants)).flatMap(g=>Object.values(g).map(b=>b.member)))){assert(!B.components[id],'reference-local-component-collision');parent.requires.push({id,revision:B.references.children[id].contractRevision});}
    }
    seal(B);
    for (const v of capture.variants)
      for (const part of Object.values(v.parts))
        for (const [field, id] of Object.entries(part.tokens))
          assert.equal(part.styles[field], resolved(B, id), "binding does not resolve to rendered value: " + id);
    for (const g of inputs) assert.equal(fileHash(g.file), g.sha256, "source changed during capture: " + g.file);
    referenceEpoch?.verify();callerEpoch?.verify();
    for (const [file, value] of Object.entries({
      ...(P.capture.storyExport?{'profile.json':P}:{}),
      "capture.json": capture,
      "bundle.json": B,
      "environment.json": pinned.environment,
      "build-inputs.json": Object.keys(built.metafile.inputs),
      "source-inputs.json": inputs,
    }))
      writeFileSync(path.join(out, file), canonical(value));
    writeFileSync(path.join(out, "preview.html"), html);
    return B;
  } finally {
    await pinned.browser.close();
    pinned.stop();
  }
}
