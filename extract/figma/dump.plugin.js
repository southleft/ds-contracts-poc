// BEGIN SHARED TEXT APPEARANCE
"use strict";var TextAppearanceCapture=(()=>{var m=Object.defineProperty;var A=Object.getOwnPropertyDescriptor;var S=Object.getOwnPropertyNames;var x=Object.prototype.hasOwnProperty;var O=(n,u)=>{for(var i in u)m(n,i,{get:u[i],enumerable:!0})},L=(n,u,i,s)=>{if(u&&typeof u=="object"||typeof u=="function")for(let o of S(u))!x.call(n,o)&&o!==i&&m(n,o,{get:()=>u[o],enumerable:!(s=A(u,o))||s.enumerable});return n};var R=n=>L(m({},"__esModule",{value:!0}),n);var v={};O(v,{observeTextAppearance:()=>N});function y(n,u=!1){if(!Array.isArray(n))return;let i=n.filter(t=>t&&t.visible!==!1);if(!i.length||!u&&!i.some(t=>t.blendMode!==void 0&&t.blendMode!=="NORMAL"))return;if(i.length!==1||i[0].type!=="SOLID")return{issue:"solid-fill-composition-source-paint-stack-unqualified"};let s=i[0],o=s.color,a=s.blendMode===void 0?"NORMAL":s.blendMode;if(a!=="MULTIPLY"&&a!=="NORMAL")return{issue:"solid-fill-composition-source-blend-unqualified"};let f=t=>typeof t=="number"&&Number.isFinite(t)&&t>=0&&t<=1&&Math.fround(t)===t,e=s.opacity===void 0?1:s.opacity;if(!o||![o.r,o.g,o.b,e].every(f)||o.a!==void 0&&o.a!==1)return{issue:"solid-fill-composition-source-values-unqualified"};let r=s.boundVariables?.color;return r!==void 0&&(!r||r.type!=="VARIABLE_ALIAS"||typeof r.id!="string"||!r.id)?{issue:"solid-fill-composition-source-variable-unqualified"}:{paint:{color:{r:o.r,g:o.g,b:o.b},opacity:e,blendMode:a},...r?{variableId:r.id}:{}}}function N(n,u){if(typeof n!="string"||!n.length||!Array.isArray(u)||!u.length)return;let i=e=>({issue:"text-appearance-"+e});if(n.length>65536||u.length>256)return i("budget-exceeded");let s=e=>typeof e=="number"&&Number.isFinite(e),o=e=>e===0||e===n.length||!(n.charCodeAt(e-1)>=55296&&n.charCodeAt(e-1)<=56319&&n.charCodeAt(e)>=56320&&n.charCodeAt(e)<=57343),a=[],f=0;for(let e of u){if(!e||!Number.isInteger(e.start)||!Number.isInteger(e.end)||e.start!==f||e.end<=e.start||e.end>n.length||!o(e.start)||!o(e.end)||e.characters!==n.slice(e.start,e.end))return i("range-unqualified");let r=e.fontName,t=e.lineHeight,c=e.letterSpacing;if(!r||typeof r.family!="string"||!r.family.trim()||typeof r.style!="string"||!r.style.trim()||!s(e.fontSize)||e.fontSize<=0||!s(e.fontWeight)||e.fontWeight<1||e.fontWeight>1e3)return i("font-unqualified");let g;if(r.variationSettings!==void 0){let l=r.variationSettings;if(!l||typeof l!="object"||Array.isArray(l)||![Object.prototype,null].includes(Object.getPrototypeOf(l))||Reflect.ownKeys(l).some(d=>{let b=Object.getOwnPropertyDescriptor(l,d);return typeof d!="string"||!/^[\x20-\x7e]{4}$/.test(d)||!b||!b.enumerable||!("value"in b)||!s(b.value)}))return i("font-unqualified");g=Object.fromEntries(Object.keys(l).map(d=>[d,l[d]]))}if(!t||!["AUTO","PIXELS","PERCENT"].includes(t.unit)||t.unit!=="AUTO"&&(!s(t.value)||t.value<0)||!c||!["PIXELS","PERCENT"].includes(c.unit)||!s(c.value))return i("spacing-unqualified");if(!["ORIGINAL","UPPER","LOWER","TITLE","SMALL_CAPS","SMALL_CAPS_FORCED"].includes(e.textCase)||!["NONE","UNDERLINE","STRIKETHROUGH"].includes(e.textDecoration))return i("decoration-unqualified");let p=y(e.fills,!0);if(!p||"issue"in p||p.paint.blendMode!=="NORMAL")return i("paint-unqualified");a.push({start:e.start,end:e.end,fontName:{family:r.family,style:r.style,...g===void 0?{}:{variationSettings:g}},fontSize:e.fontSize,fontWeight:e.fontWeight,lineHeight:t.unit==="AUTO"?{unit:"AUTO"}:{unit:t.unit,value:t.value},letterSpacing:{unit:c.unit,value:c.value},textCase:e.textCase,textDecoration:e.textDecoration,fill:p}),f=e.end}return f!==n.length?i("range-incomplete"):{characters:n,runs:a}}return R(v);})();
// END SHARED TEXT APPEARANCE
function captureTextAppearance(node) {
 if(!node.characters || typeof node.getStyledTextSegments !== 'function')return undefined;
 try {
  return TextAppearanceCapture.observeTextAppearance(node.characters,node.getStyledTextSegments([
   'fontName','fontSize','fontWeight','lineHeight','letterSpacing','fills','textCase','textDecoration'
  ]));
 } catch (_) { return {issue:'text-appearance-range-read-failed'}; }
}

// Raw local geometry; never replace it with a rotated absolute bounding box.
function observeLocalGeometry(nodeId,parentId,transform,width,height,parentWidth,parentHeight) {
 if(typeof nodeId!=='string'||!nodeId||typeof parentId!=='string'||!parentId||nodeId===parentId||
    !Array.isArray(transform)||transform.length!==2||!transform.every(row=>Array.isArray(row)&&row.length===3&&row.every(n=>typeof n==='number'&&Number.isFinite(n)))||
    ![width,height,parentWidth,parentHeight].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0))return undefined;
 return {nodeId,parentId,transform:transform.map(row=>[...row]),localSize:{width,height},parentSize:{width:parentWidth,height:parentHeight}};
}

// BEGIN SHARED REFLECTED HUG GEOMETRY
function observeReflectedHugGeometry(node, parent) {
    if (!parent || node.type !== 'FRAME' || parent.type !== 'FRAME' || typeof node.id !== 'string' || !node.id ||
        typeof parent.id !== 'string' || !parent.id || node.id === parent.id)
        return;
    const matrix = (m) => Array.isArray(m) && m.length === 2 && m.every(row => Array.isArray(row) && row.length === 3 &&
        Array.from({ length: 3 }, (_, i) => Object.hasOwn(row, i) && typeof row[i] === 'number' && Number.isFinite(row[i])).every(Boolean));
    if (!matrix(node.relativeTransform) || !matrix(parent.relativeTransform))
        return;
    // Capture only the relevant reflected context; exact admissibility is below.
    if (node.relativeTransform[0][0] !== -1 || node.relativeTransform[1][1] !== -1 ||
        parent.relativeTransform[0][0] !== -1 || parent.relativeTransform[1][1] !== -1)
        return;
    const size = (n) => ({ width: n.size?.x ?? n.width, height: n.size?.y ?? n.height });
    const n = size(node), p = size(parent);
    if (![n.width, n.height, p.width, p.height].every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0))
        return;
    const mode = (n) => typeof n.layoutMode === 'string' ? n.layoutMode : n.layoutMode === undefined ? 'NONE' : undefined;
    const sizing = (n) => typeof n.layoutSizingHorizontal === 'string' && typeof n.layoutSizingVertical === 'string'
        ? { horizontal: n.layoutSizingHorizontal, vertical: n.layoutSizingVertical } : undefined;
    const ns = sizing(node), ps = sizing(parent), nm = mode(node), pm = mode(parent), c = node.constraints;
    if (!ns || !ps || !nm || !pm || !c || typeof c.horizontal !== 'string' || typeof c.vertical !== 'string')
        return;
    if (typeof node.clipsContent !== 'boolean' || typeof parent.clipsContent !== 'boolean')
        return;
    const bindings = (n) => n.boundVariables === undefined ? [] :
        n.boundVariables && typeof n.boundVariables === 'object' && !Array.isArray(n.boundVariables) ? Object.keys(n.boundVariables).sort() : undefined;
    const limits = (n) => [n.minWidth, n.minHeight, n.maxWidth, n.maxHeight].map(v => v === undefined || v === null ? null : v);
    const nb = bindings(node), pb = bindings(parent), nl = limits(node), pl = limits(parent);
    if (!nb || !pb || [...nl, ...pl].some(v => v !== null && (typeof v !== 'number' || !Number.isFinite(v))) ||
        [node.clipsContent, parent.clipsContent, node.isMask, parent.isMask].some(v => v !== undefined && typeof v !== 'boolean'))
        return;
    return { nodeId: node.id, parentId: parent.id, size: n, parentSize: p,
        transform: node.relativeTransform.map(row => [...row]), parentTransform: parent.relativeTransform.map(row => [...row]),
        sizing: ns, parentSizing: ps, constraints: { horizontal: c.horizontal, vertical: c.vertical }, layoutMode: nm, parentLayoutMode: pm,
        boundProperties: nb, parentBoundProperties: pb, limits: nl, parentLimits: pl,
        clipsContent: node.clipsContent === true, parentClipsContent: parent.clipsContent === true, isMask: node.isMask === true, parentIsMask: parent.isMask === true };
}
// END SHARED REFLECTED HUG GEOMETRY

// Some readable standalone definitions have no page parent but report remote=false.
// Capture only the observed definition, corroborated by an independent ID lookup.
async function captureDetachedMainSnapshot(node, captureFileKey, lookup) {
  const valid = n => n && n.type === 'COMPONENT' && n.remote === false &&
    n.removed === false && n.parent === null && typeof n.id === 'string' && !!n.id &&
    typeof n.key === 'string' && /^[0-9a-f]{40}$/i.test(n.key) && Array.isArray(n.children) &&
    Number.isFinite(n.width) && n.width > 0 && Number.isFinite(n.height) && n.height > 0 &&
    !Object.keys(n.variantProperties || {}).length;
  if (!valid(node) || typeof captureFileKey !== 'string' || !captureFileKey)
    throw new Error('DEPENDENCY_CAPTURE_DETACHED_SNAPSHOT_UNQUALIFIED');
  const direct = await lookup(node.id);
  if (!valid(direct) || direct.id !== node.id || direct.key !== node.key)
    throw new Error('DEPENDENCY_CAPTURE_DETACHED_SNAPSHOT_LOOKUP_MISMATCH');
  return {kind:'detached-main-snapshot',captureFileKey,componentKey:node.key,nodeId:node.id,
    lookup:{nodeId:direct.id,componentKey:direct.key}};
}

// A readable detached remote main is a snapshot in the consuming file, not
// authority over its original library. Variant fragments cannot establish a
// remote set's missing API domain and therefore remain refused.
function captureRemoteMainSnapshot(node, captureFileKey) {
  if (!node || node.type !== 'COMPONENT' || node.remote !== true || node.parent !== null ||
      typeof captureFileKey !== 'string' || !captureFileKey ||
      typeof node.key !== 'string' || !/^[0-9a-f]{40}$/i.test(node.key) ||
      typeof node.id !== 'string' || !node.id || !Array.isArray(node.children) ||
      !Number.isFinite(node.width) || node.width <= 0 || !Number.isFinite(node.height) || node.height <= 0 ||
      Object.keys(node.variantProperties || {}).length)
    throw new Error('DEPENDENCY_CAPTURE_REMOTE_SNAPSHOT_UNQUALIFIED');
  return {kind:'remote-main-snapshot',captureFileKey,componentKey:node.key,nodeId:node.id};
}

function captureRemoteSetSnapshot(node, captureFileKey) {
  const fail = (reason, detail = '') => { throw new Error('DEPENDENCY_CAPTURE_REMOTE_SET_SNAPSHOT_UNQUALIFIED: ' + (node && node.name || '<unnamed>') + ' (' + (node && node.id || '<unknown>') + '): ' + reason + (detail ? ' — ' + detail : '')); };
  const key = value => typeof value === 'string' && /^[0-9a-f]{40}$/i.test(value);
  if (!node || node.type !== 'COMPONENT_SET' || node.remote !== true || node.parent !== null ||
      !captureFileKey || !key(node.key) || !node.id || !Array.isArray(node.children)) fail('set-identity');
  const axes = Object.entries(node.componentPropertyDefinitions || {}).filter(([,d]) => d.type === 'VARIANT');
  if (!axes.length || axes.some(([,d]) => !Array.isArray(d.variantOptions) || !d.variantOptions.length ||
      new Set(d.variantOptions).size !== d.variantOptions.length)) fail('variant-domain');
  const count = axes.reduce((n,[,d]) => n*d.variantOptions.length,1);
  if (count > 4096 || count !== node.children.length) fail('domain-cardinality', 'declared=' + count + ', observed=' + node.children.length);
  const tuples = new Set(), ids = new Set(), keys = new Set();
  const variants = node.children.map(n => {
    const values = n.variantProperties || {};
    if (n.type !== 'COMPONENT' || n.remote !== true || n.parent !== node || !n.id || !key(n.key) ||
        !Array.isArray(n.children) || !Number.isFinite(n.width) || n.width <= 0 || !Number.isFinite(n.height) || n.height <= 0 ||
        Object.keys(values).length !== axes.length || axes.some(([name,d]) => !d.variantOptions.includes(values[name]))) fail('variant-identity-or-domain', n.id || '<unknown>');
    const tuple = JSON.stringify(axes.map(([name]) => values[name]));
    if (tuples.has(tuple) || ids.has(n.id) || keys.has(n.key)) fail('duplicate-variant', n.id);
    tuples.add(tuple); ids.add(n.id); keys.add(n.key);
    return {nodeId:n.id,componentKey:n.key,values:{...values}};
  });
  return {kind:'remote-set-snapshot',captureFileKey,componentKey:node.key,nodeId:node.id,variants};
}

function observeInstanceGeometry(nodeId, componentId, transform, width, height) {
  if (typeof nodeId !== 'string' || !nodeId || typeof componentId !== 'string' || !componentId ||
      !Array.isArray(transform) || transform.length !== 2 ||
      !transform.every(row => Array.isArray(row) && row.length === 3 && row.every(value => typeof value === 'number' && Number.isFinite(value))) ||
      typeof width !== 'number' || !Number.isFinite(width) || width <= 0 ||
      typeof height !== 'number' || !Number.isFinite(height) || height <= 0) return undefined;
  return {nodeId, componentId, transform: transform.map(row => [...row]), localSize: {width, height}};
}

// A mixed aggregate may still have one font over the entire character range.
// Prove coverage and identical complete FontName records; never borrow a sibling
// face or choose the first run of genuinely mixed typography.
function observedTextFont(node) {
  if (node.fontName !== figma.mixed) return node.fontName;
  if (!node.characters || typeof node.getStyledTextSegments !== 'function') return undefined;
  try {
    const segments = node.getStyledTextSegments(['fontName']);
    if (!Array.isArray(segments) || !segments.length) return undefined;
    const canonical = value => value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
    let end = 0, font, key;
    for (const segment of segments) {
      const name = segment.fontName;
      if (segment.start !== end || !Number.isInteger(segment.end) || segment.end <= end || segment.end > node.characters.length ||
          segment.characters !== node.characters.slice(segment.start, segment.end) ||
          !name || typeof name.family !== 'string' || !name.family.trim() || typeof name.style !== 'string' || !name.style.trim()) return undefined;
      const next = JSON.stringify(canonical(name));
      if (key !== undefined && next !== key) return undefined;
      font = name; key = next; end = segment.end;
    }
    return end === node.characters.length ? font : undefined;
  } catch (_) { return undefined; }
}

const previousInvisibleChildFlag = figma.skipInvisibleInstanceChildren;
try {
figma.skipInvisibleInstanceChildren = false;
// Design-side ANATOMY dump — the canonical node-tree capture.
// v1.48 carries PERCENT line heights as drawn pixels (+ lineHeightUnit PERCENT /
// AUTO) and textDecoration UNDERLINE / STRIKETHROUGH, in the spelling of the
// REST twin (extract/figma/rest/map.ts, REST dump v1.44).
// v1.47 preserves observed LEFT text alignment independently of CSS defaults.
//
// dump v1.31 (Phase 2 fix round 2, 2026-08-23) — ten facts the Phase 2 exam
// measured as SILENT on the REST route, now read by BOTH producers in ONE
// spelling (extract/figma/rest/map.ts is the REST twin of every line below;
// extract/figma/conformance pins each at both boundaries):
//   fillHeight         layoutSizingVertical === 'FILL' — the vertical twin of
//                      fillWidth (cross-axis stretch under a ROW parent, grow
//                      under a COLUMN parent; propose disambiguates)
//   text.fontFamily    fontName.family, verbatim (Inter included — "Inter
//                      drawn" and "not captured" must stay different facts)
//   text.textAlign     textAlignHorizontal LEFT | CENTER | RIGHT | JUSTIFIED;
//                      observed LEFT carries since v1.47, independently of
//                      CSS inheritance or user-agent button styles
//   effectStyle /      effectStyleId → the EffectStyle's name and publish key
//   effectStyleKey     (provenance beside the carried box-shadow)
//   effects[].bound    per-channel variable bindings (radius / spread / color /
//                      offsetX / offsetY → slash-form name); a binding whose
//                      variable cannot be fetched is variable-unresolved
//   reactions          prototype wiring as DATA beside the v1.27 receipt:
//                      trigger, action, destination id + NAME, transition,
//                      duration in ms — read only to be named
//   hostOverrides      InstanceNode.overrides entries whose overriddenFields go
//                      beyond 'characters' → { path, fields, fill } (the
//                      descendant's first solid when fills is among them);
//                      the same walk textOverrides already used
//   fixedSwaps         INSTANCE_SWAP applied values on a nested instance →
//                      { id, name, key } of the swapped-in main component
//                      (was `continue`d — "slots ride propRefs" named THIS
//                      node's host binding, a different fact)
//   itemReverseZIndex  captured only when true (paint order reversed)
//   targetAspectRatio  { x, y } when both > 0 (the aspect lock)
//
// Transport-agnostic Plugin API script (same boundary as extract/figma-dump.js
// and parity/extract-figma.plugin.js): run it through any console/plugin-runner
// bridge that executes Plugin API code in the open file, then save the returned
// JSON and feed it to `npm run extract:figma -- <dump.json>`.
//
// Where extract/figma-dump.js reads only the API surface, this script reads the
// DRAWN STRUCTURE — the facts propose.ts inverts into a contract's anatomy:
//
//   name / type        node identity ("track", FRAME) — part names come from here
//   layout             auto-layout: mode/primary/counter (direction/justify/align),
//                      literal spacing + padding [top,right,bottom,left], sizing modes.
//                      dump v1.12: `wrap` (layoutWrap === 'WRAP') and `rowSpacing`
//                      (counterAxisSpacing, ONLY when it differs from itemSpacing —
//                      Figma leaves it null to follow, which is what one CSS `gap`
//                      already means). The emitter has written layoutWrap from a
//                      contract's `layout.wrap` since v15 and nothing read it back,
//                      so a wrapping row returned as a single line with no receipt.
//                      dump v1.17: mode 'GRID' (A2 layout grammar, probes P1–P14)
//                      — the flex-era primary/counter/spacing are NOT emitted
//                      (inert defaults on GRID frames, invented facts); instead
//                      `grid: { rows, columns, rowGap, columnGap, flow? }` carries
//                      normalized tracks ({px}|{fr}|{fit:true} ← FIXED/FLEX/HUG),
//                      both gaps, and 'row' auto-flow. Per-child placement rides
//                      `cell` (anchors/spans/aligns, ABSOLUTE-gated per P13; not
//                      captured under ROW_AUTO_FLOW — order is the fact, P5).
//                      Occupancy beyond the declared tracks degrades under
//                      grid-implicit-tracks-lossy (P9).
//   bound              variable bindings: Plugin-API field → variable name
//                      (slash-form, e.g. paddingLeft: "space/inset-x/sm")
//   minWidth/minHeight/maxWidth/maxHeight
//                      literal min/max sizing in px (dump v1.4) — carried as
//                      style facts (a drawn minHeight 44 is a tap-target
//                      fact); bound min/max variables ride `bound` instead.
//                      dump v1.30: OMITTED when 0 (Figma's FrameNode default
//                      is always a number; writing 0 invented a tap-target
//                      fact and propose minted `min-width: 0`).
//   _variables         top-level channel (dump v1.4): every variable a
//                      binding resolved through, keyed by slash-form name →
//                      { type, value } — the RESOLVED value for the consuming
//                      mode (Variable.resolveForConsumer). Colors are hex
//                      strings; floats stay raw numbers. The playground
//                      registers these as an import-scoped token layer so the
//                      proposal's real-name refs resolve and render.
//                      dump v1.6: multi-mode collections also carry `modes`
//                      (mode NAME → resolved value per mode) — the channel
//                      §3 theme-mode promotion resolves through.
//   cornerRadius       literal uniform radius (bound radii appear in `bound`)
//   sourceFillComposition exact native MULTIPLY paint and independent variable ID;
// v1.54: sourceNormalFillComposition exact NORMAL peers for mixed-composition cells;
//                      unsupported composition remains a named proposal refusal.
//   fill / stroke      first visible solid paint: { var: name } when bound,
//                      { hex: "rrggbb" } when raw, plus { alpha } when the
//                      paint's effective opacity < 1 (dump v1.1) — raw paints
//                      are REPORTED by propose.ts, never silently tokenized
//   gradient           first visible GRADIENT_LINEAR fill (dump v1.16):
//                      normalized-object-space handles (start → ramp 0,
//                      end → ramp 1, gradientTransform inverted) + stops
//                      (resolved hex/alpha, bound variable NAME per stop when
//                      one rides it). Carried alone or over a SOLID drawn
//                      below it (CSS background-color under background-image).
//                      RADIAL/ANGULAR/DIAMOND stay paint-unsupported receipts.
//   strokeWeight       literal stroke weight (bound weights appear in `bound`).
//                      ABSENT when the four sides differ (dump v1.34) — see
//                      strokeWeights; one stroke carries one spelling.
//   strokeWeights      { top, right, bottom, left } literal side weights in px
//                      (dump v1.34) — written ONLY when the sides are not all
//                      equal (Figma reports strokeWeight as figma.mixed then),
//                      INSTEAD of strokeWeight. A side's 0 is a drawn fact and
//                      is kept. Lowers to CSS border-top-width /
//                      border-right-width / border-bottom-width /
//                      border-left-width. Absence means not captured (dump
//                      ≤ v1.33 receipted stroke-weights-nonuniform), never 0.
//   strokesIncludedInLayout  true | false (dump v1.35) — whether the stroke
//                      takes LAYOUT SPACE. Written ONLY on an auto-layout
//                      frame that draws a visible stroke, and then always,
//                      `false` included: false (Figma's default for a drawn
//                      frame) paints the stroke over the padding and sizes the
//                      box as content + padding; true is CSS `border` under
//                      box-sizing: border-box. Absence means not captured
//                      (dump ≤ v1.34), never false.
//   text.textAutoResize  NONE | HEIGHT | WIDTH_AND_HEIGHT | TRUNCATE (dump
//                      v1.36) — how the text box sizes itself, verbatim on
//                      every text node. A box that sizes itself to its text
//                      (WIDTH_AND_HEIGHT) is a WHOLE number of pixels wide —
//                      the glyph advance rounded up — where the browser lays
//                      the same run out at its fractional advance; propose
//                      lowers that one value to Part.textAutoResize and the
//                      code surfaces round the box up. Absence means not
//                      captured (dump ≤ v1.35), never auto-width.
//   strokeAlign        INSIDE | CENTER | OUTSIDE (dump v1.11) — where the
//                      weight is drawn relative to the node box. Captured on
//                      EVERY stroke, INSIDE included: an absent field was
//                      being read as INSIDE by assumption, and the assumption
//                      was wrong on Untitled UI's Avatar focus ring. OUTSIDE
//                      lowers to the CSS outline vocabulary (which draws
//                      outside the border box and does not affect layout),
//                      INSIDE to border; CENTER keeps its receipt
//                      (stroke-align-unsupported) — the proposer lowers it
//                      to an outline pulled back by half the weight where
//                      the stroke takes no layout space (dump v1.48) and
//                      names the INSIDE-border approximation elsewhere.
//   fillWidth          layoutSizingHorizontal === 'FILL' — canvas projection of
//                      grow (row parents) / align:stretch (column parents)
//   text               characters, fontSize, fontStyle, named TextStyle (token
//                      identity: "badge" ← font.badge.size), bound fill var,
//                      and (dump v1.19) the bound fontSize VARIABLE — the size
//                      token's only carrier on a node that overrides its
//                      group's weight and so cannot ride a style
//   propRefs           componentPropertyReferences with property-id suffixes
//                      stripped: characters→TEXT, mainComponent→INSTANCE_SWAP,
//                      visible→BOOLEAN ("Show X" optional-part convention)
//   instanceOf         INSTANCE nodes: the main component's owning set name
//   componentProperties INSTANCE nodes (dump v1.1, additive): applied property
//                      values, so nested component refs keep their fixed props
//                      — VARIANT and TEXT-property values alike (a TEXT
//                      component property's characters ride here, keyed with
//                      the Plugin API's "#id" suffix). A component set with NO
//                      TEXT property has nothing to carry in this channel:
//                      its hosts override characters DIRECTLY, which is
//                      `textOverrides` below.
//   textOverrides      INSTANCE nodes (dump v1.10): the characters a HOST sets
//                      on this instance's text descendants when the child
//                      component exposes NO TEXT property — the field case
//                      dump v1.1–v1.9 dropped entirely (Untitled UI's Tooltip
//                      and Avatar have zero TEXT properties, so a slider's
//                      "0%" and an avatar group's "+5" chip were invisible and
//                      the child's own default characters rendered instead).
//                      Source: InstanceNode.overrides, filtered to entries
//                      whose overriddenFields include 'characters' — Figma's
//                      own answer to "what did this host change?", never a
//                      diff we compute. Keyed by the overridden node's NAME
//                      PATH inside the instance ("Content/Text"), value = the
//                      drawn characters. This is the ONE targeted read-only
//                      walk into instance internals (dump v1 otherwise never
//                      recurses); an override the walk cannot locate is a
//                      named degradation, never a guess.
//   instanceKey /      INSTANCE nodes (dump v1.5): the main component's publish
//   instanceSetKey     key and its owning set's key — rename-safe identity the
//                      session-linking resolver matches against in-scope
//                      contracts' anchors (componentSetKey first, name fallback)
//   bbox               INSTANCE nodes (dump v1.5): the OBSERVED bounding box —
//                      honest geometry for child STUBS (a correctly-sized box;
//                      instance internals still never recursed)
//   swapPreferredValues set-level (dump v1.5): INSTANCE_SWAP preferredValues
//                      (component keys) → slot `accepts` where the keys resolve.
//                      dump v1.18: NATIVE SLOT definitions carry the SAME
//                      channel — an emitted slot's `accepts` now lives on a
//                      SLOT property, and reading only INSTANCE_SWAP made the
//                      constraint invisible the moment slots went native
//   slotDescriptions   set-level (dump v1.18): the SLOT property `description`
//                      — the ONE surface carrying what Figma cannot enforce
//                      (min/max/required/acceptsMode "restrict"). Captured so
//                      propose can NAME the limit instead of inventing one
//   boolDefaults       set-level (dump v1.5): BOOLEAN property defaultValues —
//                      visibility-bound boolean prop defaults, captured evidence
//   fixedSize          in-flow fixed-size box (dump v1.8): drawn w/h from
//                      absoluteBoundingBox, captured for in-flow
//                      NON-auto-layout children of AUTO-layout parents whose
//                      layoutSizing is FIXED — the one class no other size
//                      channel touches (UUI tooltip arrow strip field case)
//   imageFill          first visible fill is an IMAGE paint (dump v1.7) —
//                      dump v1.9 carries the paint's imageHash STRING (the
//                      exported asset's name, <hash>.png; the bytes export
//                      rides a separate bridge pass over the same nodes);
//                      a hashless image paint keeps the v1.7 boolean marker
//   SLOT nodes         native Figma slots (Schema 2025, dump v1.5): carried
//                      verbatim (type 'SLOT', children walked) — propose maps
//                      them to the same contract slot part as INSTANCE_SWAP.
//                      dump v1.18: `slotKey` carries the UNSTRIPPED property id
//                      (propRefs strips the "#id" suffix, and slot identity IS
//                      the id — instance content is stored against it, so a
//                      name-only read cannot tell two same-named slots apart)
//
// REST DEAD END (probed 2026-08-08, docs/research/slots-recon-probes.md 2e):
// the REST file-nodes endpoint serializes SLOT nodes and their
// slotContentId, but returns componentPropertyDefinitions EMPTY — so
// preferredValues/description (the whole `accepts` carriage) are INVISIBLE
// over REST. This plugin dump is the authoritative slot reader; a REST-side
// lane must treat slot constraints as NOT READABLE, by name.
//
// NOT captured in v1 (declared limits, noted by propose.ts): element
// semantics, events. Read-only — mutates nothing.

// Target set names. EMPTY (the shipped default, dump v1.30 R8) = every local
// COMPONENT_SET / top-level COMPONENT on every page except the Slot utility —
// narrowed to the current selection when the selection holds sets or
// components (a variant selected inside a set counts as its set). A NON-EMPTY
// list is a contract: every name must be found, or the dump REFUSES BY NAME
// (it never returns a quiet partial). Either way the set names dumped are
// printed to the console and listed in `_provenance.sets`.
//
// Until R8 this shipped as ['Badge', 'Switch', 'Card'] — the repo's own
// fixture names — so the script run as this header documents (any console
// bridge, pasted unedited) silently dumped three MUI sets from the demo file
// and not one Flowbite stem. The plugin's Send tab rewrites the list at
// runtime to the set you picked (figma-sync/plugin/ui.html proposeFor) and
// was never affected.
const TARGET_SETS = [];
const TARGET_SET_IDS = [];
// Explicit native usage IDs; absence uses supported current selection.
const TARGET_OCCURRENCES = [];
// Send opts in to a complete, bounded local family. Other capture callers keep
// their historical scope. No imports or mutations are performed by this walk.
const INCLUDE_DEPENDENCIES = false;
const DEPENDENCY_SET_CAP = 64;
const DEPENDENCY_NODE_CAP = 50000;

await figma.loadAllPagesAsync();

// dump v1.13: ALL FIVE Figma constraint values, not three.
//
// The Plugin API's ConstraintType is MIN | CENTER | MAX | STRETCH | SCALE.
// Both capture sites mapped only the first three, so `H['STRETCH']` was
// undefined and the `if (h && v)` guard DROPPED THE WHOLE FIELD. That is not a
// lost fact, it is a SUBSTITUTED one: core/propose-figma.ts reads an absent
// field as `?? 'LEFT'` / `?? 'TOP'` and then bakes confident pinned-top-left
// geometry. Untitled UI's `Progress circle/Ring` is the
// candidate that surfaced it: 6 of its 16 occurrences are drawn with EQUAL
// insets on all four sides (12/12/12/12 in two), which is consistent with a
// stretched box — though NOT proof, since STRETCH permits ANY fixed insets and
// the other occurrences are unequal or have negative bottoms. What IS measured:
// 352 positioned boxes across the committed dumps carry NO constraints field,
// and until v1.13 a STRETCH or SCALE node was INDISTINGUISHABLE there from a
// genuine top-left pin.
//
// propose-figma.ts already carries a refusal for exactly this
// ("constraint AxB has no carried offset spelling"), and a plugin dump could
// NEVER trigger it — the only fixture that does is a HAND-AUTHORED conformance
// case (placement-constraints-scale.dump.json) written to contain a value the
// real capture cannot emit. The gate was green over a dead path, the same
// shape as the POLYGON incident.
//
// STRETCH is exactly CSS `left + right` (or `top + bottom`) with no size, so it
// is CARRIABLE; SCALE (proportional resize) has no CSS spelling and keeps the
// named refusal. Either way the fact now REACHES the decision.
const CONSTRAINT_H = { MIN: 'LEFT', MAX: 'RIGHT', CENTER: 'CENTER', STRETCH: 'STRETCH', SCALE: 'SCALE' };
const CONSTRAINT_V = { MIN: 'TOP', MAX: 'BOTTOM', CENTER: 'CENTER', STRETCH: 'STRETCH', SCALE: 'SCALE' };

const rgbToHex = (c) => {
  const h = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return h(c.r) + h(c.g) + h(c.b);
};

// dump v1.2: capture-side degradation receipts — the plugin mirror of the
// REST mapper's MapReport.degradations. Every channel this script reads but
// cannot carry lands here by name (STYLE-FIDELITY audit: zero silent loss).
const degradations = [];
const degrade = (code, nodePath, message) => degradations.push({ code, nodePath, message });
// Arbitrary-path vectors — still #42 receipts. REGULAR_POLYGON / ELLIPSE /
// rotated RECTANGLE are CARRIED since dump v1.3 (see dumpShape below).
// TWO APIs, TWO SPELLINGS, AND THIS FILE SPOKE THE WRONG ONE. A polygon is
// `REGULAR_POLYGON` in the REST API and `POLYGON` in the Plugin API. This
// script runs INSIDE the plugin, so every polygon missed SHAPE_KIND_BY_TYPE,
// dumpShape returned null, and the node fell through to BOTH the
// vector-geometry and rotation degradations — carrying paints only and
// rendering as a box. The field case is the CBDS Tooltip pointer, which
// extract/figma/visual-parity/triage.ts still reports as a live Δ19-device-px
// defect and attributes to "the plugin channel does not carry it". It would
// have carried it. The REST mapper spells it correctly, the eval covers the
// REST path, and scripts/plugin-engine-mock-figma.mjs returned the REST
// spelling from createPolygon() — so the test agreed with the bug.
// Both spellings are accepted here rather than swapped, because this file is
// diffed against REST-derived fixtures and must read either.
const VECTOR_TYPES = ['VECTOR', 'STAR', 'LINE', 'BOOLEAN_OPERATION'];
const SHAPE_KIND_BY_TYPE = { REGULAR_POLYGON: 'polygon', POLYGON: 'polygon', ELLIPSE: 'ellipse', RECTANGLE: 'rect' };
const round2 = (n) => Math.round(n * 100) / 100;

// Decor-shape capture (dump v1.3, #42) — the plugin mirror of
// extract/figma/rest/map.ts mapShape. The Plugin API gives the INTRINSIC
// (pre-rotation) size directly (node.width/height) and rotation in
// COUNTERCLOCKWISE degrees — negated into the dump's CSS-clockwise degrees.
// Placement (ABSOLUTE nodes only) comes from absoluteBoundingBox deltas,
// spelled center-preserving exactly like the REST mapper; constraints are
// normalized to the REST spelling (MIN→LEFT/TOP, MAX→RIGHT/BOTTOM).
// Same bounded syntax gate as schema filledPathIssue; route parity is tested.
function filledPathIssue(data) {
  if (typeof data !== 'string' || data.length === 0 || data.length > 65536) return 'filled-path-size';
  const token = /[MLCQZ]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/gy;
  let at = 0; const tokens = [];
  while (at < data.length) {
    if (/\s/.test(data[at])) { at++; continue; }
    if (data[at] === ',') {
      if (typeof tokens[tokens.length - 1] !== 'number') return 'filled-path-separator';
      at++;
      while (at < data.length && /\s/.test(data[at])) at++;
      if (at === data.length || !/[-+.0-9]/.test(data[at])) return 'filled-path-separator';
    }
    token.lastIndex = at;
    const match = token.exec(data);
    if (!match) return 'filled-path-command-or-character';
    const value = match[0];
    if (/^[MLCQZ]$/.test(value)) tokens.push(value);
    else { const n = Number(value); if (!Number.isFinite(n) || Math.abs(n) > 1e6) return 'filled-path-coordinate'; tokens.push(n); }
    if (tokens.length > 16384) return 'filled-path-complexity';
    at = token.lastIndex;
  }
  let open = false, drawn = false, subpaths = 0;
  for (let i = 0; i < tokens.length;) {
    const command = tokens[i++];
    if (typeof command !== 'string') return 'filled-path-missing-command';
    if (command === 'Z') { if (!open || !drawn) return 'filled-path-empty-subpath'; open = false; subpaths++; continue; }
    if (command === 'M') { if (open) return 'filled-path-open-subpath'; open = true; drawn = false; }
    else if (!open) return 'filled-path-missing-move';
    const start = i;
    while (i < tokens.length && typeof tokens[i] === 'number') i++;
    const count = i - start, arity = command === 'C' ? 6 : command === 'Q' ? 4 : 2;
    if (count === 0 || count % arity !== 0) return 'filled-path-arity';
    if (command !== 'M' || count > 2) drawn = true;
  }
  if (open) return 'filled-path-open-subpath';
  if (!subpaths) return 'filled-path-empty';
}

"use strict";
"use strict";
/** NONE is carried only for one convex, closed straight-sided contour.
 * Figma fills this contour even with no vector regions; all fill rules agree
 * on its interior. Preserve NONE for native creation and exact readback.
 * No curve, hole, overlap, coordinate rounding or winding inference. */
function filledPathsIssue(paths) {
    if (!Array.isArray(paths) || paths.length === 0 || paths.length > 32)
        return 'filled-path-count';
    for (const path of paths) {
        if (!path || typeof path !== 'object' || typeof path.data !== 'string' || typeof path.windingRule !== 'string')
            return 'filled-path-invalid-region';
        const issue = filledPathIssue(path.data);
        if (issue)
            return issue;
        if (path.windingRule === 'NONZERO' || path.windingRule === 'EVENODD')
            continue;
        if (path.windingRule !== 'NONE')
            return 'filled-path-winding-rule';
        if (paths.length !== 1)
            return 'filled-path-none-multiple-contours';
        const tokens = path.data.match(/[MLCQZ]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
        const commands = tokens.filter(token => /^[MLCQZ]$/.test(token));
        if (commands[0] !== 'M' || commands[commands.length - 1] !== 'Z' ||
            commands.filter(command => command === 'M').length !== 1 ||
            commands.filter(command => command === 'Z').length !== 1 ||
            commands.some(command => command !== 'M' && command !== 'L' && command !== 'Z'))
            return 'filled-path-none-contour-unqualified';
        const numbers = tokens.filter(token => !/^[MLCQZ]$/.test(token)).map(Number);
        // Native endpoints are float32. Refuse conversion that would alter them.
        if (numbers.some(number => Math.fround(number) !== number))
            return 'filled-path-none-coordinate-unqualified';
        const points = [];
        for (let at = 0; at < numbers.length; at += 2)
            points.push([numbers[at], numbers[at + 1]]);
        const same = (a, b) => a[0] === b[0] && a[1] === b[1];
        if (points.length > 1 && same(points[0], points[points.length - 1]))
            points.pop();
        if (points.length < 3 || points.length > 256)
            return 'filled-path-none-point-count';
        if (new Set(points.map(point => JSON.stringify(point))).size !== points.length)
            return 'filled-path-none-repeated-point';
        // A float32 product has at most 48 significant bits and is exact in a
        // double. Bounds above keep all six products away from overflow/underflow.
        // Accumulate the expanded determinant with error-free TwoSum operations;
        // its highest nonzero term gives the exact sign, without BigInt (which
        // is absent in Figma's plugin sandbox) or a geometric epsilon.
        const orientation = (a, b, c) => {
            let expansion = [];
            for (const term of [b[0] * c[1], -b[1] * c[0], b[1] * a[0], -b[0] * a[1], a[1] * c[0], -a[0] * c[1]]) {
                const next = [];
                let carry = term;
                for (const component of expansion) {
                    const sum = component + carry;
                    const virtualCarry = sum - component;
                    const error = (component - (sum - virtualCarry)) + (carry - virtualCarry);
                    if (error !== 0)
                        next.push(error);
                    carry = sum;
                }
                if (carry !== 0)
                    next.push(carry);
                expansion = next;
            }
            const highest = expansion[expansion.length - 1] ?? 0;
            return highest === 0 ? 0 : highest > 0 ? 1 : -1;
        };
        let direction = 0;
        // Every other vertex must lie strictly on the same side of every edge.
        // This proves convexity and excludes stars, crossings and degenerate edges.
        for (let i = 0; i < points.length; i++) {
            const a = points[i], b = points[(i + 1) % points.length];
            for (let j = 0; j < points.length; j++) {
                if (j === i || j === (i + 1) % points.length)
                    continue;
                const sign = orientation(a, b, points[j]);
                if (sign === 0 || (direction !== 0 && direction !== sign))
                    return 'filled-path-none-convexity-unqualified';
                direction = sign;
            }
        }
    }
    return undefined;
}

function strokedPathIssue(data) {
  if (typeof data !== 'string' || data.length === 0 || data.length > 65536)
    return 'stroked-path-size';
  const token = /[MLCQHVZ]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/gy;
  let at = 0;
  const tokens = [];
  while (at < data.length) {
    if (/[ \t\r\n]/.test(data[at])) { at++; continue; }
    if (data[at] === ',') {
      if (typeof tokens[tokens.length - 1] !== 'number') return 'stroked-path-separator';
      at++;
      while (at < data.length && /[ \t\r\n]/.test(data[at])) at++;
      if (at === data.length || !/[-+.0-9]/.test(data[at])) return 'stroked-path-separator';
    }
    token.lastIndex = at;
    const match = token.exec(data);
    if (!match) return 'stroked-path-command-or-character';
    const value = match[0];
    if (/^[MLCQHVZ]$/.test(value)) tokens.push(value);
    else {
      const number = Number(value);
      if (!Number.isFinite(number) || Math.abs(number) > 1e6) return 'stroked-path-coordinate';
      tokens.push(number);
    }
    if (tokens.length > 16384) return 'stroked-path-complexity';
    at = token.lastIndex;
  }
  let moved = false, drawn = false, subpathDrawn = false;
  for (let i = 0; i < tokens.length;) {
    const command = tokens[i++];
    if (typeof command !== 'string') return 'stroked-path-missing-command';
    if (command === 'M') {
      if (moved && !subpathDrawn) return 'stroked-path-empty-subpath';
      moved = true; subpathDrawn = false;
    } else if (!moved) return 'stroked-path-missing-move';
    if (command === 'Z') {
      if (typeof tokens[i] === 'number') return 'stroked-path-arity';
      if (!subpathDrawn) return 'stroked-path-empty';
      moved = false;
      continue;
    }
    const start = i;
    while (i < tokens.length && typeof tokens[i] === 'number') i++;
    const count = i - start, arity = command === 'C' ? 6 : command === 'Q' ? 4 : command === 'H' || command === 'V' ? 1 : 2;
    if (count === 0 || count % arity !== 0) return 'stroked-path-arity';
    if (command !== 'M' || count > 2) { drawn = true; subpathDrawn = true; }
  }
  if (moved && !subpathDrawn) return 'stroked-path-empty-subpath';
  return drawn ? undefined : 'stroked-path-empty';
}


function dumpStrokedPath(node, parent, instance = false) {
  // Winding does not paint an unfilled region. Preserve the centerline and
  // let the captured parent retain its own clipping policy.
  const paths = node.vectorPaths, t = node.relativeTransform, network = node.vectorNetwork;
  const paints = value => Array.isArray(value) ? value.filter(p => p.visible !== false) : null;
  const fills = paints(node.fills), strokes = paints(node.strokes), effects = paints(node.effects);
  const identity = value => Array.isArray(value) && value.length === 2 && value.every(row => Array.isArray(row) && row.length === 3 && row.every(Number.isFinite)) &&
    value[0][0] === 1 && value[0][1] === 0 && value[1][0] === 0 && value[1][1] === 1;
  const anchored = node.width > 0 && node.height > 0 && node.constraints && ['MIN','MAX','CENTER'].includes(node.constraints.horizontal) && ['MIN','MAX','CENTER'].includes(node.constraints.vertical);
  if (!parent || !['FRAME','COMPONENT',...(instance?['INSTANCE']:[])].includes(parent.type) || parent.layoutMode !== 'NONE' || !identity(parent.relativeTransform) ||
      ![parent.width, parent.height].every(n => Number.isFinite(n) && n > 0 && n <= 1e6) ||
      ![node.width,node.height].every(n => Number.isFinite(n) && n >= 0 && n <= 1e6) || node.width === 0 && node.height === 0 ||
      !anchored && (['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].some(k => parent[k] !== 0) ||
      !paints(parent.strokes) || paints(parent.strokes).length || typeof parent.clipsContent !== 'boolean') ||
      !identity(t) || Math.abs(t[0][2]) > 1e6 || Math.abs(t[1][2]) > 1e6 ||
      node.isMask !== false || !fills || fills.length || !effects || effects.length ||
      !strokes || strokes.length !== 1 || strokes[0].type !== 'SOLID' ||
      strokes[0].blendMode !== 'NORMAL' || node.blendMode !== 'PASS_THROUGH' && node.blendMode !== 'NORMAL' ||
      node.strokeAlign !== 'CENTER' || !Number.isFinite(node.strokeWeight) || node.strokeWeight <= 0 ||
      !['NONE', 'ROUND', 'SQUARE'].includes(node.strokeCap) || !['MITER', 'ROUND', 'BEVEL'].includes(node.strokeJoin) ||
      !Number.isFinite(node.strokeMiterLimit) || node.strokeMiterLimit < 1 || node.strokeMiterLimit > 1000 ||
      !Array.isArray(node.dashPattern) || node.dashPattern.length || node.cornerRadius !== 0 ||
      node.variableWidthStrokeProperties != null && (node.variableWidthStrokeProperties.widthProfile !== 'UNIFORM' || !Array.isArray(node.variableWidthStrokeProperties.variableWidthPoints) || node.variableWidthStrokeProperties.variableWidthPoints.length) ||
      node.complexStrokeProperties != null && node.complexStrokeProperties.type !== 'BASIC' ||
      Object.keys(node.boundVariables || {}).some(k => !['strokes', 'strokeWeight'].includes(k)) ||
      !anchored && (!node.constraints || !['SCALE', ...(node.height === 0 ? ['STRETCH'] : [])].includes(node.constraints.horizontal) || !['SCALE', ...(node.height === 0 ? ['STRETCH'] : [])].includes(node.constraints.vertical)) ||
      !Array.isArray(paths) || paths.length !== 1 || !['NONE','NONZERO','EVENODD'].includes(paths[0].windingRule) || strokedPathIssue(paths[0].data) ||
      !network || !Array.isArray(network.vertices) || !network.vertices.length ||
      (network.regions || []).some(r => !Array.isArray(r.fills) || r.fills.length || r.fillStyleId !== '') || network.vertices.some(v =>
        v.strokeCap !== undefined && v.strokeCap !== node.strokeCap ||
        v.strokeJoin !== undefined && v.strokeJoin !== node.strokeJoin ||
        v.cornerRadius !== undefined && v.cornerRadius !== 0)) return null;
  return { kind: 'stroked-path', width: node.width, height: node.height, strokePath: {
    data: paths[0].data, cap: node.strokeCap, join: node.strokeJoin, miterLimit: node.strokeMiterLimit,
    ...((anchored || node.height === 0) && (node.constraints.horizontal !== 'SCALE' || node.constraints.vertical !== 'SCALE') ? { constraints: { horizontal: node.constraints.horizontal, vertical: node.constraints.vertical } } : {}),
    viewport: { width: parent.width, height: parent.height, x: t[0][2], y: t[1][2] },
  } };
}

function nativeLineIssue(line) {
  if (!Number.isFinite(line.length) || line.length <= 0) return 'native-line-length-invalid';
  if (!Array.isArray(line.transform) || line.transform.length !== 2 ||
      line.transform.some(row => !Array.isArray(row) || row.length !== 3 || row.some(value => !Number.isFinite(value))))
    return 'native-line-transform-invalid';
  const [[a, c], [b, d]] = line.transform;
  if (Math.abs(Math.hypot(a, b) - 1) > 1e-6 || Math.abs(Math.hypot(c, d) - 1) > 1e-6)
    return 'native-line-transform-scale-unsupported';
  if (Math.abs(a * d - b * c) < 1e-6) return 'native-line-transform-collapsed';
  if (!['NONE', 'ROUND', 'SQUARE'].includes(line.cap)) return 'native-line-cap-unsupported';
  if (!['INSIDE', 'CENTER', 'OUTSIDE'].includes(line.align)) return 'native-line-alignment-invalid';
}
function dumpNativeLine(node, parent) {
  const line = { length: node.width, transform: node.relativeTransform, cap: node.strokeCap, align: node.strokeAlign };
  let issue = nativeLineIssue(line);
  if (!issue && node.height !== 0) issue = 'native-line-logical-height-invalid';
  if (!issue && parent && (parent.type === 'GROUP' || parent.type === 'BOOLEAN_OPERATION')) issue = 'native-line-parent-basis-unresolved';
  if (!issue && node.isMask) issue = 'native-line-mask-unsupported';
  if (!issue && node.dashPattern && node.dashPattern.length) issue = 'native-line-dashes-unsupported';
  if (!issue && line.cap !== 'NONE' && typeof node.strokeWeight === 'number' && node.strokeWeight > line.length) issue = 'native-line-short-cap-unqualified';
  if (issue) return null;
  const source = typeof node.id === 'string' ? { nodeId: node.id } : undefined;
  if (source && parent && typeof parent.id === 'string') source.parentId = parent.id;
  const constraints = node.constraints && { horizontal: CONSTRAINT_H[node.constraints.horizontal], vertical: CONSTRAINT_V[node.constraints.vertical] };
  return { kind: 'line', width: node.width, height: 0, ...(constraints && constraints.horizontal && constraints.vertical ? { constraints } : {}), line: { ...line,
    transform: line.transform.map(row => row.slice()), ...(source ? { source } : {}) } };
}

// Native API supplies strokeMiterLimit directly; never infer it from REST angles.
function dumpInsideMaskStroke(node) {
  const bound = (value) => !!value && typeof value === 'object' && Object.keys(value).length > 0;
  const strokes = Array.isArray(node.strokes) ? node.strokes.filter(p => p.visible !== false) : [];
  const p = strokes[0], color = p && p.color;
  if (node.type !== 'VECTOR' || node.isMask !== true || node.maskType !== 'ALPHA' || node.strokeAlign !== 'INSIDE' ||
      strokes.length !== 1 || !p || p.type !== 'SOLID' || !color || (p.opacity ?? 1) !== 1 || (color.a ?? 1) !== 1 ||
      p.blendMode && p.blendMode !== 'NORMAL' || (node.opacity ?? 1) !== 1 ||
      node.blendMode && !['NORMAL','PASS_THROUGH'].includes(node.blendMode) ||
      !Array.isArray(node.fills) || node.fills.some(p => p.visible !== false || bound(p.boundVariables)) ||
      (node.effects || []).some(p => p.visible !== false) || (node.dashPattern || []).length || node.children?.length ||
      bound(node.boundVariables) || bound(p.boundVariables) ||
      !Number.isFinite(node.strokeWeight) || node.strokeWeight <= 0 || node.strokeWeight > 1e6 ||
      !['NONE','ROUND','SQUARE'].includes(node.strokeCap) || !['MITER','ROUND','BEVEL'].includes(node.strokeJoin) ||
      !Number.isFinite(node.strokeMiterLimit) || node.strokeMiterLimit < 1 || node.strokeMiterLimit > 1000 ||
      ![color.r,color.g,color.b].every(v => Number.isFinite(v) && v >= 0 && v <= 1)) return null;
  return {align:'INSIDE',weight:node.strokeWeight,color:{r:color.r,g:color.g,b:color.b},
    cap:node.strokeCap,join:node.strokeJoin,miterLimit:node.strokeMiterLimit};
}

function dumpShape(node, parent) {
  if (node.type === 'LINE') return dumpNativeLine(node, parent);
  if (node.type === 'VECTOR') {
    const stroked = dumpStrokedPath(node, parent);
    if (stroked) return stroked;
    const paths = node.vectorPaths;
    const fills = Array.isArray(node.fills) ? node.fills.filter((p) => p.visible !== false) : [];
    const t = node.relativeTransform;
    const maskStroke = dumpInsideMaskStroke(node);
    const readable = (node.isMask === undefined || node.isMask === false || node.isMask === true && ['ALPHA','VECTOR'].includes(node.maskType)) &&
      Number.isFinite(node.width) && node.width > 0 && Number.isFinite(node.height) && node.height > 0 &&
      Array.isArray(paths) && paths.length > 0 && paths.length <= 32 && !filledPathsIssue(paths) &&
      t && t.length === 2 && t.every((row) => row.length === 3 && row.every(Number.isFinite)) &&
      ((t[0][0] === 1 && t[0][1] === 0 && t[1][0] === 0 && t[1][1] === 1) ||
        parent?.type === 'GROUP' && !node.isMask && !maskStroke &&
        Number.isFinite(t[0][0] * t[1][1] - t[0][1] * t[1][0]) && t[0][0] * t[1][1] - t[0][1] * t[1][0] !== 0) &&
      (maskStroke || fills.length === 1 && fills[0].type === 'SOLID') &&
      (node.blendMode === undefined || node.blendMode === 'NORMAL' || node.blendMode === 'PASS_THROUGH') &&
      (node.cornerRadius === undefined || node.cornerRadius === 0) &&
      (maskStroke || !(node.strokes || []).some((p) => p.visible !== false)) && !(node.effects || []).some((p) => p.visible !== false) && !node.children?.length;
    if (!readable) return null;
    const shape = { kind: 'path', width: node.width, height: node.height, paths: paths.map((p) => ({ data: p.data, windingRule: p.windingRule })) };
    if (t[0][0] !== 1 || t[0][1] !== 0 || t[1][0] !== 0 || t[1][1] !== 1) shape.affineTransform = t.map(row => row.slice());
    const parentAuto = parent && 'layoutMode' in parent && parent.layoutMode !== 'NONE';
    if (parent && (node.layoutPositioning === 'ABSOLUTE' || !parentAuto)) {
      shape.x = t[0][2]; shape.y = t[1][2];
      shape.right = parent.width - shape.x - shape.width; shape.bottom = parent.height - shape.y - shape.height;
      if (node.constraints) {
        const horizontal = CONSTRAINT_H[node.constraints.horizontal], vertical = CONSTRAINT_V[node.constraints.vertical];
        if (horizontal && vertical) shape.constraints = { horizontal, vertical };
      }
    }
    return shape;
  }

  const kind = SHAPE_KIND_BY_TYPE[node.type];
  if (!kind) return null;
  const rotation = round2(-(typeof node.rotation === 'number' ? node.rotation : 0));
  if (kind === 'rect' && rotation === 0) {
    // dump v1.7: an unrotated RECT is 'ordinary' only when auto-layout carries
    // its size; outside auto-layout (slider tracks, progress bars) or when
    // ABSOLUTE, nothing else carries width/height — carry it as shape.
    const parentAuto = parent && 'layoutMode' in parent && parent.layoutMode !== 'NONE';
    if (parentAuto && node.layoutPositioning !== 'ABSOLUTE') return null;
  }
  const shape = { kind, width: round2(node.width), height: round2(node.height) };
  if ((node.type === 'REGULAR_POLYGON' || node.type === 'POLYGON') && typeof node.pointCount === 'number') shape.sides = node.pointCount;
  if (node.type === 'ELLIPSE' && node.arcData && (Math.abs(node.arcData.endingAngle - node.arcData.startingAngle) < Math.PI * 2 - 1e-6 || node.arcData.innerRadius > 0)) {
    shape.arc = { start: round2(node.arcData.startingAngle), end: round2(node.arcData.endingAngle), innerRadius: round2(node.arcData.innerRadius), ...(["NONE", "ROUND", "SQUARE"].includes(node.strokeCap) ? {cap: node.strokeCap} : {}) };
  }
  if (rotation !== 0) shape.rotation = rotation;
  const box = node.absoluteBoundingBox;
  const parentBox = parent && parent.absoluteBoundingBox;
  // dump v1.7 (overlay-flattened class, round 2 iteration 2): a shape child
  // of a NON-auto-layout parent is x/y-placed exactly like every other child
  // there — the same rule the `abs` channel uses (layoutPositioning only
  // means something inside auto-layout). Previously only ABSOLUTE nodes got
  // placement, so slider/progress tracks and ring ellipses captured size but
  // LOST their canvas position and code stacked them in flow.
  const shapeParentAuto = parent && 'layoutMode' in parent && parent.layoutMode !== 'NONE';
  const shapePlaced = node.layoutPositioning === 'ABSOLUTE'
    || (parent && !shapeParentAuto && typeof node.x === 'number');
  if (shapePlaced && box && parentBox) {
    const cx = box.x - parentBox.x + box.width / 2;
    const cy = box.y - parentBox.y + box.height / 2;
    shape.x = round2(cx - shape.width / 2);
    shape.y = round2(cy - shape.height / 2);
    shape.right = round2(parentBox.width - cx - shape.width / 2);
    shape.bottom = round2(parentBox.height - cy - shape.height / 2);
    if (node.constraints) {
      const h = CONSTRAINT_H[node.constraints.horizontal];
      const v = CONSTRAINT_V[node.constraints.vertical];
      if (h && v) shape.constraints = { horizontal: h, vertical: v };
      else degrade('constraint-spelling-unknown', nodePath, 'constraints ' + node.constraints.horizontal + 'x' + node.constraints.vertical + ' has no dump spelling — the field is OMITTED, and propose reads an absent field as LEFTxTOP');
    }
  }
  return shape;
}

// dump v1.4: every variable a binding resolves through also lands in
// `_variables` with its RESOLVED value for the consuming node's mode —
// COLOR as hex ('#rrggbb', 8-digit when alpha < 1), FLOAT as the raw
// number, STRING/BOOLEAN as-is. A variable whose value cannot resolve is a
// named degradation, never a silent absence.
const capturedVariables = {};
// v1.42: a collection's mode values do not identify the mode of each
// consuming node. Keep the native binding identity, inherited selection and
// resolved value together. This is evidence, not an alias-graph projection.
const capturedVariableConsumers = new Map();
const capturedTokenLineage = {}, seenTokenLineage = new Map();
// dump v1.6: a variable whose COLLECTION has more than one mode ALSO carries
// `modes` — mode NAME → resolved value per mode (direct values and one-hop-
// resolved aliases; deeper alias chains resolve up to depth 5). This is the
// channel §3 theme-mode promotion resolves through: the default mode's value
// stays `value` (byte-compatible with v1.4 consumers), the other modes land
// as MODES on the captured-token layer. A mode whose value cannot resolve is
// a named degradation, never a silent absence.
const spellVariableValue = (resolvedType, value) => {
  if (resolvedType === 'COLOR' && value && typeof value === 'object') {
    const alpha = typeof value.a === 'number' ? value.a : 1;
    const suffix = alpha < 1 ? Math.round(alpha * 255).toString(16).padStart(2, '0') : '';
    return '#' + rgbToHex(value) + suffix;
  }
  return value;
};
const resolveModeValue = async (raw, modeId, depth) => {
  if (raw && typeof raw === 'object' && raw.type === 'VARIABLE_ALIAS') {
    if (depth >= 5) return undefined;
    const target = await figma.variables.getVariableByIdAsync(raw.id);
    if (!target) return undefined;
    // The aliased variable resolves through the SAME mode when its own
    // collection carries it, else its collection's default mode.
    const next = target.valuesByMode[modeId] !== undefined
      ? target.valuesByMode[modeId]
      : target.valuesByMode[Object.keys(target.valuesByMode)[0]];
    return resolveModeValue(next, modeId, depth + 1);
  }
  return raw;
};
// v1.44: alias evidence follows this consumer's selected mode at EVERY hop.
// Do not call varNameById here: an alias target is not another node binding,
// and must not populate the global token table as though it were bound.
const readConsumerVariable = async (variable, consumer) => {
  let lineage;try{lineage=typeof variable.getSharedPluginData==='function'?variable.getSharedPluginData('ds_contracts','tokenLineageV1'):'';}catch{lineage=null;}
  if(capturedTokenLineage[variable.id]===null||lineage===null||seenTokenLineage.has(variable.id)&&seenTokenLineage.get(variable.id)!==lineage)capturedTokenLineage[variable.id]=null;
  else if(lineage)capturedTokenLineage[variable.id]=lineage;
  seenTokenLineage.set(variable.id,lineage);
  const collection = await figma.variables.getVariableCollectionByIdAsync(variable.variableCollectionId);
  const modes = consumer.resolvedVariableModes;
  const modeId = modes && modes[variable.variableCollectionId];
  const mode = collection && collection.modes.find(m => m.modeId === modeId);
  const resolved = variable.resolveForConsumer(consumer);
  if (!mode || !resolved || !Object.prototype.hasOwnProperty.call(variable.valuesByMode, modeId))
    throw new Error('consuming mode or value unavailable');
  const value = resolved.value;
  const valid = resolved.resolvedType === 'FLOAT' ? typeof value === 'number' && Number.isFinite(value)
    : resolved.resolvedType === 'STRING' ? typeof value === 'string'
    : resolved.resolvedType === 'BOOLEAN' ? typeof value === 'boolean'
    : resolved.resolvedType === 'COLOR' && value && typeof value === 'object' &&
      ['r', 'g', 'b'].every(k => typeof value[k] === 'number' && Number.isFinite(value[k])) &&
      (value.a === undefined || typeof value.a === 'number' && Number.isFinite(value.a));
  if (!valid) throw new Error('resolved value is not finite native data');
  return { name: variable.name, collectionId: collection.id, modeId, modeName: mode.name,
    resolvedType: resolved.resolvedType, value, selectedValue: variable.valuesByMode[modeId] };
};
const sameConsumerValue = (a, b, type) => {
  const number = (x, y) => typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y) &&
    (x === y || x === Math.fround(y) || Math.fround(x) === y);
  if (type === 'FLOAT') return number(a, b);
  if (type === 'COLOR') return a && b && typeof a === 'object' && typeof b === 'object' &&
    ['r', 'g', 'b'].every(k => number(a[k], b[k])) && number(a.a === undefined ? 1 : a.a, b.a === undefined ? 1 : b.a);
  return a === b;
};
const readConsumerAliasChain = async (rootId, root, consumer) => {
  const seen = new Set([rootId]), chain = [];
  let current = root;
  while (current.selectedValue && typeof current.selectedValue === 'object' && current.selectedValue.type === 'VARIABLE_ALIAS') {
    const alias = current.selectedValue;
    if (typeof alias.id !== 'string' || !alias.id || Object.keys(alias).some(k => k !== 'type' && k !== 'id'))
      throw new Error('malformed alias edge');
    if (seen.has(alias.id)) throw new Error('alias cycle');
    if (chain.length >= 16) throw new Error('alias depth exceeds 16');
    seen.add(alias.id);
    const target = await figma.variables.getVariableByIdAsync(alias.id);
    if (!target || target.id !== alias.id || !target.name) throw new Error('alias target unavailable');
    const next = await readConsumerVariable(target, consumer);
    if (target.resolvedType !== current.resolvedType || next.resolvedType !== current.resolvedType ||
        !sameConsumerValue(current.value, next.value, current.resolvedType))
      throw new Error('alias resolution disagrees with selected target');
    chain.push({ id: alias.id, ...next });
    current = next;
  }
  if (!sameConsumerValue(current.value, current.selectedValue, current.resolvedType))
    throw new Error('terminal selected value disagrees with consumer resolution');
  return chain;
};
const varNameById = async (id, consumer) => {
  const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) return null;
  if (consumer && consumer.id) {
    let rows = capturedVariableConsumers.get(consumer.id);
    if (!rows) { rows = Object.create(null); capturedVariableConsumers.set(consumer.id, rows); }
    if (!Object.prototype.hasOwnProperty.call(rows, id)) {
      // A null cache entry prevents repeated API failures for one binding;
      // it is never emitted as a captured fact.
      rows[id] = null;
      try {
        const row = await readConsumerVariable(v, consumer);
        rows[id] = row;
        if (row.selectedValue && typeof row.selectedValue === 'object' && row.selectedValue.type === 'VARIABLE_ALIAS') {
          try { row.aliasChain = await readConsumerAliasChain(id, row, consumer); }
          catch (e) {
            degrade('variable-consumer-alias-unresolved', consumer.name || consumer.id,
              'variable "' + v.name + '" selected alias chain not captured (' + (e && e.message ? e.message : String(e)) + ')');
          }
        }
      } catch (e) {
        degrade('variable-consumer-unresolved', consumer.name || consumer.id,
          'variable "' + v.name + '" consuming mode/value not captured (' + (e && e.message ? e.message : String(e)) + ')');
      }
    }
  }
  if (consumer && !(v.name in capturedVariables)) {
    try {
      const r = v.resolveForConsumer(consumer);
      if (r) {
        capturedVariables[v.name] = { type: r.resolvedType, value: spellVariableValue(r.resolvedType, r.value) };
        try {
          const collection = await figma.variables.getVariableCollectionByIdAsync(v.variableCollectionId);
          if (collection && collection.modes.length > 1) {
            const modes = {};
            for (const m of collection.modes) {
              const resolved = await resolveModeValue(v.valuesByMode[m.modeId], m.modeId, 0);
              if (resolved === undefined) {
                degrade('variable-mode-unresolved', v.name, 'mode "' + m.name + '" did not resolve (alias chain too deep or target missing) — the mode value is not captured (dump v1.6)');
              } else {
                modes[m.name] = spellVariableValue(r.resolvedType, resolved);
              }
            }
            if (Object.keys(modes).length > 0) capturedVariables[v.name].modes = modes;
          }
        } catch (e) {
          degrade('variable-mode-unresolved', v.name, 'collection modes threw (' + (e && e.message ? e.message : String(e)) + ') — per-mode values not captured (dump v1.6)');
        }
      }
    } catch (e) {
      degrade('variable-value-unresolved', v.name, 'resolveForConsumer threw (' + (e && e.message ? e.message : String(e)) + ') — the name still binds; the value is not captured (dump v1.4)');
    }
  }
  return v.name;
};

// v1.45: a multi-collection template cannot be represented by one global
// value per mode. Preserve complete raw collection inventories and every edge,
// including unused modes, alongside native consuming vectors. This read-only
// channel is evidence; it neither normalizes a graph nor waives degradations.
const readTemplateVariableGraph = async (set) => {
  const fileKey = figma.fileKey;
  const copy = value => JSON.parse(JSON.stringify(value));
  const stable = value => JSON.stringify((function sort(v) {
    if (Array.isArray(v)) return v.map(sort);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])]));
  })(value));
  const guard = () => { if (!fileKey || figma.fileKey !== fileKey) throw Error('file changed during graph capture'); };
  const roots = set.type === 'COMPONENT_SET' ? [...set.children] : [set];
  const nativeNodes = [], seeds = new Set();
  const visit = (node, variantName, specPath) => {
    if (nativeNodes.length >= 4096 || specPath.length > 32) throw Error('template consumer limit');
    nativeNodes.push({ node, variantName, specPath });
    for (const id of Object.keys(capturedVariableConsumers.get(node.id) || {})) seeds.add(id);
    for (const [index, child] of (node.children || []).entries()) visit(child, variantName, specPath.concat(index));
  };
  for (const root of roots) visit(root, root.name, []);
  const consumers = () => nativeNodes.map(({ node, variantName, specPath }) => ({
    nodeId: node.id, variantName, specPath, explicitVariableModes: copy(node.explicitVariableModes),
    resolvedVariableModes: copy(node.resolvedVariableModes),
  }));
  const beforeConsumers = consumers(), collections = new Map(), variables = new Map(), pending = [...seeds];
  const readCollection = async id => {
    const c = await figma.variables.getVariableCollectionByIdAsync(id); guard();
    if (!c || c.id !== id || typeof c.key !== 'string' || !c.key || !Array.isArray(c.variableIds) ||
        new Set(c.variableIds).size !== c.variableIds.length || !Array.isArray(c.modes) || !c.modes.length ||
        new Set(c.modes.map(m => m.modeId)).size !== c.modes.length || !c.modes.some(m => m.modeId === c.defaultModeId))
      throw Error('collection inventory unavailable');
    return { id: c.id, key: c.key, name: c.name, remote: c.remote, defaultModeId: c.defaultModeId,
      modes: copy(c.modes), variableIds: [...c.variableIds].sort() };
  };
  const readVariable = async id => {
    const v = await figma.variables.getVariableByIdAsync(id); guard();
    if (!v || v.id !== id || typeof v.key !== 'string' || !v.key || !v.valuesByMode || !Array.isArray(v.scopes))
      throw Error('variable inventory unavailable');
    return { id: v.id, key: v.key, name: v.name, collectionId: v.variableCollectionId, resolvedType: v.resolvedType,
      remote: v.remote, scopes: [...v.scopes].sort(), valuesByMode: copy(v.valuesByMode) };
  };
  while (pending.length) {
    if (pending.length > 32768 || variables.size >= 16384 || collections.size > 64) throw Error('template graph inventory limit');
    const id = pending.shift();
    if (variables.has(id)) continue;
    const variable = await readVariable(id);
    if (!collections.has(variable.collectionId)) {
      const collection = await readCollection(variable.collectionId);
      collections.set(collection.id, collection); pending.push(...collection.variableIds);
    }
    const collection = collections.get(variable.collectionId);
    if (!collection.variableIds.includes(id) || stable(Object.keys(variable.valuesByMode).sort()) !== stable(collection.modes.map(m => m.modeId).sort()))
      throw Error('variable membership or mode inventory disagrees');
    variables.set(id, variable);
    for (const raw of Object.values(variable.valuesByMode)) if (raw && typeof raw === 'object' && raw.type === 'VARIABLE_ALIAS') {
      if (Object.keys(raw).sort().join('|') !== 'id|type' || typeof raw.id !== 'string' || !raw.id) throw Error('malformed raw alias');
      pending.push(raw.id);
    }
  }
  // Single-collection templates retain their historical dump representation.
  if (collections.size < 2) return undefined;
  for (const collection of collections.values()) {
    if (collection.variableIds.some(id => !variables.has(id) || variables.get(id).collectionId !== collection.id) ||
        stable(await readCollection(collection.id)) !== stable(collection)) throw Error('collection changed during graph capture');
  }
  for (const variable of variables.values()) if (stable(await readVariable(variable.id)) !== stable(variable))
    throw Error('variable changed during graph capture');
  guard();
  if (stable(beforeConsumers) !== stable(consumers())) throw Error('consumer modes changed during graph capture');
  return { version: 1, fileKey, collections: [...collections.values()].sort((a, b) => a.id.localeCompare(b.id)),
    variables: [...variables.values()].sort((a, b) => a.id.localeCompare(b.id)), consumers: beforeConsumers };
};

// First visible solid paint → { var } | { hex } | null, with the paint's
// effective opacity as `alpha` when < 1 (dump v1.1 — 5%-black fills are a
// real kit idiom; without alpha they mint opaque black).
const dumpPaint = async (paints, nodePath, field, consumer) => {
  if (!Array.isArray(paints)) return null; // figma.mixed
  const visibles = paints.filter((x) => x.visible !== false);
  const composed = field === 'stroke' ? SolidFillCapture.composeNormalSolidStrokePaints(paints) : undefined;
  if (composed) {
    if (nodePath) degrade('stroke-stack-resolved', nodePath, visibles.length + ' NORMAL solid stroke paints composed as a provisional literal; individual paint layers and their variable bindings are not recreated');
    return composed;
  }
  const p = visibles.find((x) => x.type === 'SOLID');
  if (!p) {
    if (visibles.length > 0 && nodePath) {
      degrade('paint-unsupported', nodePath, 'first visible ' + field + ' paint is ' + visibles[0].type + ', not SOLID — dump v1 carries solid paints only; paint omitted');
    }
    return null;
  }
  if (visibles.length > 1 && nodePath) {
    degrade('paint-stack-truncated', nodePath, visibles.length + ' visible ' + field + ' paints (' + visibles.map((x) => x.type).join(', ') + ') — dump v1 carries the first SOLID only');
  }
  const alpha = typeof p.opacity === 'number' ? p.opacity : 1;
  const withAlpha = (paint) => (alpha < 1 ? Object.assign(paint, { alpha }) : paint);
  const alias = p.boundVariables && p.boundVariables.color;
  if (alias) {
    const name = await varNameById(alias.id, consumer);
    if (name) return withAlpha({ var: name });
  }
  return withAlpha({ hex: rgbToHex(p.color) });
};

// Identity of the actual selected instance paint, never inferred from its main.
const instancePaintBinding = async (instance, owner, channel, hint) => {
  try {
  if (!hint.var) return undefined;
  const readPath = () => {
    const path = []; let current = owner;
    while (current && current.id !== instance.id && path.length < 60) {
      const parent = current.parent, index = parent && parent.children.findIndex(n => n.id === current.id);
      if (!parent || index < 0) return undefined;
      path.unshift({nodeId: current.id, index}); current = parent;
    }
    return current && current.id === instance.id ? path : undefined;
  };
  const facts = () => JSON.stringify({paints: owner[channel === 'fill' ? 'fills' : 'strokes'], path: readPath(), modes: owner.resolvedVariableModes});
  const before = facts(), {paints, path} = JSON.parse(before);
  const observed = SolidFillCapture.observeSolidFillComposition(paints, true);
  if (!path || !observed || !observed.variableId || !observed.paint || observed.paint.blendMode !== 'NORMAL') return undefined;
  const consumer = (capturedVariableConsumers.get(owner.id) || {})[observed.variableId];
  if (!consumer || consumer.resolvedType !== 'COLOR' || consumer.name !== hint.var) return undefined;
  const main = await instance.getMainComponentAsync(), variable = await figma.variables.getVariableByIdAsync(observed.variableId);
  if (!main || !variable) return undefined;
  const fresh = await readConsumerVariable(variable, owner);
  if (fresh.selectedValue && fresh.selectedValue.type === 'VARIABLE_ALIAS') fresh.aliasChain = await readConsumerAliasChain(variable.id, fresh, owner);
  if (JSON.stringify(fresh) !== JSON.stringify(consumer) || facts() !== before || (await instance.getMainComponentAsync()).id !== main.id || facts() !== before) return undefined;
  return {version: 1, instanceId: instance.id, componentId: main.id, ownerId: owner.id, path, channel,
    paintIndex: paints.findIndex(p => p.visible !== false), paints, variableId: observed.variableId, consumer: fresh};
  } catch { return undefined; }
};

// BEGIN SHARED SOLID FILL OBSERVATION
"use strict";var SolidFillCapture=(()=>{var f=Object.defineProperty;var p=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var m=Object.prototype.hasOwnProperty;var A=(t,r)=>{for(var d in r)f(t,d,{get:r[d],enumerable:!0})},g=(t,r,d,i)=>{if(r&&typeof r=="object"||typeof r=="function")for(let o of y(r))!m.call(t,o)&&o!==d&&f(t,o,{get:()=>r[o],enumerable:!(i=p(r,o))||i.enumerable});return t};var M=t=>g(f({},"__esModule",{value:!0}),t);var h={};A(h,{composeNormalSolidFillPaints:()=>L,composeNormalSolidStrokePaints:()=>c,observeSolidFillComposition:()=>S});function S(t,r=!1){if(!Array.isArray(t))return;let d=t.filter(e=>e&&e.visible!==!1);if(!d.length||!r&&!d.some(e=>e.blendMode!==void 0&&e.blendMode!=="NORMAL"))return;if(d.length!==1||d[0].type!=="SOLID")return{issue:"solid-fill-composition-source-paint-stack-unqualified"};let i=d[0],o=i.color,n=i.blendMode===void 0?"NORMAL":i.blendMode;if(n!=="MULTIPLY"&&n!=="NORMAL")return{issue:"solid-fill-composition-source-blend-unqualified"};let s=e=>typeof e=="number"&&Number.isFinite(e)&&e>=0&&e<=1&&Math.fround(e)===e,l=i.opacity===void 0?1:i.opacity;if(!o||![o.r,o.g,o.b,l].every(s)||o.a!==void 0&&o.a!==1)return{issue:"solid-fill-composition-source-values-unqualified"};let u=i.boundVariables?.color;return u!==void 0&&(!u||u.type!=="VARIABLE_ALIAS"||typeof u.id!="string"||!u.id)?{issue:"solid-fill-composition-source-variable-unqualified"}:{paint:{color:{r:o.r,g:o.g,b:o.b},opacity:l,blendMode:n},...u?{variableId:u.id}:{}}}function c(t){if(!Array.isArray(t))return;let r=t.filter(n=>n&&n.visible!==!1);if(r.length<2)return;let d=n=>typeof n=="number"&&Number.isFinite(n)&&n>=0&&n<=1,i=0,o=[0,0,0];for(let n of r){let s=n.color,l=n.opacity??1,u=s?.a??1;if(n.type!=="SOLID"||n.blendMode!==void 0&&n.blendMode!=="NORMAL"||!s||![s.r,s.g,s.b,l,u].every(d))return;let e=l*u;o=o.map((a,b)=>[s.r,s.g,s.b][b]*e+a*(1-e)),i=e+i*(1-e)}return{hex:o.map(n=>Math.round((i?n/i:0)*255).toString(16).padStart(2,"0")).join(""),...i<1?{alpha:i}:{}}}function L(t){if(!Array.isArray(t))return;let r=0,d=0,i=n=>n!==null&&typeof n=="object"&&!Array.isArray(n),o=n=>typeof n=="number"&&Number.isFinite(n)&&n>=0&&n<=1;for(let n of t){if(!i(n))return;if(n.visible===!1)continue;if(n.visible!==void 0&&n.visible!==!0)return;let s=n.color,l=n.opacity===void 0?1:n.opacity;if(n.type!=="SOLID"||n.blendMode!==void 0&&n.blendMode!=="NORMAL"||!i(s)||![s.r,s.g,s.b,l,s.a===void 0?1:s.a].every(o))return;let u=n.boundVariables;if(u!==void 0&&(!i(u)||Object.keys(u).some(a=>a!=="color")))return;let e=i(u)?u.color:void 0;if(e!==void 0){if(!i(e)||Object.keys(e).some(a=>a!=="type"&&a!=="id")||e.type!=="VARIABLE_ALIAS"||typeof e.id!="string"||!e.id.trim())return;d++}r++}if(!(r<2||d!==0&&d!==r))return c(t)}return M(h);})();
// END SHARED SOLID FILL OBSERVATION

const round4 = (v) => Math.round(v * 10000) / 10000;

// dump v1.16: GRADIENT_LINEAR projection. The Plugin API spells a gradient's
// placement as `gradientTransform` — an affine map from normalized object
// space to gradient space — while the dump (and the REST surface) speak the
// two HANDLE POINTS: the object-space points at ramp position 0 and 1, i.e.
// the transform's INVERSE applied to (0, 0.5) and (1, 0.5) (REST
// gradientHandlePositions[0]/[1]). Stops carry the resolved color (+ alpha
// when < 1) and the bound variable's NAME when a stop rides one — the same
// name-resolution rule every other paint channel uses. A degenerate
// (non-invertible) transform or a < 2-stop ramp is refused by name.
const dumpGradient = async (p, nodePath, consumer) => {
  const t = p.gradientTransform;
  if (!Array.isArray(t) || t.length !== 2) {
    degrade('paint-unsupported', nodePath, 'GRADIENT_LINEAR without a gradientTransform — gradient not captured (dump v1.16)');
    return null;
  }
  const a = t[0][0], b = t[0][1], c = t[0][2];
  const d = t[1][0], e = t[1][1], f = t[1][2];
  const det = a * e - b * d;
  if (!isFinite(det) || Math.abs(det) < 1e-9) {
    degrade('paint-unsupported', nodePath, 'GRADIENT_LINEAR gradientTransform is non-invertible — gradient not captured (dump v1.16)');
    return null;
  }
  const inv = (x, y) => ({
    x: round4((e * (x - c) - b * (y - f)) / det),
    y: round4((-d * (x - c) + a * (y - f)) / det),
  });
  const stops = [];
  for (const s of p.gradientStops || []) {
    const stop = { position: round4(s.position), hex: rgbToHex(s.color) };
    const sa = typeof s.color.a === 'number' ? s.color.a : 1;
    if (sa < 1) stop.alpha = round4(sa);
    const alias = s.boundVariables && s.boundVariables.color;
    if (alias && alias.id) {
      const name = await varNameById(alias.id, consumer);
      if (name) stop.var = name;
    }
    stops.push(stop);
  }
  if (stops.length < 2) {
    degrade('paint-unsupported', nodePath, 'GRADIENT_LINEAR with ' + stops.length + ' stop(s) — gradient not captured (dump v1.16)');
    return null;
  }
  const out = { start: inv(0, 0.5), end: inv(1, 0.5), stops };
  const op = typeof p.opacity === 'number' ? p.opacity : 1;
  if (op < 1) out.alpha = round4(op);
  return out;
};

// The FILL STACK dumper first composites qualified NORMAL solid stacks as
// provisional literals. Other stacks retain the first visible SOLID (dumpPaint's
// selection rule, spelling parity via dumpPaint itself) PLUS the first
// visible GRADIENT_LINEAR drawn ABOVE it (Figma paints draw bottom-to-top,
// so solid-below-gradient is exactly CSS background-color under
// background-image). A gradient hidden UNDER a solid keeps the truncation
// receipt; RADIAL/ANGULAR/DIAMOND (and IMAGE — its own channel) keep
// paint-unsupported. Receipts fire only for what is NOT carried.
const dumpFillStack = async (node, nodePath) => {
  const paints = node.fills;
  if (!Array.isArray(paints)) return { fill: null, gradient: null }; // figma.mixed
  const visibles = paints.filter((x) => x.visible !== false);
  const composed=SolidFillCapture.composeNormalSolidFillPaints(paints);
  if(composed){
    // Preserve consumer/variable observations independently of the literal.
    for(const paint of visibles){
      const alias=paint.boundVariables && paint.boundVariables.color;
      if(alias)await varNameById(alias.id,node);
    }
    if(nodePath)degrade('fill-stack-resolved',nodePath,visibles.length + ' NORMAL solid fill paints composed as a provisional literal; individual paint layers and their variable bindings are not recreated; source stack qualification remains unchanged');
    return {fill:composed,gradient:null};
  }
  const solid = visibles.find((x) => x.type === 'SOLID');
  const grad = visibles.find((x) => x.type === 'GRADIENT_LINEAR');
  const gradCarriable = grad && (!solid || visibles.indexOf(grad) > visibles.indexOf(solid));
  const gradient = gradCarriable ? await dumpGradient(grad, nodePath, node) : null;
  if (!solid && !gradient && visibles.length > 0 && nodePath) {
    degrade('paint-unsupported', nodePath, 'first visible fill paint is ' + visibles[0].type + ', not SOLID — dump v1.16 carries SOLID and GRADIENT_LINEAR fills only; paint omitted');
  }
  const carried = (solid ? 1 : 0) + (gradient ? 1 : 0);
  if (carried > 0 && visibles.length > carried && nodePath) {
    degrade('paint-stack-truncated', nodePath, visibles.length + ' visible fill paints (' + visibles.map((x) => x.type).join(', ') + ') — dump v1.16 carries the first SOLID plus a GRADIENT_LINEAR above it only');
  }
  const fill = solid ? await dumpPaint([solid], nodePath, 'fill', node) : null;
  return { fill, gradient };
};

// Preserve nested property selections as occurrence evidence, not a promoted API.
async function dumpNestedInstanceProperties(root, node) {
  if (root.type !== 'INSTANCE' || node.type !== 'INSTANCE' || root === node) return undefined;
  const path = [];
  for (let current = node; current !== root; current = current.parent) {
    if (!current || !current.parent || !Array.isArray(current.parent.children) || path.length >= 8) return undefined;
    const index = current.parent.children.indexOf(current);
    if (index < 0) return undefined;
    path.unshift(index);
  }
  const owner = await root.getMainComponentAsync(), main = await node.getMainComponentAsync();
  if (!root.id || !node.id || !owner || !owner.id || !owner.key || !main || !main.id || !main.key) return undefined;
  const properties = {};
  for (const [name, definition] of Object.entries(node.componentProperties || {})) {
    const type = definition.type, value = definition.value;
    if (!['VARIANT','TEXT','BOOLEAN','INSTANCE_SWAP'].includes(type) ||
        (type === 'BOOLEAN' ? typeof value !== 'boolean' : typeof value !== 'string')) return undefined;
    const property = {type, value};
    if (type === 'INSTANCE_SWAP') {
      const selected = await figma.getNodeByIdAsync(value);
      if (!selected || selected.type !== 'COMPONENT' || !selected.id || !selected.key) return undefined;
      property.selected = {nodeId:selected.id,componentKey:selected.key};
    }
    properties[name] = property;
  }
  const layout=(()=>{
    const parent=node.parent,local={x:node.width,y:node.height},parentSize=parent&&{x:parent.width,y:parent.height},matrix=node.relativeTransform;
    if(typeof parent?.id!=='string'||!parent.id||typeof node.id!=='string'||!node.id||parent.id===node.id||!['HORIZONTAL','VERTICAL'].includes(parent.layoutMode??'')||
      ![local.x,local.y,parentSize?.x,parentSize?.y].every(value=>typeof value==='number'&&Number.isFinite(value)&&value>0)||
      !Array.isArray(matrix)||matrix.length!==2||Array.from({length:2},(_,i)=>Object.hasOwn(matrix,i)&&Array.isArray(matrix[i])&&matrix[i].length===3&&Array.from({length:3},(_,j)=>Object.hasOwn(matrix[i],j)&&typeof matrix[i][j]==='number'&&Number.isFinite(matrix[i][j])).every(Boolean)).some(ok=>!ok)||
      !['FIXED','HUG','FILL'].includes(node.layoutSizingHorizontal??'')||!['FIXED','HUG','FILL'].includes(node.layoutSizingVertical??'')||
      ![undefined,'AUTO','ABSOLUTE'].includes(node.layoutPositioning)||
      node.boundVariables!==undefined&&(!node.boundVariables||typeof node.boundVariables!=='object'||Array.isArray(node.boundVariables)))return;
    const limits=[node.minWidth,node.minHeight,node.maxWidth,node.maxHeight];
    if(limits.some(value=>value!=null&&(typeof value!=='number'||!Number.isFinite(value)||value<0)))return;
    const sizing={horizontal:node.layoutSizingHorizontal,vertical:node.layoutSizingVertical};
    if(sizing.horizontal==='FIXED')sizing.width=local.x;
    if(sizing.vertical==='FIXED')sizing.height=local.y;
    const sizeBound=!!node.boundVariables&&['size','width','height','minWidth','minHeight','maxWidth','maxHeight'].some(key=>Object.hasOwn(node.boundVariables,key))||
      (node.minWidth??0)>0||(node.minHeight??0)>0||node.maxWidth!=null||node.maxHeight!=null||node.targetAspectRatio!=null;
    return {kind:'nested-instance-layout-v1',nodeId:node.id,componentId:main.id,parentId:parent.id,
      localSize:{width:local.x,height:local.y},parentSize:{width:parentSize.x,height:parentSize.y},relativeTransform:matrix.map(row=>[...row]),sizing,
      inFlow:node.layoutPositioning!=='ABSOLUTE',sizeBound};
  })();
  return {ownerId:root.id,ownerComponentId:owner.id,ownerComponentKey:owner.key,
    nodeId:node.id,componentId:main.id,componentKey:main.key,
    ...(main.parent && main.parent.type === 'COMPONENT_SET' ? {componentSetKey:main.parent.key} : {}),
    path,properties,...(layout?{layout}:{})};
}

async function dumpSwapInstances(root, property) {
  if (!('children' in root)) return undefined;
  const found = [];
  const size = n => typeof n.width === 'number' && typeof n.height === 'number' && Number.isFinite(n.width) && Number.isFinite(n.height)
    ? { width: n.width, height: n.height } : undefined;
  const visit = async (parent, path) => {
    for (const [index, node] of (('children' in parent ? parent.children : []) || []).entries()) {
      const next = [...path, index];
      if (node.type === 'INSTANCE' && node.componentPropertyReferences && node.componentPropertyReferences.mainComponent === property) {
        const row = { nodeId: node.id, path: next };
        try {
          const main = await node.getMainComponentAsync();
          if (main) row.componentId = main.id;
        } catch (_) { /* Unreadable identity stays absent, not inferred. */ }
        const localSize = size(node), parentSize = size(parent), matrix = node.relativeTransform;
        if (localSize) row.size = localSize;
        if (parentSize) row.parentSize = parentSize;
        if (Array.isArray(matrix) && matrix.length === 2 && matrix.every(r => Array.isArray(r) && r.length === 3 && r.every(Number.isFinite)))
          row.relativeTransform = matrix.map(r => [...r]);
        if ('constraints' in node && node.constraints) {
          const c = node.constraints;
          row.constraints = {
            horizontal: c.horizontal === 'MIN' ? 'LEFT' : c.horizontal === 'MAX' ? 'RIGHT' : c.horizontal,
            vertical: c.vertical === 'MIN' ? 'TOP' : c.vertical === 'MAX' ? 'BOTTOM' : c.vertical,
          };
        }
        found.push(row);
      }
      await visit(node, next);
    }
  };
  await visit(root, []);
  return found;
}

async function dumpSolidFillTarget(root, target, plane) {
  if (plane === 'text-characters') {
    if (!target || target.type !== 'TEXT' || typeof target.characters !== 'string') return undefined;
  } else if (plane === 'visibility') {
    if (!target || typeof target.visible !== 'boolean') return undefined;
  } else {
    const observed = target && (plane === 'stroke' ? target.strokes : target.fills);
    if (!target || (plane === 'shape-fill' ? !['FRAME','RECTANGLE','ELLIPSE'].includes(target.type) : target.type !== (plane === 'text-fill' ? 'TEXT' : 'VECTOR')) || !Array.isArray(observed)) return undefined;
    const paints = observed.filter(function (p) { return p.visible !== false; });
    if (!((plane === 'shape-fill' || plane === undefined) && observed.length === 0) &&
        (paints.length !== 1 || paints[0].type !== 'SOLID' || (paints[0].blendMode && paints[0].blendMode !== 'NORMAL'))) return undefined;
  }
  const childPath = [], instancePath = [];
  let node = target, owner, depth = 0;
  while (node && node.id !== root.id) {
    if (++depth > 32 || !node.parent || !Array.isArray(node.parent.children)) return undefined;
    const parent = node.parent, index = parent.children.indexOf(node);
    if (index < 0) return undefined;
    if (!owner) childPath.unshift(index); else instancePath.unshift(index);
    if (!owner && parent.type === 'INSTANCE') owner = parent;
    node = parent;
  }
  if (!node || !owner) return undefined;
  const main = await owner.getMainComponentAsync();
  return main ? {nodeId:target.id,instanceId:owner.id,componentId:main.id,instancePath:instancePath,childPath:childPath} : undefined;
}

// Raw geometry evidence, not permission to ignore a stroke. Figma exposes
// centered outlines even for INSIDE/OUTSIDE: alignment and fill mask must travel.
function dumpHostVectorStrokeGeometry(node, target) {
  if (!target || node.type !== 'VECTOR') return undefined;
  const paths = function(value) {
    if (!Array.isArray(value) || !value.length || value.length > 64) throw Error('path-count');
    const result = value.map(function(p) { return {data:p.data,windingRule:p.windingRule}; });
    if (result.some(function(p) { return typeof p.data !== 'string' || p.data.length > 100000; }) || filledPathsIssue(result)) throw Error('path-grammar');
    return result;
  };
  const transform = node.relativeTransform;
  if (!Array.isArray(transform) || transform.length !== 2 || transform.some(function(row) {return !Array.isArray(row) || row.length !== 3 || row.some(function(v) {return !Number.isFinite(v);});}) ||
      !Number.isFinite(node.width) || node.width <= 0 || !Number.isFinite(node.height) || node.height <= 0 ||
      !Number.isFinite(node.strokeWeight) || node.strokeWeight <= 0 || !['INSIDE','CENTER','OUTSIDE'].includes(node.strokeAlign) ||
      !Number.isFinite(node.strokeMiterLimit) || node.strokeMiterLimit < 1 || node.strokeMiterLimit > 1000 ||
      !['MITER','ROUND','BEVEL'].includes(node.strokeJoin) || !['NONE','ROUND','SQUARE'].includes(node.strokeCap) ||
      !Number.isFinite(node.opacity) || node.opacity < 0 || node.opacity > 1 || !Array.isArray(node.dashPattern) || node.dashPattern.some(function(v) {return !Number.isFinite(v) || v < 0;})) throw Error('geometry-facts');
  return {target:target,width:node.width,height:node.height,relativeTransform:transform.map(function(row){return row.slice();}),
    fillGeometry:paths(node.fillGeometry),centeredStrokeGeometry:paths(node.strokeGeometry),strokeAlign:node.strokeAlign,
    strokeWeight:node.strokeWeight,strokeJoin:node.strokeJoin,strokeCap:node.strokeCap,strokeMiterLimit:node.strokeMiterLimit,dashPattern:node.dashPattern.slice(),
    opacity:node.opacity,blendMode:node.blendMode,effects:JSON.parse(JSON.stringify(node.effects))};
}

// Complete, ordered direct-child census, including unchanged usage paint.
// A sparse overrides list cannot prove the other children are absent.
async function captureDirectStrokeGroup(node, main) {
  const empty = rows => Array.isArray(rows) && rows.every(p => p.visible === false);
  if (!main || main.type !== 'COMPONENT' || !main.key || node.children.length < 2 || node.children.length > 64 ||
      main.children.length !== node.children.length || node.clipsContent !== main.clipsContent || [main,node].some(n => n.layoutMode !== 'NONE' ||
      n.opacity !== 1 || n.isMask || !empty(n.fills) || !empty(n.strokes) || !empty(n.effects) || n.cornerRadius !== 0 ||
      [n.paddingTop,n.paddingRight,n.paddingBottom,n.paddingLeft].some(v => v !== 0))) return;
  const children = [];
  for (let i=0;i<node.children.length;i++) {
    const child=node.children[i], source=main.children[i], shape=dumpStrokedPath(child,node,true);
    if (child.type !== 'VECTOR' || source.type !== 'VECTOR' || child.visible !== true || source.visible !== true ||
        child.opacity !== 1 || source.opacity !== 1 || !child.boundVariables || !shape || !dumpStrokedPath(source,main)) return;
    const target=await dumpSolidFillTarget(node,child,'stroke'), stroke=await dumpPaint(child.strokes,null,'stroke',child);
    const weight=child.boundVariables.strokeWeight, name=weight?.type==='VARIABLE_ALIAS'?await varNameById(weight.id,child):undefined;
    if(weight&&!name)return;
    const normal=SolidFillCapture.observeSolidFillComposition(child.strokes,true), rows=capturedVariableConsumers.get(child.id);
    if (!target || !stroke || !normal) return;
    children.push({target,shape,stroke,strokeWeight:child.strokeWeight,...(weight?{sourceStrokeWeightBinding:weight.id,bound:{strokeWeight:name}}:{weightUnbound:true}),sourceNormalStrokeComposition:normal,
      ...(rows?{variableConsumers:Object.fromEntries(Object.entries(rows).filter(([,v])=>v!==null))}:{})});
  }
  return {nodeId:node.id,mainId:main.id,children};
}

// Native usage drawings: identity and ancestor visibility remain observations, not authored APIs.
/** Capture one actual usage, never an inferred main-component API.
 * Caller controls and restores skipInvisibleInstanceChildren for a whole
 * snapshot; this helper does not change file or reader state. */
async function captureNativeInstanceVectorInput(root) {
  if (!root || root.type !== 'INSTANCE') return {status:'not-instance'};
  if (figma.skipInvisibleInstanceChildren !== false)
    return {status:'refused',reason:'native-instance-children-elided'};
  const components = new Map(), ancestry = [];
  for (let parent=root.parent, depth=0;parent && parent.type !== 'PAGE' && parent.type !== 'DOCUMENT';parent=parent.parent) {
    if (++depth>64) return {status:'refused',reason:'native-instance-ancestry-cap'};
    ancestry.push({nodeId:parent.id,type:parent.type,visible:parent.visible});
  }
  async function read(node,depth) {
    if (depth>8 || !['INSTANCE','FRAME','GROUP','VECTOR'].includes(node.type))
      throw Error('native-instance-wrapper-unsupported');
    const out={id:node.id,name:node.name,type:node.type,size:{x:node.width,y:node.height},
      relativeTransform:node.relativeTransform,visible:node.visible,isMask:node.isMask,
      opacity:node.opacity,blendMode:node.blendMode,
      fills:JSON.parse(JSON.stringify('fills' in node ? node.fills : [])),strokes:JSON.parse(JSON.stringify('strokes' in node ? node.strokes : [])),
      effects:JSON.parse(JSON.stringify(node.effects))};
    if ('clipsContent' in node) out.clipsContent=node.clipsContent;
    if ('cornerRadius' in node) {
      if(typeof node.cornerRadius!=='number')throw Error('native-instance-mixed-corner-radius');
      out.cornerRadius=node.cornerRadius;
    }
    if(node.type==='INSTANCE') {
      const main=await node.getMainComponentAsync();
      if(!main||!main.key)throw Error('native-instance-main-identity-unavailable');
      out.componentId=main.id;components.set(main.id,{key:main.key});
      out.componentProperties=JSON.parse(JSON.stringify(node.componentProperties));
    }
    if(node.type==='VECTOR') out.fillGeometry=node.vectorPaths.map(p=>({path:p.data,windingRule:p.windingRule}));
    else {
      if(node.children.length!==1)throw Error('native-instance-single-child-required');
      out.children=[await read(node.children[0],depth+1)];
    }
    return out;
  }
  try{return {status:'captured',root:await read(root,0),components:[...components],ancestry,
    effectiveVisible:root.visible!==false&&ancestry.every(p=>p.visible!==false)};}
  catch(error){return {status:'refused',reason:String(error.message||error),nodeId:root.id,ancestry};}
}

function neutralVectorWrapperPaint(paint) {
  const opacity = paint.opacity ?? 1;
  const alpha = paint.color?.a ?? 1;
  return paint.type === "SOLID" && paint.blendMode === "MULTIPLY" && paint.color?.r === 1 && paint.color.g === 1 && paint.color.b === 1 && Number.isFinite(opacity) && opacity >= 0 && opacity <= 1 && Number.isFinite(alpha) && alpha >= 0 && alpha <= 1 && (opacity === 0 || alpha === 0);
}
function observeInstanceVector(root, components, refuse = () => undefined) {
  if (root.type !== "INSTANCE" || !root.size || root.size.x <= 0 || root.size.y <= 0) return;
  const source = [];
  const wrappers = [];
  let node = root, x = 0, y = 0, depth = 0;
  const visible = (rows) => (rows ?? []).filter((p) => p.visible !== false);
  while (node.type !== "VECTOR") {
    if (++depth > 8 || !["INSTANCE", "FRAME", "GROUP"].includes(node.type) || node !== root && node.visible === false || node.isMask || node.opacity !== void 0 && node.opacity !== 1 || !["NORMAL", "PASS_THROUGH", void 0].includes(node.blendMode) || visible(node.strokes).length || visible(node.effects).length || (node.cornerRadius ?? 0) !== 0 || node.rectangleCornerRadii?.some((v) => v !== 0) || !node.size || !Number.isFinite(node.size.x) || !Number.isFinite(node.size.y) || node.size.x <= 0 || node.size.y <= 0 || node.children?.length !== 1 || Object.values(node.componentProperties ?? {}).some((p) => !["VARIANT", "INSTANCE_SWAP"].includes(p.type))) return;
    if (visible(node.fills).some((paint) => !neutralVectorWrapperPaint(paint)))
      return refuse("native-instance-wrapper-paint-unqualified");
    if (node.type === "INSTANCE") {
      const key = node.componentId ? components.get(node.componentId)?.key : void 0;
      if (!node.componentId || !key || !node.id) return;
      source.push({ nodeId: node.id, componentId: node.componentId, key });
    }
    wrappers.push({ x, y, width: node.size.x, height: node.size.y });
    node = node.children[0];
    const t = node.relativeTransform;
    if (t?.length !== 2 || t.some((r) => r.length !== 3 || r.some((v) => !Number.isFinite(v))) || t[0][0] !== 1 || t[0][1] !== 0 || t[1][0] !== 0 || t[1][1] !== 1) return;
    x += t[0][2];
    y += t[1][2];
  }
  const paths = node.fillGeometry;
  const fills = visible(node.fills);
  if (node.visible === false || node.isMask || node.opacity !== void 0 && node.opacity !== 1 || !["NORMAL", "PASS_THROUGH", void 0].includes(node.blendMode) || !node.size || !Number.isFinite(node.size.x) || !Number.isFinite(node.size.y) || node.size.x <= 0 || node.size.y <= 0 || node.children?.length || visible(node.strokes).length || visible(node.effects).length || fills.length !== 1 || fills[0].type !== "SOLID" || !paths?.length || paths.length > 32) return;
  const pathIssue = filledPathsIssue(paths.map(p => ({data:p.path,windingRule:p.windingRule})));
  if (pathIssue) return refuse("native-instance-" + pathIssue);
  const coordinates = paths.flatMap((p) => p.path.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g).map(Number));
  if (coordinates.some((n, i) => !Number.isFinite(n) || wrappers.some((w) => {
    const value = n + (i % 2 === 0 ? x : y), start = i % 2 === 0 ? w.x : w.y, extent = i % 2 === 0 ? w.width : w.height;
    return value < start || value > start + extent;
  }))) return;
  if (wrappers.some((w) => x < w.x || y < w.y || x + node.size.x > w.x + w.width || y + node.size.y > w.y + w.height)) return;
  return { source, vector: node, shape: {
    kind: "path",
    width: node.size.x,
    height: node.size.y,
    x,
    y,
    right: root.size.x - x - node.size.x,
    bottom: root.size.y - y - node.size.y,
    paths: paths.map((p) => ({ data: p.path, windingRule: p.windingRule })),
    parentViewport: { width: root.size.x, height: root.size.y }
  } };
}

// --- NATIVE GROUP AND IMAGE FACTS (start) ----------------------------------
// GROUP/BOOLEAN_OPERATION relativeTransform is relative to the containing
// frame, not the direct parent. Preserve both identities and original affine
// bases; a later projection must qualify them before choosing a CSS owner.
// Rotated auto-layout allocations are not axis-aligned fixed-size boxes.
// Preserve local inputs and their parent coordinate basis for later lowering.
function dumpNativeFlowGeometry(node) {
  const parent=node.parent, matrix=node.relativeTransform;
  if(node.type!=='FRAME'||!['HORIZONTAL','VERTICAL'].includes(node.layoutMode)||
    !parent||!['HORIZONTAL','VERTICAL'].includes(parent.layoutMode)||node.layoutPositioning==='ABSOLUTE')return;
  if(!Array.isArray(matrix)||matrix.length!==2||matrix.some(r=>!Array.isArray(r)||r.length!==3||r.some(v=>!Number.isFinite(v))))return;
  if(matrix[0][0]===1&&matrix[0][1]===0&&matrix[1][0]===0&&matrix[1][1]===1)return;
  if(!node.id||!parent.id||![node.width,node.height,parent.width,parent.height].every(v=>Number.isFinite(v)&&v>=0)||
    !['FIXED','HUG','FILL'].includes(node.layoutSizingHorizontal)||!['FIXED','HUG','FILL'].includes(node.layoutSizingVertical)||
    !['FIXED','AUTO'].includes(node.primaryAxisSizingMode)||!['FIXED','AUTO'].includes(node.counterAxisSizingMode)||
    !Number.isFinite(node.layoutGrow)||!['INHERIT','STRETCH'].includes(node.layoutAlign))return;
  return {nodeId:node.id,parentId:parent.id,localSize:{width:node.width,height:node.height},
    parentSize:{width:parent.width,height:parent.height},relativeTransform:matrix.map(r=>r.slice()),
    sizing:{horizontal:node.layoutSizingHorizontal,vertical:node.layoutSizingVertical},
    primarySizing:node.primaryAxisSizingMode,counterSizing:node.counterAxisSizingMode,
    layoutGrow:node.layoutGrow,layoutAlign:node.layoutAlign};
}

function dumpNativeContainerPlane(node) {
  if (node.type !== 'GROUP' && node.parent?.type !== 'GROUP') return;
  let container = node.parent, depth = 0;
  while (container && ['GROUP', 'BOOLEAN_OPERATION'].includes(container.type)) {
    if (++depth > 32) return { nodeId: node.id, issue: 'native-container-depth-unqualified' };
    container = container.parent;
  }
  if (!container || !['FRAME', 'COMPONENT', 'INSTANCE'].includes(container.type))
    return { nodeId: node.id, issue: 'native-container-missing' };
  const matrix = value => Array.isArray(value) ? value.map(row => Array.isArray(row) ? row.slice() : row) : value;
  return { nodeId: node.id, parentId: node.parent?.id, containerId: container.id,
    containerType: container.type, size: { width: node.width, height: node.height },
    containerSize: { width: container.width, height: container.height },
    relativeTransform: matrix(node.relativeTransform), absoluteTransform: matrix(node.absoluteTransform),
    containerAbsoluteTransform: matrix(container.absoluteTransform),
    ...(node.constraints !== undefined ? { constraints: { ...node.constraints } } : {}) };
}
// BEGIN SHARED FILL STACK OBSERVATION
function cloneFillStackValue(value) {
  if (Array.isArray(value)) return Array.from(value, cloneFillStackValue);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, cloneFillStackValue(child)]));
  return value;
}
function observeFillStack(input, transport = 'native') {
  if (!Array.isArray(input)) return undefined;
  const paints = Array.from(input, (raw, index) => {
    let paint = cloneFillStackValue(raw);
    if (transport === 'rest' && paint && typeof paint === 'object' && !Array.isArray(paint) &&
        Object.hasOwn(paint, 'imageRef') && !Object.hasOwn(paint, 'imageHash')) {
      paint = Object.fromEntries(Object.entries(paint).map(([key, value]) => [key === 'imageRef' ? 'imageHash' : key, value]));
    }
    return { index, paint };
  });
  return { version: 1, order: 'bottom-to-top', complete: true, paints };
}
function fillStackVariableIds(stack) {
  const ids = new Set();
  const bindings = (value) => {
    if (!value || typeof value !== 'object') return;
    if (!Array.isArray(value)) {
      const alias = value;
      if (alias.type === 'VARIABLE_ALIAS' && typeof alias.id === 'string' && alias.id) ids.add(alias.id);
    }
    for (const child of Object.values(value)) bindings(child);
  };
  const visit = (value) => {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key === 'boundVariables') bindings(child);
      else visit(child);
    }
  };
  for (const { paint } of stack.paints) visit(paint);
  return [...ids];
}
// END SHARED FILL STACK OBSERVATION

// Capture every visible IMAGE paint at its original stack index. CROP/FIT/TILE
// facts are not FILL/cover; no image bytes or CSS equivalence are implied.
function dumpNativeImagePaints(node) {
  if (!Array.isArray(node.fills)) return;
  const paints = [];
  node.fills.forEach((paint, index) => {
    if (paint.type !== 'IMAGE' || paint.visible === false) return;
    const out = { index };
    for (const field of ['imageHash', 'scaleMode', 'imageTransform', 'rotation', 'scalingFactor', 'opacity', 'blendMode', 'filters']) {
      if (paint[field] !== undefined) out[field] = JSON.parse(JSON.stringify(paint[field]));
    }
    paints.push(out);
  });
  return paints.length ? paints : undefined;
}
// Original bytes, deduplicated by native hash. No rendered-node screenshot,
// crop rewrite, image decoding, or image-dimension lookup is involved.
const nativeImageAssets = Object.create(null);
const nativeImageAssetPromises = new Map();
let nativeImageAssetBytes = 0;
async function captureNativeImageAsset(hash) {
  if (typeof hash !== 'string' || !hash) return;
  if (nativeImageAssetPromises.has(hash)) return nativeImageAssetPromises.get(hash);
  const pending = (async () => {
    try {
      const image = figma.getImageByHash(hash);
      if (!image) throw Error('native-image-unavailable');
      const bytes = await image.getBytesAsync();
      if (!bytes.length || bytes.length > 8 * 1024 * 1024 || nativeImageAssetBytes + bytes.length > 32 * 1024 * 1024)
        throw Error('native-image-byte-budget-unqualified');
      const starts = values => values.every((v, i) => bytes[i] === v);
      const mimeType = starts([137,80,78,71,13,10,26,10]) ? 'image/png'
        : starts([255,216,255]) ? 'image/jpeg'
        : starts([71,73,70,56]) ? 'image/gif'
        : starts([82,73,70,70]) && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80 ? 'image/webp' : undefined;
      if (!mimeType) throw Error('native-image-format-unqualified');
      nativeImageAssetBytes += bytes.length;
      nativeImageAssets[hash] = {imageHash: hash, mimeType, byteLength: bytes.length, base64: figma.base64Encode(bytes)};
    } catch (error) {
      nativeImageAssets[hash] = {imageHash: hash, refused: String(error && error.message || error)};
    }
  })();
  nativeImageAssetPromises.set(hash, pending);
  return pending;
}
// A complete source stack is evidence only. Preserve hidden layers and ask the
// same variable/image readers used by visible paints for each observed identity.
async function captureSourceFillStack(node) {
  const stack = observeFillStack('fills' in node ? node.fills : undefined);
  if (!stack) return;
  for (const id of fillStackVariableIds(stack)) await varNameById(id, node);
  for (const {paint} of stack.paints) {
    if (paint && typeof paint === 'object' && paint.type === 'IMAGE')
      await captureNativeImageAsset(paint.imageHash);
  }
  return stack;
}
// --- NATIVE GROUP AND IMAGE FACTS (end) ------------------------------------

function observeRectStrokePattern(node, pattern) {
  if (!['FRAME','COMPONENT'].includes(node.type) || !['HORIZONTAL','VERTICAL'].includes(node.layoutMode) ||
      node.strokeAlign !== 'INSIDE' || node.strokesIncludedInLayout === true || node.visible === false ||
      (node.opacity !== undefined && node.opacity !== 1) || (node.cornerSmoothing ?? 0) !== 0 ||
      (node.rotation ?? 0) !== 0 || ![undefined,'NONE'].includes(node.strokeCap) || ![undefined,'MITER'].includes(node.strokeJoin) ||
      !Number.isFinite(node.strokeWeight) || node.strokeWeight <= 0 ||
      (node.complexStrokeProperties?.strokeType !== undefined && node.complexStrokeProperties.strokeType !== 'BASIC')) return;
  const radius=node.cornerRadius ?? 0;
  if (!Number.isFinite(radius) || radius < 0 ||
      node.rectangleCornerRadii?.some((v)=>v!==radius) ||
      node.individualStrokeWeights && Object.values(node.individualStrokeWeights).some(v=>v!==node.strokeWeight)) return;
  if (!Array.isArray(pattern) || ![0,2].includes(pattern.length) ||
      !Array.from({length:pattern.length},(_,i)=>Object.hasOwn(pattern,i)).every(Boolean) ||
      pattern.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<=0||v>1e6)) return;
  const paints=Array.isArray(node.strokes)?node.strokes.filter((p)=>p.visible!==false):[];
  // Solid multi-paint geometry is admitted by the same existing compositor;
  // nonempty multi-paint dash patterns remain unsupported.
  const admitted=paints.length===1
    ? paints[0].type==='SOLID' && (paints[0].blendMode ?? 'NORMAL')==='NORMAL'
    : pattern.length===0 && SolidFillCapture.composeNormalSolidStrokePaints(paints)!==undefined;
  if (!admitted || typeof node.id!=='string' || !node.id) return;
  return {nodeId:node.id,weight:node.strokeWeight,radius,dashes:pattern.slice()};
}

async function dumpNode(node, nodePath, parent, captureChildren = true) {
  const out = { name: node.name, type: node.type, nodeId: node.id };
  const localGeometry=observeLocalGeometry(node.id,parent && parent.id,node.relativeTransform,node.width,node.height,parent && parent.width,parent && parent.height);
  if(localGeometry)out.localGeometry=localGeometry;
  const reflectedHugGeometry=observeReflectedHugGeometry(node,parent);
  if(reflectedHugGeometry)out.reflectedHugGeometry=reflectedHugGeometry;
  if (node.type === 'COMPONENT' && typeof node.key === 'string' && node.key) out.componentKey = node.key;
  const nativeFlowGeometry = dumpNativeFlowGeometry(node);
  if (nativeFlowGeometry) out.nativeFlowGeometry = nativeFlowGeometry;
  const nativeContainerPlane = dumpNativeContainerPlane(node);
  if (nativeContainerPlane) out.nativeContainerPlane = nativeContainerPlane;
  const imagePaints = dumpNativeImagePaints(node);
  if (imagePaints) {
    out.imagePaints = imagePaints;
    for (const paint of imagePaints) await captureNativeImageAsset(paint.imageHash);
  }
  const sourceStrokeStack = observeFillStack('strokes' in node ? node.strokes : undefined);
  if (sourceStrokeStack) out.sourceStrokeStack = sourceStrokeStack;
  if (Array.isArray(node.dashPattern)) out.sourceStrokePattern = {version:1,complete:true,dashes:Array.from(node.dashPattern)};
  const sourceFillStack = await captureSourceFillStack(node);
  if (sourceFillStack) out.sourceFillStack = sourceFillStack;
  if (node.isMask === true) out.mask = typeof node.maskType === 'string'
    ? { type: node.maskType, ...(dumpInsideMaskStroke(node) ? {stroke:dumpInsideMaskStroke(node)} : {}) } : {};
  const selectionIdentity = node.getSharedPluginData('ds_contracts', 'selectionIdentity');
  if (selectionIdentity) { try { out.selectionIdentity = JSON.parse(selectionIdentity); } catch (_) { out.selectionIdentity = selectionIdentity; } }

  // dump v1.14: the structured realized tuple for a direct component-set row.
  // Names are presentation and may contain punctuation; exact recovery uses
  // these verbatim property keys/values instead of splitting node.name.
  if (node.type === 'COMPONENT' && parent && parent.type === 'COMPONENT_SET') {
    try {
      const tuple = node.variantProperties || null;
      if (tuple && Object.keys(tuple).length > 0) {
        out.variantProperties = Object.fromEntries(
          Object.keys(tuple).sort().map((key) => [key, String(tuple[key])]),
        );
      }
    } catch (e) {
      // Absence means structured metadata was not captured. The exact
      // projection gate reports legacy-unverified rather than guessing.
    }
  }

  // dump v1.5: variant-ROOT observed bounding box — the drawn dimension of a
  // FIXED root axis is otherwise unrecoverable (CBDS Dialog field case).
  if (node.type === 'COMPONENT' && typeof node.width === 'number' && typeof node.height === 'number') {
    out.bbox = { width: round2(node.width), height: round2(node.height) };
  }

  // dump v1.3 (#42): parametric decor geometry is CARRIED (rotation rides it).
  const shape = dumpShape(node, parent);
  if (node.type === 'VECTOR' && node.isMask !== undefined && node.isMask !== false && !shape) {
    degrade('vector-mask-unsupported', nodePath, 'A vector mask changes subsequent siblings; its geometry cannot be carried as an ordinary filled path. Mask composition is not recovered.');
  }
  if (shape) out.shape = shape;
  if(shape?.kind==='stroked-path'&&node.boundVariables?.strokeWeight?.type==='VARIABLE_ALIAS')out.sourceStrokeWeightBinding=node.boundVariables.strokeWeight.id;
  if (shape?.kind === 'stroked-path' && node.boundVariables && Object.keys(node.boundVariables).length === 0 && node.strokeStyleId === '' &&
      node.strokes.every(p => p.boundVariables && Object.keys(p.boundVariables).length === 0)) out.sourceUnboundStroke = true;

  // dump v1.7: ABSOLUTE placement for ALL node types (TEXT/FRAME/INSTANCE),
  // center-preserving, same spelling as dumpShape — the overlay-flattened class.
  const parentAutoLayout = parent && 'layoutMode' in parent && parent.layoutMode !== 'NONE';
  const isAbsolutePlaced = node.layoutPositioning === 'ABSOLUTE'
    // dump v1.7: in a NON-auto-layout parent EVERY child is absolutely
    // placed by x/y (layoutPositioning only means something inside auto-layout)
    // — UUI's avatar indicators and floating tooltips live exactly there, which
    // is why the first rev captured zero abs blocks.
    || (parent && !parentAutoLayout && typeof node.x === 'number');
  if (!shape && isAbsolutePlaced && node.absoluteBoundingBox && parent && parent.absoluteBoundingBox) {
    const bb = node.absoluteBoundingBox, pb = parent.absoluteBoundingBox;
    const cx = bb.x - pb.x + bb.width / 2, cy = bb.y - pb.y + bb.height / 2;
    const abs = { x: round2(cx - bb.width / 2), y: round2(cy - bb.height / 2), right: round2(pb.width - cx - bb.width / 2), bottom: round2(pb.height - cy - bb.height / 2), width: round2(bb.width), height: round2(bb.height) };
    if (node.constraints) {
      const h = CONSTRAINT_H[node.constraints.horizontal], v = CONSTRAINT_V[node.constraints.vertical];
      if (h && v) abs.constraints = { horizontal: h, vertical: v };
      else degrade('constraint-spelling-unknown', nodePath, 'constraints ' + node.constraints.horizontal + 'x' + node.constraints.vertical + ' has no dump spelling — the field is OMITTED, and propose reads an absent field as LEFTxTOP');
    }
    out.abs = abs;
  }

  // dump v1.8: fixed-size IN-FLOW box. An in-flow child of an AUTO-layout
  // parent that is NOT itself auto-layout gets NO size channel from any
  // other capture (`layout` needs auto-layout on the node, `abs` needs
  // ABSOLUTE or a non-auto-layout parent, `shape` covers parametric decor,
  // `bbox` covers COMPONENT roots and INSTANCE stubs) — yet its drawn box is
  // a hard fact when layoutSizing is FIXED. Carried from absoluteBoundingBox
  // (the DRAWN box — rotation-safe: UUI's tooltip arrow strip draws 6×16
  // from a 90°-rotated 16×6 frame; a rotated box carries only when BOTH axes
  // are FIXED, an unrotated one carries each FIXED axis independently).
  // Field case: that strip captured NOTHING, its anchor box collapsed to 0,
  // and the absolutely-placed arrow overlaid the bubble's text.
  const nodeAutoLayout = 'layoutMode' in node && node.layoutMode !== 'NONE';
  if (!shape && !out.abs && !out.bbox && node.type !== 'TEXT' && node.type !== 'INSTANCE'
      && parentAutoLayout && node.layoutPositioning !== 'ABSOLUTE' && !nodeAutoLayout
      && node.absoluteBoundingBox && 'layoutSizingHorizontal' in node) {
    const hFixed = node.layoutSizingHorizontal === 'FIXED';
    const vFixed = node.layoutSizingVertical === 'FIXED';
    const rotated = 'rotation' in node && typeof node.rotation === 'number' && node.rotation !== 0;
    const fixed = {};
    // dump v1.37: keep the measured number exactly, matching REST.
    const { width, height } = node.absoluteBoundingBox;
    if (hFixed && (vFixed || !rotated) && Number.isFinite(width) && width >= 0) fixed.width = width;
    if (vFixed && (hFixed || !rotated) && Number.isFinite(height) && height >= 0) fixed.height = height;
    if (fixed.width !== undefined || fixed.height !== undefined) out.fixedSize = fixed;
  }
  // Preserve fixed text-box extents, never glyph bounds or inferred FILL.
  if (node.type === 'TEXT' && !out.abs && parentAutoLayout && node.layoutPositioning !== 'ABSOLUTE' &&
      (node.rotation === undefined || node.rotation === 0)) {
    const mode = node.textAutoResize, fixed = {};
    const {width,height} = node;
    if ((mode === 'NONE' || mode === 'HEIGHT') && node.layoutSizingHorizontal === 'FIXED' && Number.isFinite(width) && width >= 0) fixed.width = width;
    if (mode === 'NONE' && node.layoutSizingVertical === 'FIXED' && Number.isFinite(height) && height >= 0) fixed.height = height;
    if (Object.keys(fixed).length) out.fixedSize = fixed;
  }
  // Explicit fixed extents on auto-layout children are authored dimensions,
  // not inferred HUG/FILL sizes. Refuse rotated bounding-box substitution.
  if (!shape && !out.abs && !out.bbox && node.type !== 'TEXT' && node.type !== 'INSTANCE'
      && parentAutoLayout && (node.layoutMode === 'HORIZONTAL' || node.layoutMode === 'VERTICAL')
      && node.layoutPositioning !== 'ABSOLUTE' && (node.rotation === undefined || node.rotation === 0)
      && typeof node.width === 'number' && typeof node.height === 'number') {
    const fixed = {}, {width,height} = node;
    if (node.layoutSizingHorizontal === 'FIXED' && Number.isFinite(width) && width >= 0) fixed.width = width;
    if (node.layoutSizingVertical === 'FIXED' && Number.isFinite(height) && height >= 0) fixed.height = height;
    if (fixed.width !== undefined || fixed.height !== undefined) out.fixedSize = fixed;
  }

  if (node.type === 'INSTANCE' && parentAutoLayout && (node.rotation === undefined || node.rotation === 0)) {
    const sizing = {};
    if (['FIXED','HUG','FILL'].includes(node.layoutSizingHorizontal)) sizing.horizontal = node.layoutSizingHorizontal;
    if (['FIXED','HUG','FILL'].includes(node.layoutSizingVertical)) sizing.vertical = node.layoutSizingVertical;
    if (sizing.horizontal === 'FIXED' && Number.isFinite(node.width) && node.width >= 0) sizing.width = node.width;
    if (sizing.vertical === 'FIXED' && Number.isFinite(node.height) && node.height >= 0) sizing.height = node.height;
    if (Object.keys(sizing).length) out.instanceSizing = sizing;
  }

  // dump v1.7: INSTANCE primary fill — the stub-paint gap: a stub with
  // observed geometry but no paint renders invisible. Read-only subtree walk,
  // first node with a visible SOLID, reusing dumpPaint (alias + alpha;
  // nodePath null suppresses per-node degradation spam). Stroke-aware: when
  // NO node in the subtree carries a visible SOLID fill (line icons draw
  // with strokes only), the first visible SOLID stroke carries instead,
  // flagged { stroke: true, weight } (first stroke's weight) so the
  // inversion renders it as a border, never a background; a CIRCULAR
  // stroke source adds { ellipse: true } — an OBSERVED-geometry witness
  // (ELLIPSE node type, or a VECTOR whose network is a pure ring: >= 4
  // vertices equidistant from their centroid, every segment an arc with
  // nonzero tangent handles — straight-line icons like x/plus/arrow have
  // zero tangents and never qualify) that makes a circular border-radius
  // DERIVABLE downstream (corner radius inside an instance is otherwise
  // uncaptured; nothing is inferred from names).
  const isCircularStrokeSource = (n) => {
    try {
      if (n.type === 'ELLIPSE') return true;
      if (n.type !== 'VECTOR' || !n.vectorNetwork) return false;
      if (typeof n.width !== 'number' || typeof n.height !== 'number' || Math.abs(n.width - n.height) > 0.5) return false;
      const vs = n.vectorNetwork.vertices, segs = n.vectorNetwork.segments;
      if (!vs || vs.length < 4 || !segs || segs.length < vs.length) return false;
      let cx = 0, cy = 0;
      for (const v of vs) { cx += v.x; cy += v.y; }
      cx /= vs.length; cy /= vs.length;
      const r0 = Math.hypot(vs[0].x - cx, vs[0].y - cy);
      if (r0 <= 0) return false;
      for (const v of vs) {
        if (Math.abs(Math.hypot(v.x - cx, v.y - cy) - r0) > 0.02 * r0 + 0.1) return false;
      }
      for (const s of segs) {
        const ts = s.tangentStart, te = s.tangentEnd;
        if (!ts || !te || Math.hypot(ts.x, ts.y) < 0.1 || Math.hypot(te.x, te.y) < 0.1) return false;
      }
      return true;
    } catch (e) { return false; }
  };
  if (node.type === 'INSTANCE' && typeof node.findAll === 'function') {
    try {
      const kids = [node].concat(node.findAll(function () { return true; })).slice(0, 60);
      let strokePaint = null, strokeBinding;
      for (const n of kids) {
        if ('fills' in n && Array.isArray(n.fills)
            && n.fills.some(function (p) { return p.visible !== false && p.type === 'SOLID'; })) {
          const paint = await dumpPaint(n.fills, null, 'fill', n);
          if (paint) { out.instancePrimaryFill = paint; out.instancePrimaryFillBinding = await instancePaintBinding(node, n, 'fill', paint); break; }
        }
        if (!strokePaint && 'strokes' in n && Array.isArray(n.strokes)
            && n.strokes.some(function (p) { return p.visible !== false && p.type === 'SOLID'; })) {
          const paint = await dumpPaint(n.strokes, null, 'stroke', n);
          if (paint) {
            strokeBinding = await instancePaintBinding(node, n, 'stroke', paint);
            strokePaint = Object.assign({}, paint, { stroke: true, weight: typeof n.strokeWeight === 'number' ? round2(n.strokeWeight) : 1 });
            if (isCircularStrokeSource(n)) {
              strokePaint.ellipse = true;
              // The ring's OBSERVED geometry: the source node's own box
              // (`src`) and stroke alignment — captured ONLY when the source
              // sits centered in the instance (verified via absolute boxes),
              // so downstream can place the ring at the drawn radius rather
              // than the instance edge. Observed facts, nothing assumed.
              try {
                const ib = node.absoluteBoundingBox, sb = n.absoluteBoundingBox;
                if (ib && sb) {
                  const l = sb.x - ib.x, r = (ib.x + ib.width) - (sb.x + sb.width);
                  const t = sb.y - ib.y, btm = (ib.y + ib.height) - (sb.y + sb.height);
                  if (Math.abs(l - r) <= 0.5 && Math.abs(t - btm) <= 0.5 && Math.abs(l - t) <= 0.5) {
                    strokePaint.src = round2(sb.width);
                    if (typeof n.strokeAlign === 'string') strokePaint.align = n.strokeAlign;
                  }
                }
              } catch (e) { /* src stays uncaptured — border fallback downstream */ }
            }
          }
        }
      }
      if (!out.instancePrimaryFill && strokePaint) { out.instancePrimaryFill = strokePaint; out.instancePrimaryFillBinding = strokeBinding; }
    } catch (e) { /* walk refused — stays a stub-paint degradation */ }
  }

  // dump v1.2: channels with NO dump projection are named receipts.
  if (node.getSharedPluginData('ds_contracts_roundtrip_v1','outline') === 'v1' ||
      ('children' in node && node.children.some(child => child.getSharedPluginData('ds_contracts_roundtrip_v1','outline') === 'v1')))
    out.nativeOutlineGeometry = {nodeId:node.id,blendMode:node.blendMode,cornerSmoothing:node.cornerSmoothing};
  if ('blendMode' in node && node.blendMode !== 'NORMAL' && node.blendMode !== 'PASS_THROUGH') {
    degrade('blend-mode-unsupported', nodePath, 'blendMode ' + node.blendMode + ' (CSS mix-blend-mode) has no dump v1 projection — node renders as NORMAL');
  }
  // Instances are checked after their independent matrix capture below.
  if (!shape && node.type !== 'INSTANCE' && 'rotation' in node && typeof node.rotation === 'number' && Math.abs(node.rotation) > 1e-6) {
    degrade('rotation-unsupported', nodePath, 'rotation ' + node.rotation + ' on a ' + node.type + ' (CSS transform: rotate()) has no dump projection (rotation is carried only on shape decor — dump v1.3) — node renders unrotated (#42 residue)');
  }
  if (VECTOR_TYPES.indexOf(node.type) >= 0 && !shape) {
    degrade('vector-geometry-unsupported', nodePath, node.type + ' geometry (arbitrary paths) is not captured — parametric decor (REGULAR_POLYGON/ELLIPSE/rotated RECTANGLE) IS carried since dump v1.3; this node carries paints only and renders as a box (#42 residue)');
  }

  // dump v1.17: GRID layout capture (A2 layout grammar; probes P1–P14).
  // The flex-era fields (primary/counter/spacing) are NOT emitted on GRID
  // frames — they read as inert defaults there and would be invented facts
  // (the probe doc's "captures zero grid facts" hole, closed). Padding and
  // sizing modes ARE grid facts (P6/P7) and stay. Tracks come from the
  // STRUCTURED gridRowSizes/gridColumnSizes arrays, normalized to the
  // contract's three spellings (FIXED→{px}, FLEX→{fr}, HUG→{fit:true} —
  // P2b: the enum is exactly those three; values verbatim, fractional ok).
  if ('layoutMode' in node && node.layoutMode === 'GRID') {
    const toTrack = (t) => (t.type === 'FIXED' ? { px: t.value } : t.type === 'FLEX' ? { fr: t.value } : { fit: true });
    const grid = {
      rows: (node.gridRowSizes || []).map(toTrack),
      columns: (node.gridColumnSizes || []).map(toTrack),
      rowGap: node.gridRowGap,
      columnGap: node.gridColumnGap,
    };
    if (node.gridItemsPositioning === 'ROW_AUTO_FLOW') grid.flow = 'row';
    const flowRows = node.getSharedPluginData('ds_contracts', 'gridFlowRows');
    if (flowRows) { try { grid.flowRows = JSON.parse(flowRows); } catch (_) { grid.flowRows = flowRows; } }
    out.layout = {
      mode: 'GRID',
      padding: [node.paddingTop, node.paddingRight, node.paddingBottom, node.paddingLeft],
      primarySizing: node.primaryAxisSizingMode,
      counterSizing: node.counterAxisSizingMode,
      grid,
    };
    // P9 — the lossy edge, receipted BY NAME: occupied cells beyond the
    // declared track lists mean the canvas absorbed overflow by rewriting
    // the declaration (MANUAL append) or under-reports it (ROW_AUTO_FLOW
    // anchors exceed gridRowCount). The declared list and the occupancy
    // disagree — a contract must never rely on implicit tracks, so the
    // disagreement degrades under its own code instead of passing silently.
    try {
      let maxRow = 0, maxCol = 0;
      for (const child of node.children || []) {
        if (child.layoutPositioning === 'ABSOLUTE') continue; // P13 gate
        if (typeof child.gridRowAnchorIndex !== 'number') continue;
        maxRow = Math.max(maxRow, child.gridRowAnchorIndex + (child.gridRowSpan || 1));
        maxCol = Math.max(maxCol, child.gridColumnAnchorIndex + (child.gridColumnSpan || 1));
      }
      if (maxRow > grid.rows.length || maxCol > grid.columns.length) {
        degrade('grid-implicit-tracks-lossy', nodePath, 'occupied cells (' + maxRow + '×' + maxCol + ') exceed the declared track lists (' + grid.rows.length + '×' + grid.columns.length + ') — implicit-track readback is LOSSY (P9); the declared tracks are captured, the overflowing placements are not contract-expressible (grid-implicit-tracks refusal downstream)');
      }
    } catch (e) { /* occupancy scan is a receipt pass — capture stands */ }
  } else if ('layoutMode' in node && node.layoutMode !== 'NONE') {
    out.layout = {
      mode: node.layoutMode,
      primary: node.primaryAxisAlignItems,
      counter: node.counterAxisAlignItems,
      spacing: node.itemSpacing,
      padding: [node.paddingTop, node.paddingRight, node.paddingBottom, node.paddingLeft],
      primarySizing: node.primaryAxisSizingMode,
      counterSizing: node.counterAxisSizingMode,
    };
    // dump v1.12: WRAPPING. `core/emit-figma-script.ts` has written
    // `node.layoutWrap = 'WRAP'` from a contract's `layout.wrap` since v15, and
    // nothing here ever read it back — so a wrapping row went to the canvas
    // correctly, came back as a single non-wrapping line, and NOTHING said so.
    // It survived because it is RARE, not absent: exactly ONE of 804 committed
    // contracts carries layout.wrap (ds.composite-modal's tags row — the very
    // archetype), so it was reproducible against a committed artifact the whole
    // time. An earlier draft of this comment claimed ZERO, which was a bad
    // walker of mine, not a fact.
    if (node.layoutWrap === 'WRAP') {
      out.layout.wrap = true;
      // Figma's counterAxisSpacing is null when it FOLLOWS itemSpacing, which
      // is the same shape as a single CSS `gap`. Only a distinct row gap is a
      // separate fact, so only that is captured.
      if (typeof node.counterAxisSpacing === 'number' && node.counterAxisSpacing !== node.itemSpacing) {
        out.layout.rowSpacing = node.counterAxisSpacing;
      }
      // counterAxisAlignContent has NO dump projection and no contract
      // vocabulary — say so rather than let the default pass for the drawing.
      if (node.counterAxisAlignContent === 'SPACE_BETWEEN') {
        degrade('wrap-align-content-unsupported', nodePath, 'counterAxisAlignContent SPACE_BETWEEN (CSS align-content: space-between) on a WRAPPING stack is not captured (dump v1.12 carries layoutWrap and a distinct counterAxisSpacing only) — the wrapped LINES render packed rather than distributed');
      }
    }
  }
  // dump v1.20: CLIPPING. FC-OVERFLOW-CLIP-LOST closed the WRITE leg — a
  // declared `overflow-x`/`overflow-y` of hidden|clip lowers to clipsContent
  // (core/emit-figma-script.ts, red-tested in evals/fixtures/native-slots-check
  // §9) — and left the READ leg open: NEITHER reader named clipsContent, so
  // the clip reached the canvas and died there. Same shape as the v1.12
  // layoutWrap hole directly above, found the same way.
  //
  // Captured ONLY when true, like `layout.wrap`: absence means the node does
  // not clip, which is CSS's own default. It is NOT gated on layoutMode —
  // clipping is a frame-box fact, and an absolutely-positioned or GRID frame
  // clips exactly as a flex one does.
  //
  // What this does NOT do is decide that a clipping node DECLARED overflow.
  // Figma's own FrameNode default for this field is true, so an authored clip
  // and an untouched default are byte-identical here; propose-figma therefore
  // does not invert it (see extract/figma/types.ts DumpNode.clipsContent).
  // Reading the fact and attributing it are different jobs, and only the
  // first one is honest from this side of the wire.
  if ('clipsContent' in node && node.clipsContent === true) {
    out.clipsContent = true;
  }
  // dump v1.17: GRID-cell placement — captured on every IN-FLOW child of a
  // MANUAL GRID parent. Anchors are the read-only getters (P3), spans carry
  // only when > 1, aligns only when not AUTO (the API's MIN|CENTER|MAX —
  // STRETCH/BASELINE do not exist, P3). Gated on layoutPositioning !==
  // 'ABSOLUTE' (P13 quirk: absolute children still REPORT anchors 0,0 —
  // reading them would invent a placement the overlay grammar owns). Under
  // ROW_AUTO_FLOW no cell is captured: the placement fact is CHILD ORDER
  // (P5), and computed anchors are solver output, not declared facts.
  if (parent && parent.layoutMode === 'GRID' && parent.gridItemsPositioning !== 'ROW_AUTO_FLOW'
      && node.layoutPositioning !== 'ABSOLUTE' && typeof node.gridRowAnchorIndex === 'number') {
    const cell = { row: node.gridRowAnchorIndex, column: node.gridColumnAnchorIndex };
    if (typeof node.gridRowSpan === 'number' && node.gridRowSpan > 1) cell.rowSpan = node.gridRowSpan;
    if (typeof node.gridColumnSpan === 'number' && node.gridColumnSpan > 1) cell.columnSpan = node.gridColumnSpan;
    if (node.gridChildHorizontalAlign && node.gridChildHorizontalAlign !== 'AUTO') cell.alignX = node.gridChildHorizontalAlign;
    if (node.gridChildVerticalAlign && node.gridChildVerticalAlign !== 'AUTO') cell.alignY = node.gridChildVerticalAlign;
    out.cell = cell;
  }
  if ('cornerRadius' in node && typeof node.cornerRadius === 'number' && node.cornerRadius !== 0) {
    out.cornerRadius = node.cornerRadius;
  } else if ('cornerRadius' in node && typeof node.cornerRadius !== 'number') {
    const corners = [node.topLeftRadius, node.topRightRadius, node.bottomRightRadius, node.bottomLeftRadius];
    if (corners.every(r => Number.isFinite(r) && r >= 0) && !node.cornerSmoothing) out.cornerRadii = corners;
    else degrade('radii-nonuniform', nodePath, 'per-corner radii with invalid values or smoothing are not carried');
  }

  // Direct variable bindings (paint bindings ride fill/stroke/text instead).
  const bound = {};
  for (const [field, alias] of Object.entries(node.boundVariables || {})) {
    if (Array.isArray(alias) || !alias || !alias.id) continue; // fills/strokes/characters
    const name = await varNameById(alias.id, node);
    if (name) bound[field] = name;
  }
  if (Object.keys(bound).length > 0) out.bound = bound;

  // An absent or mixed fill list is not evidence of an explicitly empty fill.
  if (node.type !== 'TEXT' && Array.isArray(node.fills) && node.fills.length === 0) out.sourceEmptyFill = true;
  const sourceFillComposition=SolidFillCapture.observeSolidFillComposition('fills' in node ? node.fills : undefined);
  if (sourceFillComposition) out.sourceFillComposition=sourceFillComposition;
  // NORMAL text paint belongs to typography, not a background owner cell.
  // Non-NORMAL text evidence stays above so unsupported blending still refuses.
  else if (node.type !== 'TEXT') {
    const normalPeer=SolidFillCapture.observeSolidFillComposition('fills' in node ? node.fills : undefined,true);
    if(normalPeer)out.sourceNormalFillComposition=normalPeer;
  }

  if (node.type !== 'TEXT') {
    // Qualified NORMAL solid stacks become provisional literals. Other stacks
    // retain the first visible SOLID plus a GRADIENT_LINEAR above it.
    const stack = 'fills' in node ? await dumpFillStack(node, nodePath) : { fill: null, gradient: null };
    const fill = stack.fill;
    if (fill) out.fill = fill;
    if (stack.gradient) out.gradient = stack.gradient;
    // dump v1.7: IMAGE-fill marker — photo avatars were pure degradations.
    // dump v1.9: the marker carries the paint's imageHash (the exported
    // asset's name) — ONLY for scaleMode FILL paints, so a hash downstream
    // IMPLIES CSS background-size: cover as an observed fact. A hashless
    // paint or any other scaleMode (FIT/CROP/TILE — no cover equivalence)
    // keeps the boolean marker and downstream renders the documented
    // placeholder gradient instead.
    if (!fill && 'fills' in node && Array.isArray(node.fills)) {
      const img = node.fills.find(function (p) { return p.visible !== false && p.type === 'IMAGE'; });
      if (img) out.imageFill = typeof img.imageHash === 'string' && img.imageHash !== '' && img.scaleMode === 'FILL' ? img.imageHash : true;
    }
  }
  const stroke = 'strokes' in node ? await dumpPaint(node.strokes, nodePath, 'stroke', node) : null;
  if (stroke && !out.mask?.stroke) {
    out.stroke = stroke;
    // dump v1.34: a stroke whose sides differ has no uniform weight — Figma
    // reports strokeWeight as figma.mixed — so the four side weights ride
    // `strokeWeights` INSTEAD (twin of perSideStrokeWeights in
    // extract/figma/rest/map.ts). Four readable, equal sides are a uniform
    // stroke and keep riding strokeWeight. One stroke, one spelling.
    const sideWeights = [node.strokeTopWeight, node.strokeRightWeight, node.strokeBottomWeight, node.strokeLeftWeight];
    const sidesReadable = sideWeights.every(function (v) { return typeof v === 'number' && isFinite(v) && v >= 0; });
    const sidesDiffer = sidesReadable && sideWeights.some(function (v) { return v !== sideWeights[0]; });
    if (typeof node.strokeWeight === 'number' && !sidesDiffer) out.strokeWeight = node.strokeWeight;
    else if (sidesDiffer) out.strokeWeights = { top: sideWeights[0], right: sideWeights[1], bottom: sideWeights[2], left: sideWeights[3] };
    else if (sidesReadable) out.strokeWeight = sideWeights[0];
    // dump v1.11: EVERY stroke carries its ALIGNMENT — the channel that
    // decides whether the weight is drawn inside the node box, centred on
    // its edge, or outside it. INSIDE is captured too, explicitly, because
    // the alternative is what this channel cost the kit for eight rounds: an
    // absent field read as "INSIDE" by assumption. Untitled UI's Avatar
    // focus ring is OUTSIDE, so every focused reference export is exactly
    // 8px larger than the box the dump recorded (4px ring x 2 sides) while
    // the CSS `border` it lowered to, under the emitted global
    // `box-sizing: border-box`, drew INWARD and ate the photo. That was
    // 2.686 kit points of pixel loss with a receipt so generic
    // (`stroke-style-unsupported`, shared with dashPattern) that no gate,
    // ledger or fixture could see the alignment was the cause.
    if (typeof node.strokeAlign === 'string') out.strokeAlign = node.strokeAlign;
    // dump v1.35: does the stroke take LAYOUT SPACE? Only an auto-layout
    // frame has the fact and only a drawn stroke makes it visible, so it is
    // written exactly there — and then always, `false` included, because the
    // two values lower to different CSS (true = a border that grows the box,
    // false = a ring painted over the padding) and an ABSENT field must keep
    // meaning "not captured". Twin of the same write in extract/figma/rest/map.ts.
    if (out.layout !== undefined && typeof node.strokesIncludedInLayout === 'boolean') out.strokesIncludedInLayout = node.strokesIncludedInLayout;
    else if (['FRAME', 'COMPONENT', 'COMPONENT_SET'].indexOf(node.type) >= 0 && node.layoutMode === 'NONE') out.strokesIncludedInLayout = false;
    // Stroke DETAIL on an INSTANCE is elided by design downstream (instance
    // styling belongs to the child contract; the Slot utility's dashed
    // border is the utility's own) — no receipt for an unconsumed channel.
    if (node.type !== 'INSTANCE') {
      // dump v1.34: per-side weights are CARRIED above. The receipt survives
      // only for the residue with no pixel value: no single weight AND a side
      // that is not a finite non-negative number.
      if (out.strokeWeight === undefined && out.strokeWeights === undefined) {
        degrade('stroke-weights-nonuniform', nodePath, 'per-side stroke weights [' + sideWeights.map(String).join(', ') + '] (CSS border-top-width / border-right-width / border-bottom-width / border-left-width) — no single strokeWeight and a side is not a finite non-negative number, so the four weights cannot be carried as strokeWeights (dump v1.34); per-side weights dropped');
      }
      const pattern=(!parent || parent.type==='COMPONENT_SET') ? observeRectStrokePattern(node,node.dashPattern) : undefined;
      if(pattern)out.rectStrokePattern=pattern;
      if (Array.isArray(node.dashPattern) && node.dashPattern.length > 0 && !pattern) {
        degrade('stroke-style-unsupported', nodePath, 'dashPattern [' + node.dashPattern.join(', ') + '] (CSS border-style: dashed) — dashed strokes have no dump v1 projection; the stroke renders as border-style: solid');
      }
      // OUTSIDE and INSIDE both LOWER (outline / border). CENTER straddles
      // the edge, half the weight each side: `border` draws wholly inward and
      // `outline` wholly outward. Since dump v1.48 the proposer lowers it to
      // an outline pulled back by half the weight wherever the stroke takes
      // no layout space, and names the INSIDE-border approximation
      // elsewhere. The FACT is carried above either way; the receipt keeps
      // its OWN code so the boundary stays countable, and it is spelled
      // exactly as the REST twin spells it (STROKE_ALIGN_CENTER_RECEIPT in
      // extract/figma/rest/map.ts).
      if (node.strokeAlign === 'CENTER' && (!shape || shape.kind !== 'stroked-path')) {
        degrade('stroke-align-unsupported', nodePath, 'strokeAlign CENTER — a centered stroke draws half its weight inside the box and half outside; a CSS border draws wholly inward and an outline wholly outward. The alignment is CAPTURED (dump v1.11); the proposer lowers it to an outline centered on the edge (outline-offset: minus half the weight) where the stroke takes no layout space, and otherwise refuses the lowering by name: the node renders an INSIDE border');
      }
    }
  }
  // dump v1.4: literal min/max sizing is CARRIED as style facts (a drawn
  // minHeight 44 is a tap-target fact) — previously a named degradation.
  // Bound min/max variables ride `bound` instead.
  // dump v1.30: skip 0. FrameNode.minWidth is ALWAYS a number (default 0).
  // Writing 0 invented a tap-target fact nobody drew (FC-DUMP-MINMAX-ZERO-INVENTED).
  if ('minWidth' in node && typeof node.minWidth === 'number' && node.minWidth > 0) out.minWidth = node.minWidth;
  if ('maxWidth' in node && typeof node.maxWidth === 'number' && node.maxWidth > 0) out.maxWidth = node.maxWidth;
  if ('minHeight' in node && typeof node.minHeight === 'number' && node.minHeight > 0) out.minHeight = node.minHeight;
  if ('maxHeight' in node && typeof node.maxHeight === 'number' && node.maxHeight > 0) out.maxHeight = node.maxHeight;
  if ('layoutSizingHorizontal' in node && node.layoutSizingHorizontal === 'FILL') {
    out.fillWidth = true;
  }
  // dump v1.31: the vertical twin (REST map.ts: layoutSizingVertical FILL).
  if ('layoutSizingVertical' in node && node.layoutSizingVertical === 'FILL') {
    out.fillHeight = true;
  }
  // dump v1.31: paint order reversed — captured only when true, like
  // layout.wrap / clipsContent; propose NAMES it (no contract carrier).
  if ('itemReverseZIndex' in node && node.itemReverseZIndex === true) {
    out.itemReverseZIndex = true;
  }
  // dump v1.31: the aspect lock — verbatim when both sides are positive
  // (the Plugin API reports a Vector; null/zero means unlocked).
  if ('targetAspectRatio' in node && node.targetAspectRatio && typeof node.targetAspectRatio.x === 'number'
      && typeof node.targetAspectRatio.y === 'number' && node.targetAspectRatio.x > 0 && node.targetAspectRatio.y > 0) {
    out.targetAspectRatio = { x: node.targetAspectRatio.x, y: node.targetAspectRatio.y };
  }
  // dump v1.1: hidden nodes are captured, not skipped — visibility-bound
  // parts recover their boolean default from this (REST mapper parity).
  if (node.visible === false) out.hidden = true;
  // dump v1.2: NODE opacity (distinct from paint alpha) — the disabled-variant
  // wash-out channel (Eventz roots at opacity 0.4). Omitted when 1.
  if ('opacity' in node && typeof node.opacity === 'number' && node.opacity < 1) {
    out.opacity = Math.round(node.opacity * 10000) / 10000;
  }
  // dump v1.2: VISIBLE effects. Shadows carry geometry + color; blur types
  // carry the type — propose.ts NAMES what it cannot invert.
  if ('effects' in node && Array.isArray(node.effects) && node.effects.length > 0) {
    const effects = [];
    for (let i = 0; i < node.effects.length; i++) {
      const e = node.effects[i];
      if (e.visible === false) continue;
      let eff;
      if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') {
        const alpha = typeof e.color.a === 'number' ? e.color.a : 1;
        const color = alpha < 1 ? { hex: rgbToHex(e.color), alpha: Math.round(alpha * 10000) / 10000 } : { hex: rgbToHex(e.color) };
        eff = { type: e.type, color, offset: { x: e.offset.x, y: e.offset.y }, radius: e.radius };
        if (typeof e.spread === 'number' && e.spread !== 0) eff.spread = e.spread;
      } else {
        eff = typeof e.radius === 'number' ? { type: e.type, radius: e.radius } : { type: e.type };
      }
      // dump v1.31: per-channel variable bindings (Effect.boundVariables —
      // the REST twin reads effects[i].boundVariables the same way). A
      // binding the API cannot fetch is a variable-unresolved receipt under
      // its channel; the resolved literal above still rides the effect.
      const bv = e.boundVariables;
      if (bv && typeof bv === 'object') {
        const bound = {};
        for (const channel of ['radius', 'spread', 'color', 'offsetX', 'offsetY']) {
          const alias = bv[channel];
          if (!alias || !alias.id) continue;
          const name = await varNameById(alias.id, node);
          if (name) bound[channel] = name;
          else degrade('variable-unresolved', nodePath, 'effects[' + i + '].' + channel + ': variable id ' + alias.id + ' not found (getVariableByIdAsync returned null) — the resolved literal rides the effect; the binding is not named (dump v1.31)');
        }
        if (Object.keys(bound).length > 0) eff.bound = bound;
      }
      effects.push(eff);
    }
    if (effects.length > 0) out.effects = effects;
  }
  // dump v1.31: the EFFECT STYLE identity (REST twin: node.styles.effect via
  // the styles map) — the style's name and publish key, carried as
  // provenance beside the resolved layers. figma.mixed / '' = no style.
  if ('effectStyleId' in node && typeof node.effectStyleId === 'string' && node.effectStyleId !== '') {
    try {
      const style = await figma.getStyleByIdAsync(node.effectStyleId);
      if (style) {
        out.effectStyle = style.name;
        if (typeof style.key === 'string' && style.key) out.effectStyleKey = style.key;
      } else {
        degrade('effect-style-unresolved', nodePath, 'effect style id ' + node.effectStyleId + ' has no style (getStyleByIdAsync returned null) — style identity omitted; the resolved effect layers still carry (dump v1.31)');
      }
    } catch (e) {
      degrade('effect-style-unresolved', nodePath, 'effectStyleId read threw (' + (e && e.message ? e.message : String(e)) + ') — style identity omitted; the resolved effect layers still carry (dump v1.31)');
    }
  }
  // dump v1.27: prototype CHANGE_TO / ON_HOVER / ON_PRESS wiring is NAMED,
  // not silent. Emit writes these on State-preview Default-plane variants.
  // Dump does not invert them into contract events (`onClick` stays
  // canvas-absent). The State axis + statePreviewAxis stamp recover the
  // matrix. Field case: live Flowbite Button (5 Default/Md cells) and Badge
  // (6 Default/Xs cells) on 59mLQ.
  if ('reactions' in node && Array.isArray(node.reactions) && node.reactions.length > 0) {
    try {
      const bits = [];
      // dump v1.31: the wiring as DATA beside the v1.27 receipt (REST twin:
      // interactions[] → reactions[]). Destination NAME resolved by id
      // (a sibling variant's "State=Hover"); Transition.duration is seconds
      // on the Plugin API and milliseconds in the dump, as over REST.
      const reactions = [];
      for (const r of node.reactions) {
        const trg = r && r.trigger && r.trigger.type ? r.trigger.type : 'UNKNOWN';
        const acts = (r && r.actions) || (r && r.action ? [r.action] : []);
        const kinds = acts.map((a) => (a && (a.navigation || a.type)) || 'UNKNOWN').join(',');
        bits.push(trg + '→' + kinds);
        if (acts.length === 0) {
          reactions.push({ trigger: trg });
          continue;
        }
        for (const a of acts) {
          const rx = { trigger: trg };
          const action = a && (a.navigation || a.type);
          if (action) rx.action = action;
          if (a && typeof a.destinationId === 'string' && a.destinationId) {
            rx.destination = a.destinationId;
            try {
              const dest = await figma.getNodeByIdAsync(a.destinationId);
              if (dest && typeof dest.name === 'string') rx.destinationName = dest.name;
            } catch (e) { /* destination outside the readable scope — id only */ }
          }
          if (a && a.transition && typeof a.transition.type === 'string') rx.transition = a.transition.type;
          if (a && a.transition && typeof a.transition.duration === 'number') rx.duration = Math.round(a.transition.duration * 1000);
          reactions.push(rx);
        }
      }
      if (reactions.length > 0) out.reactions = reactions;
      degrade(
        'prototype-reactions-unsupported',
        nodePath,
        'prototype reaction(s) ' + bits.join('; ') + ' — dump names CHANGE_TO state-preview wiring; State axis + statePreviewAxis recover the matrix; dump does not invent onClick',
      );
    } catch (e) {
      degrade(
        'prototype-reactions-unsupported',
        nodePath,
        'prototype reactions present (read failed) — dump names CHANGE_TO state-preview wiring; dump does not invent onClick',
      );
    }
  }

  if (node.type === 'TEXT') {
    // dump v1.3: PIXEL line heights are CAPTURED. dump v1.48 (REST v1.44
    // twin, extract/figma/rest/map.ts restLineHeight): a PERCENT line height
    // is resolved against the node's own font size with the same arithmetic
    // REST uses (value × fontSize / 100 — the letterSpacing precedent) and
    // the unit rides beside it; AUTO carries its unit alone — the Plugin API
    // reports no number for the font's own line height (REST does, and
    // carries it). A mixed value carries nothing.
    const lh = node.lineHeight !== figma.mixed && node.lineHeight ? node.lineHeight : null;
    const pxLineHeight =
      lh && lh.unit === 'PIXELS' ? lh.value
        : lh && lh.unit === 'PERCENT' && typeof lh.value === 'number' && typeof node.fontSize === 'number' ? lh.value * node.fontSize / 100
          : null;
    const lineHeightUnit = lh && (lh.unit === 'PERCENT' || lh.unit === 'AUTO') ? lh.unit : null;
    const channels = [];
    // R8 (2026-08-22): every text receipt names its CSS CHANNEL, not only the
    // Figma property — the canvas gate (conformance/canvas.ts) and the
    // proposer match a receipt to the contract BY CHANNEL WORD, so a receipt
    // that said only `textAlignHorizontal` could never satisfy `text-align`
    // (the hole `text-overflow` had before today, now closed for all of them).
    // dump v1.33: letter spacing is CARRIED in pixels, as the canvas-facts
    // bridge already does: PIXELS literally, PERCENT against the node's own
    // font size. A mixed value, or a percentage with no single font size, has
    // no one pixel value and keeps its receipt.
    // v1.41 keeps observed zero distinct from mixed or missing tracking.
    let pxLetterSpacing;
    if (node.letterSpacing !== figma.mixed && node.letterSpacing) {
      if (node.letterSpacing.unit === 'PIXELS') pxLetterSpacing = node.letterSpacing.value;
      else if (node.letterSpacing.unit === 'PERCENT' && typeof node.fontSize === 'number') pxLetterSpacing = node.letterSpacing.value * node.fontSize / 100;
      else channels.push('letterSpacing ' + node.letterSpacing.value + node.letterSpacing.unit + ' (the canvas twin of CSS letter-spacing — no single pixel value on this node)');
    }
    // dump v1.16: UPPER/LOWER/TITLE are CAPTURED (text.textCase below — the
    // canvas fact behind CSS text-transform); SMALL_CAPS[_FORCED] has no CSS
    // text-transform twin and stays a receipt.
    const TEXT_CASE_CAPTURED = { UPPER: true, LOWER: true, TITLE: true };
    if (node.textCase !== figma.mixed && node.textCase && node.textCase !== 'ORIGINAL' && !TEXT_CASE_CAPTURED[node.textCase]) {
      channels.push('textCase ' + node.textCase + ' (CSS text-transform has no small-caps value — font-variant-caps: small-caps is the nearest CSS spelling and is not a contract channel)');
    }
    // dump v1.48: UNDERLINE / STRIKETHROUGH are CAPTURED (text.textDecoration
    // below — the canvas fact behind CSS text-decoration-line); a mixed value
    // or another spelling keeps its receipt.
    const TEXT_DECORATION_CAPTURED = { UNDERLINE: true, STRIKETHROUGH: true };
    if (node.textDecoration === figma.mixed) {
      channels.push('textDecoration mixed (the canvas twin of CSS text-decoration-line — differs across character ranges; no single value on this node)');
    } else if (node.textDecoration && node.textDecoration !== 'NONE' && !TEXT_DECORATION_CAPTURED[node.textDecoration]) {
      channels.push('textDecoration ' + node.textDecoration + ' (the canvas twin of CSS text-decoration-line: ' + String(node.textDecoration).toLowerCase() + ' — drawn, not read back)');
    }
    if (lh && lh.unit !== 'AUTO' && lh.unit !== 'PIXELS' && lh.unit !== 'PERCENT') {
      channels.push('lineHeight ' + lh.value + lh.unit + ' (CSS line-height — only PIXELS, PERCENT and AUTO carry, dump v1.48)');
    } else if (lh && lh.unit === 'PERCENT' && typeof pxLineHeight !== 'number') {
      channels.push('lineHeight ' + lh.value + '% (CSS line-height — a PERCENT line height with no single font size on this node has no single pixel value)');
    }
    if (typeof node.paragraphSpacing === 'number' && node.paragraphSpacing !== 0) {
      channels.push('paragraphSpacing ' + node.paragraphSpacing + 'px (no CSS channel on one text node — paragraph spacing is a block margin between paragraphs, not a contract text channel)');
    }
    // CLOSURE GATE (extract/figma/channel-closure-check.ts). `text-align` and
    // `text-overflow` are DECLARED_CHANNELS the canvas DRAWS — the emitter
    // writes textAlignHorizontal and textTruncation back to Figma — and no
    // reader mentioned either property, so a designer's centred label or
    // authored ellipsis vanished on the return leg with no receipt. Since
    // dump v1.31 textAlignHorizontal is CARRIED (text.textAlign below; the
    // REST twin copies style.textAlignHorizontal) — the vertical alignment
    // and truncation stay named receipts.
    if (node.textAlignVertical && node.textAlignVertical !== 'TOP') {
      channels.push('textAlignVertical ' + node.textAlignVertical + ' (no CSS text-align twin — vertical placement of the text inside its own box; CSS vertical-align is inline baseline alignment, a different fact)');
    }
    if (node.textTruncation && node.textTruncation !== 'DISABLED') {
      channels.push('textTruncation ' + node.textTruncation + (typeof node.maxLines === 'number' ? ' maxLines ' + node.maxLines : '') + ' (the canvas twin of CSS text-overflow: ellipsis — drawn, not read back)');
    }
    if (channels.length > 0) {
      degrade('text-channel-unsupported', nodePath, 'text channel(s) with no dump v1 projection: ' + channels.join('; ') + ' — typography carries (fontSize, fontStyle, style identity) only');
    }
    const font = observedTextFont(node);
    const text = {
      characters: node.characters,
      fontSize: typeof node.fontSize === 'number' ? node.fontSize : null,
      fontStyle: font && typeof font.style === 'string' ? font.style : null,
    };
    const appearance = captureTextAppearance(node);
    if (appearance) text.sourceAppearance = appearance;
    if (typeof pxLineHeight === 'number' && isFinite(pxLineHeight)) text.lineHeight = pxLineHeight;
    if (lineHeightUnit) text.lineHeightUnit = lineHeightUnit;
    if (typeof pxLetterSpacing === 'number' && isFinite(pxLetterSpacing)) text.letterSpacing = pxLetterSpacing;
    if (node.textCase !== figma.mixed && TEXT_CASE_CAPTURED[node.textCase]) text.textCase = node.textCase;
    if (node.textDecoration !== figma.mixed && TEXT_DECORATION_CAPTURED[node.textDecoration]) text.textDecoration = node.textDecoration;
    // v1.64: a mixed aggregate can be recovered only from complete uniform
    // range evidence. Genuine mixed runs retain the named fidelity gap.
    if (font && typeof font.family === 'string' && font.family.trim() !== '') {
      text.fontFamily = font.family;
    } else if (node.fontName === figma.mixed) {
      degrade('text-channel-unsupported', nodePath, 'fontName is mixed and complete uniform range evidence is unavailable — dump v1 carries ONE family/face per text node; fontFamily and fontStyle omitted (dump v1.64)');
    }
    // Every observed alignment carries. LEFT cannot be inferred from CSS:
    // text-align inherits and button user-agent styles may center it.
    if (node.textAlignHorizontal === 'LEFT' || node.textAlignHorizontal === 'CENTER' || node.textAlignHorizontal === 'RIGHT' || node.textAlignHorizontal === 'JUSTIFIED') {
      text.textAlign = node.textAlignHorizontal;
    }
    // dump v1.36: HOW THE TEXT BOX SIZES ITSELF — node.textAutoResize,
    // verbatim. A box that sizes itself to its text (WIDTH_AND_HEIGHT) is a
    // whole number of pixels wide (the advance rounded up) where the browser
    // lays the same run out at its fractional advance; propose lowers that
    // one value to Part.textAutoResize and the code surfaces round the box
    // up. The other values are copied so the capture is complete and lowered
    // by nothing. A canvas that reports nothing (the mock) writes nothing —
    // absent stays "not captured". Twin of the same write in
    // extract/figma/rest/map.ts.
    if (node.textAutoResize === 'NONE' || node.textAutoResize === 'HEIGHT' || node.textAutoResize === 'WIDTH_AND_HEIGHT' || node.textAutoResize === 'TRUNCATE') {
      text.textAutoResize = node.textAutoResize;
    }
    if (node.textStyleId && node.textStyleId !== figma.mixed) {
      const style = await figma.getStyleByIdAsync(node.textStyleId);
      if (style) {
        text.style = style.name;
        const sourceKey = style.getSharedPluginData('ds_contracts', 'sourceTextStyleKey');
        if (sourceKey) text.styleKey = sourceKey;
        else if (typeof style.key === 'string' && style.key) text.styleKey = style.key;
      }
    }
    // dump v1.19 (additive) — FC-WEIGHT-IDENTITY: the SIZE TOKEN's variable,
    // when the node binds one. A text node that overrides its group's weight
    // cannot ride a named text style (Figma clears textStyleId on any
    // fontName write), so the bound variable is the only carrier its size
    // token has left; without this the inverter sees "14px" and cannot tell
    // font.control.size.sm from font.avatar.size.md. TextNode reports
    // fontSize bindings as a PER-RANGE ARRAY, which is exactly why the
    // generic `bound` sweep above skips arrays — a single uniform entry is
    // the whole node's token; a mixed run is NAMED, never collapsed to one.
    const fontSizeAlias = node.boundVariables && node.boundVariables.fontSize;
    if (Array.isArray(fontSizeAlias) && fontSizeAlias.length === 1 && fontSizeAlias[0] && fontSizeAlias[0].id) {
      const sizeVar = await varNameById(fontSizeAlias[0].id, node);
      if (sizeVar) text.fontSizeVar = sizeVar;
    } else if (Array.isArray(fontSizeAlias) && fontSizeAlias.length > 1) {
      degrade('text-channel-unsupported', nodePath, 'fontSize is bound to ' + fontSizeAlias.length + ' variables across character ranges — dump v1 carries ONE size token per text node; omitted');
    }
    // A native uniform weight binding is authoritative. Legacy emitter
    // stamps remain a fallback only when there is no native binding.
    const weightVar = node.getSharedPluginData('ds_contracts', 'fontWeightVar');
    const weightAliases = node.boundVariables && node.boundVariables.fontWeight;
    const singleWeightAlias = Array.isArray(weightAliases) && weightAliases.length === 1 && weightAliases[0] &&
        weightAliases[0].type === 'VARIABLE_ALIAS' && typeof weightAliases[0].id === 'string' && weightAliases[0].id !== '';
    // A uniform rendered weight remains known when its variable name cannot be resolved.
    if ((weightAliases === undefined || Array.isArray(weightAliases) && weightAliases.length === 0 || singleWeightAlias) &&
        typeof node.fontWeight === 'number' && Number.isFinite(node.fontWeight) && node.fontWeight >= 1 && node.fontWeight <= 1000) text.fontWeight = node.fontWeight;
    if (singleWeightAlias) {
      const nativeWeight = await varNameById(weightAliases[0].id, node);
      if (nativeWeight) {
        text.fontWeightVar = nativeWeight;
        if (text.fontWeight === undefined) degrade('text-channel-unsupported', nodePath, 'native fontWeight binding has no uniform numeric value');
        if (weightVar && weightVar !== nativeWeight) degrade('text-binding-conflict', nodePath,
          'native fontWeight binding "' + nativeWeight + '" differs from legacy stamp "' + weightVar + '" — native identity captured');
      } else degrade('text-channel-unsupported', nodePath, 'native fontWeight variable unavailable — legacy stamp not substituted');
    } else if (weightAliases !== undefined && (!Array.isArray(weightAliases) || weightAliases.length > 0)) {
      degrade('text-channel-unsupported', nodePath, 'fontWeight has no single uniform variable binding — legacy stamp not substituted');
    } else if (weightVar) text.fontWeightVar = weightVar;
    // Native line-height bindings now exist. A uniform native binding is
    // authoritative; old emitter stamps remain a fallback only when unbound.
    const lhVar = node.getSharedPluginData('ds_contracts', 'lineHeightVar');
    const lhAliases = node.boundVariables && node.boundVariables.lineHeight;
    if (Array.isArray(lhAliases) && lhAliases.length === 1 && lhAliases[0] &&
        lhAliases[0].type === 'VARIABLE_ALIAS' && typeof lhAliases[0].id === 'string' && lhAliases[0].id !== '') {
      const nativeLh = await varNameById(lhAliases[0].id, node);
      if (nativeLh) {
        text.lineHeightVar = nativeLh;
        if (lhVar && lhVar !== nativeLh) degrade('text-binding-conflict', nodePath,
          'native lineHeight binding "' + nativeLh + '" differs from legacy stamp "' + lhVar + '" — native identity captured');
      } else degrade('text-channel-unsupported', nodePath, 'native lineHeight variable unavailable — legacy stamp not substituted');
    } else if (lhAliases !== undefined && (!Array.isArray(lhAliases) || lhAliases.length > 0)) {
      degrade('text-channel-unsupported', nodePath, 'lineHeight has no single uniform variable binding — legacy stamp not substituted');
    } else if (lhVar) text.lineHeightVar = lhVar;
    const fill = await dumpPaint(node.fills, nodePath, 'fill', node);
    if (fill && fill.var) text.fillVar = fill.var;
    if (Array.isArray(node.fills) && node.fills.every(paint => paint.visible === false)) out.textFillAbsent = true;
    out.text = text;
    if (fill) out.fill = fill;
  }

  const propRefs = {};
  for (const [kind, key] of Object.entries(node.componentPropertyReferences || {})) {
    if (key) propRefs[kind] = key.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '');
  }
  if (Object.keys(propRefs).length > 0) out.propRefs = propRefs;

  // dump v1.18: a native slot's identity is its PROPERTY ID, not its name —
  // instance content is stored against the id (live probe 2d), and the whole
  // amend-survival rule turns on it. propRefs keeps the stripped display name
  // (every other reader wants that); slotKey keeps the id verbatim.
  if (node.type === 'SLOT') {
    const slotRef = (node.componentPropertyReferences || {}).slotContentId;
    if (slotRef) out.slotKey = slotRef;
  }

  if (node.type === 'INSTANCE') {
    const main = await node.getMainComponentAsync();
    if (main) {
      out.instanceOf =
        main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent.name : main.name;
      // dump v1.5: rename-safe identity — the main component's publish key
      // and its owning set's key; the session-linking resolver matches these
      // against in-scope contracts' anchors (componentSetKey first).
      if (out.selectionIdentity && out.selectionIdentity.role === 'item') {
        const owner = main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent : main;
        const id = owner.getSharedPluginData('ds_contracts', 'contractId');
        if (id) out.instanceContractId = id;
      }
      if (main.key) out.instanceKey = main.key;
      if (main.parent && main.parent.type === 'COMPONENT_SET' && main.parent.key) {
        out.instanceSetKey = main.parent.key;
      }
    }
    // dump v1.5: OBSERVED bounding box — honest geometry for child stubs
    // (dump v1 still never recurses into instance internals).
    if (typeof node.width === 'number' && typeof node.height === 'number') {
      out.bbox = { width: round2(node.width), height: round2(node.height) };
    }
    // dump v1.1: applied property values, so component refs keep fixed props.
    // dump v1.5: keys keep their "#id" suffix (the Plugin API's own spelling)
    // — a suffixed string key is a TEXT property with certainty; stripping
    // collapsed TEXT and VARIANT properties into one ambiguous shape.
    try {
      const props = {};
      const fixedSwaps = {};
      for (const [key, def] of Object.entries(node.componentProperties || {})) {
        if (def.type === 'INSTANCE_SWAP') {
          // dump v1.31 fixedSwaps: the child's own INSTANCE_SWAP property with
          // the value the HOST fixed on this nested instance (a component
          // id), resolved to the swapped-in main component's name/key. This
          // used to `continue` as "slots ride propRefs" — propRefs is THIS
          // node's binding to a HOST property, a different fact; the child's
          // configured swap vanished with no receipt (Phase 2 exam). The
          // REST twin resolves the id through the response components map.
          if (typeof def.value === 'string' && def.value !== '') {
            const swap = { id: def.value };
            try {
              const observedInstances = await dumpSwapInstances(node, key);
              if (observedInstances !== undefined) swap.observedInstances = observedInstances;
            } catch (_) {
              degrade('instance-main-unresolved', nodePath, 'INSTANCE_SWAP "' + key + '" occurrence geometry could not be read; no partial sizing evidence is retained');
            }
            try {
              const target = await figma.getNodeByIdAsync(def.value);
              if (target) {
                swap.name = target.name;
                if (typeof target.key === 'string' && target.key) swap.key = target.key;
              } else {
                degrade('instance-main-unresolved', nodePath, 'INSTANCE_SWAP "' + key + '" = ' + def.value + ' — the swapped component is not readable (getNodeByIdAsync returned null); the id is carried without a name/key (dump v1.31 fixedSwaps)');
              }
            } catch (e) {
              degrade('instance-main-unresolved', nodePath, 'INSTANCE_SWAP "' + key + '" = ' + def.value + ' — lookup threw (' + (e && e.message ? e.message : String(e)) + '); the id is carried without a name/key (dump v1.31 fixedSwaps)');
            }
            fixedSwaps[key.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '')] = swap;
          }
          continue;
        }
        props[key] = def.value;
      }
      if (Object.keys(props).length > 0) out.componentProperties = props;
      if (Object.keys(fixedSwaps).length > 0) out.fixedSwaps = fixedSwaps;
    } catch (e) {
      // componentProperties can throw on detached/broken instances — dump v1
      // fixtures shipped without this field, so absence is always tolerated.
    }
    const strokeGroup = await captureDirectStrokeGroup(node,main);
    if(strokeGroup) out.instanceStrokeGroup=strokeGroup;
    out.instanceGeometry = observeInstanceGeometry(node.id, main && main.id, node.relativeTransform, node.width, node.height);
    if (!out.instanceGeometry) delete out.instanceGeometry;
    if (!out.instanceGeometry && typeof node.rotation === 'number' && Math.abs(node.rotation) > 1e-6) {
      degrade('rotation-unsupported', nodePath, 'instance rotation has no observed local size and matrix; transform cannot be qualified');
    }
    // dump v1.10: TEXT OVERRIDES — the one channel a child component with no
    // TEXT property leaves nowhere else to land. InstanceNode.overrides is
    // Figma's OWN record of what this host changed; we filter it to
    // 'characters' and resolve each reported id against this instance's TEXT
    // descendants (the single targeted walk — names only, no styling, no
    // structure). Nothing is diffed against the main component: an entry
    // present here is an override BY FIGMA'S ACCOUNT.
    try {
      const overridden = {};
      let overriddenCount = 0;
      const rootOverrides = (node.overrides || []).filter(function (o) {
        return o && o.id === node.id;
      });
      if (Array.isArray(node.overrides) && main &&
          (rootOverrides.length === 0 || rootOverrides.length === 1 && Array.isArray(rootOverrides[0].overriddenFields))) {
        const fields = Array.from(new Set(rootOverrides[0]?.overriddenFields || [])).sort();
        const localSize = {};
        for (const dimension of ['width','height']) {
          if (fields.indexOf(dimension) >= 0 && Number.isFinite(node[dimension]) && node[dimension] >= 0) localSize[dimension] = node[dimension];
        }
        out.instanceRootOverrides = {nodeId:node.id,componentId:main.id,fields,
          ...(['HORIZONTAL','VERTICAL'].includes(main.layoutMode) && [main.paddingTop,main.paddingRight,main.paddingBottom,main.paddingLeft].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0) ? {mainPadding:[main.paddingTop,main.paddingRight,main.paddingBottom,main.paddingLeft]} : {}),
          ...(Number.isFinite(main.width) && Number.isFinite(main.height) && main.width >= 0 && main.height >= 0 ? {mainSize:{width:main.width,height:main.height}} : {}),
          ...(out.instanceKey ? {componentKey:out.instanceKey} : {}),
          ...(out.instanceSetKey ? {componentSetKey:out.instanceSetKey} : {}),
          ...(node.relativeTransform && node.relativeTransform.length===2 && node.relativeTransform.every(row=>row.length===3&&row.every(Number.isFinite)) ? {localTransform:node.relativeTransform.map(row=>[...row])} : {}),
          ...(Object.keys(localSize).length ? {localSize} : {})};
      } else if (rootOverrides.length > 1) {
        degrade('instance-root-override-ambiguous', nodePath, 'multiple root override rows — no unique root override authority captured');
      }
      // dump v1.31 hostOverrides: the SAME record, every field beyond
      // 'characters' (fills on an icon's vector, strokes, visible, …) — a
      // HOST fact on a child-owned node, named with the descendant's first
      // solid when "fills" is among them. REST twin: overrides[] against the
      // returned instance subtree. Same walk, same path spelling.
      const hostFieldsById = {};
      let hostCount = 0;
      for (const o of node.overrides || []) {
        if (o && o.id && Array.isArray(o.overriddenFields) && o.overriddenFields.indexOf('characters') >= 0) {
          overridden[o.id] = true;
          overriddenCount++;
        }
        // The instance's OWN id lists the fields the host changed on the
        // instance ROOT (boundVariables / name / targetAspectRatio on the
        // exam kit's Button icons) — those ride this node's own channels,
        // so a root entry is not an internal override (REST twin: same rule).
        if (o && o.id && o.id !== node.id && Array.isArray(o.overriddenFields)) {
          const rest = o.overriddenFields.filter(function (f) { return f !== 'characters'; });
          if (rest.length > 0) {
            hostFieldsById[o.id] = rest;
            hostCount++;
          }
        }
      }
      if (hostCount > 0 && typeof node.findAll === 'function') {
        const hostOverrides = [];
        let located = 0;
        for (const n of node.findAll(function (d) { return Object.prototype.hasOwnProperty.call(hostFieldsById, d.id); }).slice(0, 60)) {
          const seg = [];
          for (let p = n; p && p.id !== node.id; p = p.parent) seg.unshift(p.name);
          const h = { path: seg.join('/'), fields: hostFieldsById[n.id] };
          if (h.fields.includes('componentProperties') && n.type === 'INSTANCE') {
            try {
              const observed = await dumpNestedInstanceProperties(node,n);
              if (observed) h.instanceProperties = observed;
              else degrade('host-instance-properties-unavailable', nodePath, 'nested property values lack complete owner, target or selection identity');
            } catch (_) { degrade('host-instance-properties-unavailable', nodePath, 'nested property selection could not be read'); }
          }
          if (h.fields.indexOf('visible') >= 0 && typeof n.visible === 'boolean') {
            try {
              const target = await dumpSolidFillTarget(node,n,'visibility');
              if (target) h.visibilityTarget = {...target,visible:n.visible};
            } catch (_) { degrade('host-override-visibility-target-unavailable', nodePath, 'the overridden visibility owner identity could not be read'); }
          }
          if (h.fields.indexOf('fills') >= 0 && 'fills' in n && Array.isArray(n.fills)) {
            const sourceFillStack = await captureSourceFillStack(n);
            if (sourceFillStack) h.sourceFillStack = sourceFillStack;
            if (n.fills.length === 0) {
              const target = await dumpSolidFillTarget(node,n,'shape-fill');
              if (target) { h.shapeFillTarget = target; h.sourceEmptyFill = true; }
              const vectorTarget = await dumpSolidFillTarget(node,n);
              if (vectorTarget) { h.solidFillTarget = vectorTarget; h.sourceEmptyFill = true; }
            }
            const paint = await dumpPaint(n.fills, null, 'fill', n);
            if (paint) {
              h.fill = paint;
              try {
                const shapeTarget = await dumpSolidFillTarget(node,n,'shape-fill');
                if (shapeTarget) {
                  h.shapeFillTarget = shapeTarget;
                  const normal = SolidFillCapture.observeSolidFillComposition(n.fills, true);
                  if (normal) h.sourceNormalFillComposition = normal;
                  const rows = capturedVariableConsumers.get(n.id);
                  if (rows) { const captured=Object.fromEntries(Object.entries(rows).filter(([,value])=>value!==null)); if(Object.keys(captured).length)h.variableConsumers=captured; }
                }
                const textTarget = await dumpSolidFillTarget(node,n,'text-fill');
                if (textTarget) h.textFillTarget = textTarget;
                const target = await dumpSolidFillTarget(node,n);
                if (target) {
                  h.solidFillTarget = target;
                  if (Array.isArray(n.strokes) && n.strokes.length === 0) h.emptyStrokeTarget = target;
                  const normal = SolidFillCapture.observeSolidFillComposition(n.fills, true);
                  if (normal) h.sourceNormalFillComposition = normal;
                  const rows = capturedVariableConsumers.get(n.id);
                  if (rows) {
                    const captured = Object.fromEntries(Object.entries(rows).filter(([, value]) => value !== null));
                    if (Object.keys(captured).length) h.variableConsumers = captured;
                  }
                }
              } catch (_) {
                degrade('host-paint-target-unavailable', nodePath, 'the overridden vector main identity could not be read — no paint target inferred');
              }
            }
          }
          if (h.fields.indexOf('strokes') >= 0 && Array.isArray(n.strokes)) {
            const paint = await dumpPaint(n.strokes, null, 'stroke', n);
            if (paint) {
              h.stroke = paint;
              try {
                const target = await dumpSolidFillTarget(node,n,'stroke');
                if (target) {
                  h.solidStrokeTarget = target;
                  if (Number.isFinite(n.strokeWeight) && n.strokeWeight > 0) h.strokeWeight = n.strokeWeight;
                  const normal = SolidFillCapture.observeSolidFillComposition(n.strokes,true);
                  if (normal) h.sourceNormalStrokeComposition = normal;
                  try { h.vectorStrokeGeometry = dumpHostVectorStrokeGeometry(n,target); }
                  catch (error) { degrade('host-vector-stroke-geometry-unavailable',nodePath,String(error.message||error)); }
                }
              }
              catch (_) { degrade('host-paint-target-unavailable', nodePath, 'the overridden stroke main identity could not be read'); }
            }
          }
          if (h.fields.indexOf('strokeWeight') >= 0 && Number.isFinite(n.strokeWeight) && n.strokeWeight > 0) h.strokeWeight = n.strokeWeight;
          const consumers = capturedVariableConsumers.get(n.id);
          if (consumers) {
            const captured = Object.fromEntries(Object.entries(consumers).filter(([,value])=>value!==null));
            if (Object.keys(captured).length) h.variableConsumers = captured;
          }
          hostOverrides.push(h);
          located++;
        }
        if (hostOverrides.length > 0) out.hostOverrides = hostOverrides;
        if (located < hostCount) {
          degrade('host-override-unlocated', nodePath, (hostCount - located) + ' of ' + hostCount + ' host override(s) reported by InstanceNode.overrides could not be matched to a descendant of this instance (hidden branch, or past the 60-node walk cap) — not captured (dump v1.31)');
        }
      }
      if (overriddenCount > 0 && typeof node.findAll === 'function') {
        const textOverrides = {};
        const textOverrideTargets = {};
        let located = 0;
        for (const t of node.findAll(function (n) { return n.type === 'TEXT'; }).slice(0, 60)) {
          if (!overridden[t.id]) continue;
          const seg = [];
          for (let p = t; p && p.id !== node.id; p = p.parent) seg.unshift(p.name);
          // A duplicate name path is ambiguous — the LAST writer would win
          // silently, so the whole path is refused by name instead.
          if (Object.prototype.hasOwnProperty.call(textOverrides, seg.join('/'))) {
            degrade('text-override-ambiguous-path', nodePath, 'two text descendants of this instance share the name path "' + seg.join('/') + '" — both character overrides refused (a name path must identify one node)');
            textOverrides[seg.join('/')] = null;
            delete textOverrideTargets[seg.join('/')];
            located++;
            continue;
          }
          textOverrides[seg.join('/')] = t.characters;
          const target = await dumpSolidFillTarget(node, t, 'text-characters');
          if (target) textOverrideTargets[seg.join('/')] = target;
          located++;
        }
        for (const k of Object.keys(textOverrides)) if (textOverrides[k] === null) delete textOverrides[k];
        if (Object.keys(textOverrides).length > 0) out.textOverrides = textOverrides;
        if (Object.keys(textOverrideTargets).length > 0) out.textOverrideTargets = textOverrideTargets;
        if (located < overriddenCount) {
          degrade('text-override-unlocated', nodePath, (overriddenCount - located) + ' of ' + overriddenCount + ' character override(s) reported by InstanceNode.overrides could not be matched to a TEXT descendant of this instance (hidden branch, or past the 60-node walk cap) — not captured');
        }
      }
    } catch (e) {
      degrade('text-override-unreadable', nodePath, 'InstanceNode.overrides threw — per-instance character overrides not captured for this instance (the child renders its own default characters)');
    }
  }

  if (node.type === 'INSTANCE') {
    // Capture the current usage completely before proposing a shared drawing.
    // A refusal leaves the instance API unknown; another usage is never substituted.
    if (out.propRefs?.mainComponent === undefined) {
      const captured = await captureNativeInstanceVectorInput(node);
      if (captured.status === 'captured') {
        let projectionRefusal;
        const drawing = observeInstanceVector(captured.root, new Map(captured.components), reason => { projectionRefusal = reason; });
        if (drawing) {
          const nativeVector = await figma.getNodeByIdAsync(drawing.vector.id);
          const paint = nativeVector && await dumpPaint(nativeVector.fills, nodePath + '/[observed vector]', 'fill', nativeVector);
          if (paint) {
            out.instanceVectorContent = {source:drawing.source,shape:drawing.shape,paint};
            out.bbox = {width:captured.root.size.x,height:captured.root.size.y};
            nativeInstanceVisibility.push({nodeId:node.id,ancestry:captured.ancestry,effectiveVisible:captured.effectiveVisible});
          }
        } else degrade('instance-vector-content-unobserved', nodePath, projectionRefusal || 'captured usage has no qualified vector projection');
      } else degrade('instance-vector-content-unobserved', nodePath, captured.reason || captured.status);
    }
  }

  if (captureChildren && 'children' in node && node.type !== 'INSTANCE') {
    out.children = [];
    for (const child of node.children) out.children.push(await dumpNode(child, nodePath + '/' + child.name, node));
  }
  const consumerRows = capturedVariableConsumers.get(node.id);
  if (consumerRows) {
    const captured = Object.fromEntries(Object.entries(consumerRows).filter(([, value]) => value !== null));
    if (Object.keys(captured).length) out.variableConsumers = captured;
  }
  return out;
}

// --- CALLER OCCURRENCE OBSERVATION (start) ---------------------------------
// Capture usage facts only. No tree difference, missing override, SLOT stamp or
// opaque property value establishes caller/default/empty assignment here.
async function dumpCallerOccurrences(roots) {
  const refuse = (code, detail) => { throw Error('CALLER_OCCURRENCE_' + code + ': ' + detail); };
  if (typeof figma.fileKey !== 'string' || !figma.fileKey) refuse('FILE_KEY_REQUIRED', 'native source file identity is unavailable');
  const seen = new Set(), mains = new Map(), mainSlots = new Map();
  let inspected = 0, rawItems = 0;
  const record = value => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype=Object.getPrototypeOf(value);
    return prototype===null || Object.getPrototypeOf(prototype)===null && Object.hasOwn(prototype,'constructor') && prototype.constructor.name==='Object';
  };
  const raw = (value, depth = 0) => {
    if (++rawItems > DEPENDENCY_NODE_CAP * 20 || depth > 256) refuse('RAW_WITNESS_CAP', 'native property witness exceeds the bounded reader');
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (Array.isArray(value)) {
      if (Array.from({length:value.length}, (_, i) => Object.hasOwn(value, i)).some(v => !v)) refuse('RAW_WITNESS_SPARSE', 'native witness array has an omitted member');
      if (Reflect.ownKeys(value).some(key=>typeof key!=='string' || key!=='length' && (!/^(0|[1-9]\d*)$/.test(key) || !Number.isSafeInteger(Number(key)) || Number(key)>=value.length))) refuse('RAW_WITNESS_UNSUPPORTED','array has an unsupported member');
      return value.map((v,i) => {
        const descriptor=Object.getOwnPropertyDescriptor(value,String(i));
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor,'value')) refuse('RAW_WITNESS_UNSUPPORTED','array member is not an observed data value');
        return raw(v, depth + 1);
      });
    }
    if (!record(value)) refuse('RAW_WITNESS_UNSUPPORTED', 'native witness contains an opaque object or non-JSON value');
    return Object.fromEntries(Reflect.ownKeys(value).map(key => {
      const descriptor=Object.getOwnPropertyDescriptor(value,key);
      if (typeof key!=='string' || !descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor,'value')) refuse('RAW_WITNESS_UNSUPPORTED','native witness has a symbol, hidden or accessor member');
      return [key,raw(descriptor.value,depth+1)];
    }));
  };
  const identity = main => {
    if (!main || main.type !== 'COMPONENT' || typeof main.id !== 'string' || !main.id || typeof main.key !== 'string' || !main.key)
      refuse('MAIN_IDENTITY_REQUIRED', 'INSTANCE must resolve an actual readable COMPONENT ID and key');
    const owner = main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent : main;
    if (owner.type==='COMPONENT_SET' && (!Array.isArray(owner.children) ||
      Array.from({length:owner.children.length},(_,i)=>Object.hasOwn(owner.children,i)).some(v=>!v) ||
      owner.children.some(child=>!child || child.type!=='COMPONENT' || child.parent!==owner) ||
      new Set(owner.children.map(child=>child.id)).size!==owner.children.length ||
      owner.children.filter(child=>child.id===main.id).length!==1 || !owner.children.includes(main)))
      refuse('OWNER_MEMBERSHIP_DISAGREEMENT',main.id);
    if (typeof owner.id !== 'string' || !owner.id || typeof owner.key !== 'string' || !owner.key) refuse('OWNER_IDENTITY_REQUIRED', main.id);
    return {componentId:main.id,componentKey:main.key,ownerId:owner.id,ownerType:owner.type,ownerKey:owner.key};
  };
  const slots = (root, label) => {
    const result = new Map(), localIds = new Set(), pending = [{node:root,parent:root.parent,depth:0}];
    while (pending.length) {
      const {node,parent,depth} = pending.pop();
      if (++inspected > DEPENDENCY_NODE_CAP || depth > 256) refuse('NODE_CAP', 'complete usage/main SLOT observation exceeds the bounded reader');
      if (!node || !node.id || localIds.has(node.id)) refuse('TOPOLOGY_AMBIGUOUS', label);
      if (node.parent!==parent) refuse('DECLARATION_PARENT_DISAGREEMENT',label+' / '+node.id);
      localIds.add(node.id);
      if (node.type === 'SLOT') {
        const key = node.componentPropertyReferences && node.componentPropertyReferences.slotContentId;
        if (typeof key !== 'string' || !key || result.has(key)) refuse('SLOT_BINDING_AMBIGUOUS', label + ' / ' + node.id);
        result.set(key,node);
      }
      if (node !== root && node.type === 'INSTANCE') continue;
      if ('children' in node) {
        if (!Array.isArray(node.children) || Array.from({length:node.children.length},(_,i)=>Object.hasOwn(node.children,i)).some(v=>!v)) refuse('CHILDREN_INCOMPLETE', label);
        for (let i=node.children.length-1;i>=0;i--) pending.push({node:node.children[i],parent:node,depth:depth+1});
      }
    }
    return result;
  };
  const capture = async (node, path, parent, dependencies, depth = 0) => {
    if (++inspected > DEPENDENCY_NODE_CAP || depth > 256) refuse('NODE_CAP', 'complete observed usage exceeds the bounded reader');
    if (!node || typeof node.id !== 'string' || !node.id || seen.has(node.id)) refuse('TOPOLOGY_AMBIGUOUS', path);
    if (parent && node.parent !== parent) refuse('PARENT_DISAGREEMENT', path);
    seen.add(node.id);
    const out = await dumpNode(node,path,parent,false);
    if (node.type === 'INSTANCE') {
      let main;
      try { main = await node.getMainComponentAsync(); }
      catch (e) { refuse('MAIN_UNREADABLE', path + ': ' + String(e && e.message || e)); }
      const observed = identity(main), prior = mains.get(main.id);
      if (prior && (JSON.stringify(prior.identity) !== JSON.stringify(observed))) refuse('MAIN_CHANGED', path);
      if (out.instanceGeometry && out.instanceGeometry.componentId !== main.id || out.instanceKey && out.instanceKey !== main.key || out.instanceSetKey && out.instanceSetKey !== observed.ownerKey) refuse('MAIN_CHANGED', path);
      mains.set(main.id,{node:main,identity:observed});dependencies.set(main.id,observed);
      const owner = main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent : main;
      let definitions, properties, overrides;
      try { definitions = raw(owner.componentPropertyDefinitions);properties = raw(node.componentProperties);overrides = raw(node.overrides); }
      catch (e) { refuse('NATIVE_WITNESS_UNREADABLE', path + ': ' + String(e && e.message || e)); }
      if (!record(definitions) || !record(properties) || !Array.isArray(overrides)) refuse('NATIVE_WITNESS_INCOMPLETE', path);
      for (const [propertyId, property] of Object.entries(properties)) if (property && property.type === 'INSTANCE_SWAP') {
        if (typeof property.value !== 'string' || !property.value) refuse('SWAP_IDENTITY_REQUIRED',path+' / '+propertyId);
        let selected;
        try { selected=await figma.getNodeByIdAsync(property.value); }
        catch (e) { refuse('SWAP_UNREADABLE',path+' / '+propertyId+': '+String(e && e.message || e)); }
        const swapIdentity=identity(selected),previous=mains.get(selected.id);
        if (previous && JSON.stringify(previous.identity)!==JSON.stringify(swapIdentity)) refuse('MAIN_CHANGED',path+' / '+propertyId);
        mains.set(selected.id,{node:selected,identity:swapIdentity});dependencies.set(selected.id,swapIdentity);
      }
      let declared = mainSlots.get(main.id);
      if (!declared) { declared = slots(main,path+' / main');mainSlots.set(main.id,declared); }
      const current = slots(node,path), propertyIds = Object.entries(definitions).filter(([,v])=>v && v.type==='SLOT').map(([key])=>key);
      if (propertyIds.length !== declared.size || declared.size !== current.size || propertyIds.some(key=>!declared.has(key)||!current.has(key))) refuse('SLOT_INVENTORY_DISAGREEMENT', path);
      const inventory = propertyIds.map(propertyId => {
        const sourceSlot = declared.get(propertyId), usageSlot = current.get(propertyId);
        const property = properties[propertyId];
        if (!property || property.type !== 'SLOT') refuse('SLOT_PROPERTY_DISAGREEMENT', path + ' / ' + propertyId);
        degrade('caller-slot-assignment-disposition-unobserved',path+' / '+propertyId,'native SLOT relationship is observed; caller-supplied, inherited-default and explicitly-empty assignment are not established');
        return {propertyId,mainSlotNodeId:sourceSlot.id,occurrenceSlotNodeId:usageSlot.id,
          mainChildNodeIds:sourceSlot.children.map(c=>c.id),occurrenceChildNodeIds:usageSlot.children.map(c=>c.id),
          ...(sourceSlot.limitViolations!==undefined?{mainLimitViolations:raw(sourceSlot.limitViolations)}:{}),
          ...(usageSlot.limitViolations!==undefined?{occurrenceLimitViolations:raw(usageSlot.limitViolations)}:{}),
          assignmentDisposition:{status:'unsupported',code:'caller-slot-assignment-disposition-unobserved'}};
      });
      out.instanceSlotObservation = {instanceId:node.id,mainComponentId:main.id,mainComponentKey:main.key,
        ownerId:observed.ownerId,ownerType:observed.ownerType,ownerKey:observed.ownerKey,
        componentProperties:properties,overrides,propertyDefinitions:definitions,slots:inventory};
    }
    if ('children' in node) {
      if (!Array.isArray(node.children) || Array.from({length:node.children.length},(_,i)=>Object.hasOwn(node.children,i)).some(v=>!v)) refuse('CHILDREN_INCOMPLETE',path);
      out.children=[];
      for (const child of node.children) out.children.push(await capture(child,path+'/'+child.name,node,dependencies,depth+1));
    }
    return out;
  };
  const captured=[];
  for (const root of roots) {
    if (!root || !['FRAME','GROUP','INSTANCE'].includes(root.type)) refuse('ROOT_TYPE_UNSUPPORTED','select an actual native FRAME, GROUP or INSTANCE');
    const ancestry=[], ancestors=new Set();let parent=root.parent;
    while (parent) {
      if (ancestors.has(parent.id) || ancestry.length >= 256) refuse('ANCESTRY_AMBIGUOUS',root.id);
      ancestors.add(parent.id);ancestry.push({nodeId:parent.id,type:parent.type,
        ...(typeof parent.visible==='boolean'?{visible:parent.visible}:{}),
        ...(parent.explicitVariableModes!==undefined?{explicitVariableModes:raw(parent.explicitVariableModes)}:{}),
        ...(parent.resolvedVariableModes!==undefined?{resolvedVariableModes:raw(parent.resolvedVariableModes)}:{})});
      parent=parent.parent;
    }
    const dependencies=new Map(),tree=await capture(root,'occurrence:'+root.id,root.parent,dependencies);
    captured.push({source:{fileKey:figma.fileKey,nodeId:root.id,type:root.type},ancestry,root:tree,
      requiredMains:[...dependencies.values()],lowering:{status:'unsupported',code:'caller-occurrence-lowering-unimplemented'}});
    degrade('caller-occurrence-lowering-unimplemented','occurrence:'+root.id,'complete observed tree is preserved; occurrence lowering and independently authenticated assignment remain required');
  }
  return {roots:captured,mains:[...mains.values()].map(v=>v.node)};
}
// --- CALLER OCCURRENCE OBSERVATION (end) -----------------------------------

// dump v1.5: set-level INSTANCE_SWAP preferredValues (component keys →
// slot `accepts` downstream) and BOOLEAN property defaults (the one
// property default the variants alone cannot recover — visibility-bound
// boolean props). Definitions can throw on broken sets — tolerated, the
// channels are additive.
function dumpPropertyDefinitions(node) {
  const out = { propertyDefinitions: {}, swapPreferredValues: {}, boolDefaults: {}, slotDescriptions: {} };
  try {
    for (const [propName, def] of Object.entries(node.componentPropertyDefinitions || {})) {
      const name = propName.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '');
      const captured = { type: def.type, defaultValue: def.defaultValue };
      if (def.type === 'VARIANT' && Array.isArray(def.variantOptions)) {
        captured.variantOptions = def.variantOptions.map(String);
      }
      if ((def.type === 'INSTANCE_SWAP' || def.type === 'SLOT') && Array.isArray(def.preferredValues) && def.preferredValues.length > 0) {
        captured.preferredValues = def.preferredValues.map((v) => ({ type: v.type, key: v.key }));
      }
      if (def.type === 'SLOT') {
        if (typeof def.description === 'string') captured.description = def.description;
        if (def.slotSettings && typeof def.slotSettings === 'object') captured.slotSettings = def.slotSettings;
      }
      out.propertyDefinitions[propName] = captured;
      // dump v1.18: SLOT joins INSTANCE_SWAP on the `accepts` channel. Native
      // slots carry preferredValues on a SLOT definition, and a reader that
      // only looked at INSTANCE_SWAP would report "accepts not captured" for
      // every slot the current emitter writes — a silent downgrade dressed as
      // a declared limit.
      if ((def.type === 'INSTANCE_SWAP' || def.type === 'SLOT') && Array.isArray(def.preferredValues) && def.preferredValues.length > 0) {
        out.swapPreferredValues[name] = def.preferredValues.map((v) => ({ type: v.type, key: v.key }));
      }
      if (def.type === 'SLOT' && typeof def.description === 'string' && def.description !== '') {
        out.slotDescriptions[name] = def.description;
      }
      if (def.type === 'BOOLEAN' && typeof def.defaultValue === 'boolean') {
        out.boolDefaults[name] = def.defaultValue;
      }
    }
  } catch (e) {
    // componentPropertyDefinitions throws on some non-set components —
    // absence of the channels means not captured, a declared limit.
  }
  return out;
}

// Private component names beginning with _ remain component identities.
// Only actual metadata slots, unsafe object keys and integer-order keys collide.
function invalidDumpSetName(name) {
  return ['_provenance', '_variables', '_tokenLineage', '_degradations', '_imageAssets', '_occurrences', '__proto__', 'constructor', 'prototype'].includes(name) || /^(0|[1-9]\d*)$/.test(name);
}

const nativeInstanceVisibility = [];
const dumps = {
  _provenance: {
    fileKey: figma.fileKey || null,
    extractedAt: new Date().toISOString().slice(0, 10),
    note: 'Node-tree dump (extract/figma/dump.plugin.js, dump v1.31) for design→contract proposal.',
    dumpVersion: '1.84',
  },
};
dumps._degradations = degradations;
dumps._variables = capturedVariables;
// R8 scope (see TARGET_SETS): a non-empty list selects by name; an empty list
// selects the current selection's sets when there is one, else every set.
const selectedSetIds = new Set();
const selectedOccurrences = new Map();
if (TARGET_SET_IDS.length && (TARGET_SETS.length || TARGET_OCCURRENCES.length)) throw Error('CAPTURE_SCOPE_AMBIGUOUS: use component IDs or names, not both');
for (const id of TARGET_SET_IDS) {
  const node = await figma.getNodeByIdAsync(id);
  if (!node || node.remote || selectedSetIds.has(id) || !['COMPONENT_SET', 'COMPONENT'].includes(node.type) || (node.type === 'COMPONENT' && node.parent?.type === 'COMPONENT_SET')) throw Error('CAPTURE_SET_ID_INVALID: ' + id);
  selectedSetIds.add(id);
}
if (TARGET_OCCURRENCES.length && TARGET_SETS.length) throw Error('CALLER_OCCURRENCE_SCOPE_AMBIGUOUS: component names and occurrence IDs cannot both be requested');
for (const id of TARGET_OCCURRENCES) {
  const node=await figma.getNodeByIdAsync(id);
  if (!node || !['FRAME','GROUP','INSTANCE'].includes(node.type) || selectedOccurrences.has(id)) throw Error('CALLER_OCCURRENCE_REQUEST_UNREADABLE: '+id);
  selectedOccurrences.set(id,node);
}
if (TARGET_SET_IDS.length === 0 && TARGET_SETS.length === 0 && TARGET_OCCURRENCES.length === 0) {
  try {
    for (const sel of (figma.currentPage && figma.currentPage.selection) || []) {
      if (['FRAME','GROUP','INSTANCE'].includes(sel.type)) selectedOccurrences.set(sel.id,sel);
      else if (sel.type === 'COMPONENT_SET') selectedSetIds.add(sel.id);
      else if (sel.type === 'COMPONENT') selectedSetIds.add(sel.parent && sel.parent.type === 'COMPONENT_SET' ? sel.parent.id : sel.id);
    }
  } catch (e) { /* no selection surface on this bridge — every set */ }
}
const scope = selectedOccurrences.size > 0 ? 'occurrences' : TARGET_SETS.length > 0 ? 'TARGET_SETS' : selectedSetIds.size > 0 ? 'selection' : 'every set';
const seenNames = [];
const localSets = [];
for (const page of figma.root.children) {
  for (const node of page.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })) {
    if (node.type === 'COMPONENT' && node.parent && node.parent.type === 'COMPONENT_SET') continue;
    seenNames.push(node.name);
    localSets.push(node);
  }
}
const capturedNames = new Map();
const captureName = node => capturedNames.get(node.id) || node.name;
const remoteMainSnapshots = new Map();
const detachedMainSnapshots = new Map();
let captureSets = localSets.filter((node) =>
  TARGET_SETS.length > 0 ? TARGET_SETS.includes(node.name) :
    scope === 'selection' || scope === 'occurrences' ? selectedSetIds.has(node.id) : node.name !== 'Slot');
const observedOccurrences = selectedOccurrences.size ? await dumpCallerOccurrences([...selectedOccurrences.values()]) : null;
if (TARGET_SET_IDS.some(id => !captureSets.some(node => node.id === id))) throw Error('CAPTURE_SET_ID_INVALID: target is not in this file');
if (INCLUDE_DEPENDENCIES || observedOccurrences) {
  const refuse = (reason, detail) => { throw new Error('DEPENDENCY_CAPTURE_' + reason + ': ' + detail); };
  const byId = new Map(localSets.map((node) => [node.id, node]));
  const chosen = new Map();
  const names = new Map();
  const sameKeyRemoteNames = new Set();
  const edges = new Map();
  const origins = new Map();
  const requestedIds = new Set(captureSets.map((node) => node.id));
  let visited = 0;
  const describe = (node) => ({ nodeId: node.id, name: captureName(node), type: node.type,
    ...(capturedNames.has(node.id) ? {sourceName:node.name} : {}),
    ...(detachedMainSnapshots.has(node.id) ? {detachedSnapshot:detachedMainSnapshots.get(node.id)} : {}),
    ...(remoteMainSnapshots.has(node.id) ? {remoteSnapshot:remoteMainSnapshots.get(node.id)} : {}) });
  const add = (node, round, from) => {
    if (invalidDumpSetName(node.name)) {
      refuse('SET_NAME', JSON.stringify(node.name) + ' cannot be represented as a dump set key. Rename the component and retry.');
    }
    if (names.has(node.name) && names.get(node.name) !== node.id) {
      const prior = chosen.get(names.get(node.name));
      const sameRemoteKey = prior && prior.remote && node.remote && typeof node.key === 'string' && node.key.length > 0 && prior.key === node.key;
      if (sameRemoteKey && remoteMainSnapshots.get(prior.id)?.kind === 'remote-main-snapshot' && remoteMainSnapshots.get(node.id)?.kind === 'remote-main-snapshot') sameKeyRemoteNames.add(node.name);
      else refuse('AMBIGUOUS_NAME', JSON.stringify(node.name) + ' names multiple captured components (' + prior.id + ', ' + node.id + '). Use distinct component names and retry.');
    }
    names.set(node.name, node.id);
    if (!chosen.has(node.id)) {
      if (!requestedIds.has(node.id) && chosen.size - requestedIds.size >= DEPENDENCY_SET_CAP) {
        refuse('SET_CAP', 'More than ' + DEPENDENCY_SET_CAP + ' local dependencies. Narrow the component family.');
      }
      chosen.set(node.id, node);
      edges.set(node.id, new Set());
      origins.set(node.id, { round, referencedBy: new Set() });
    }
    if (from) origins.get(node.id).referencedBy.add(from.id);
  };
  for (const node of captureSets) add(node, 0, null);
  if (observedOccurrences) for (const main of observedOccurrences.mains) {
    const target=main.parent && main.parent.type==='COMPONENT_SET'?main.parent:main;
    if (main.remote || target.remote) remoteMainSnapshots.set(target.id,target===main?captureRemoteMainSnapshot(main,figma.fileKey):captureRemoteSetSnapshot(target,figma.fileKey));
    else if (!byId.has(target.id)) {
      if (target!==main || main.parent!==null) refuse('MAIN_UNREADABLE','occurrence main '+main.id+' is outside the readable local file');
      detachedMainSnapshots.set(target.id,await captureDetachedMainSnapshot(main,figma.fileKey,id=>figma.getNodeByIdAsync(id)));
    }
    add(target,0,null);
  }
  // Map iteration includes later additions, giving a deterministic breadth-first
  // walk. IDs, never names, decide which main owns an observed instance.
  for (const owner of chosen.values()) {
    const follow = async (main, path) => {
      if (!main) refuse('MAIN_UNREADABLE', path + ' has no readable main component.');
      if (main.type !== 'COMPONENT') refuse('NOT_COMPONENT', path + ' does not reference a component.');
      const target = main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent : main;
      if (main.remote || target.remote) {
        remoteMainSnapshots.set(target.id,target === main ? captureRemoteMainSnapshot(main,figma.fileKey) : captureRemoteSetSnapshot(target,figma.fileKey));
      } else if (!byId.has(target.id)) {
        if (target !== main || main.parent !== null) refuse('MAIN_UNREADABLE', path + ' references a main outside the readable local file.');
        detachedMainSnapshots.set(target.id, await captureDetachedMainSnapshot(main, figma.fileKey, id => figma.getNodeByIdAsync(id)));
      }
      add(target, origins.get(owner.id).round + 1, owner);
      edges.get(owner.id).add(target.id);
    };
    const pending = [owner];
    while (pending.length) {
      const node = pending.pop();
      if (++visited > DEPENDENCY_NODE_CAP) refuse('NODE_CAP', 'More than ' + DEPENDENCY_NODE_CAP + ' nodes visited. Narrow the component family.');
      const path = owner.name + ' / ' + node.name + ' (' + node.id + ')';
      if (node.type === 'INSTANCE') {
        let main;
        try { main = await node.getMainComponentAsync(); }
        catch (e) { refuse('MAIN_UNREADABLE', path + ': ' + String(e && e.message || e)); }
        await follow(main, path);
        let props;
        try { props = node.componentProperties || {}; }
        catch (e) { refuse('PROPERTIES_UNREADABLE', path + ': ' + String(e && e.message || e)); }
        for (const [key, def] of Object.entries(props)) {
          if (def.type !== 'INSTANCE_SWAP' || typeof def.value !== 'string' || !def.value) continue;
          let swapped;
          try { swapped = await figma.getNodeByIdAsync(def.value); }
          catch (e) { refuse('MAIN_UNREADABLE', path + ' / ' + key + ': ' + String(e && e.message || e)); }
          await follow(swapped, path + ' / ' + key);
        }
        // Nested instances can select a different main from the library default
        // without exposing that swap on this outer instance. Capture their real
        // dependencies too. This inventory does not authorize applying overrides;
        // the normal reader and proposer still require their own source witnesses.
      }
      if (node.children) for (let i = node.children.length - 1; i >= 0; i--) pending.push(node.children[i]);
    }
  }
  // Preserve distinct remote snapshots without changing their source nodes.
  const occupiedNames = new Set([...chosen.values()].map(node=>node.name));
  for (const node of chosen.values()) if (sameKeyRemoteNames.has(node.name)) {
    const name=node.name+' [captured '+node.id+']';
    if (occupiedNames.has(name) || invalidDumpSetName(name)) refuse('AMBIGUOUS_NAME', 'Capture-local name collision: '+name);
    occupiedNames.add(name);capturedNames.set(node.id,name);
  }
  const active = new Set(), complete = new Set(), dependencyFirst = [];
  const checkCycle = (id) => {
    if (active.has(id)) refuse('CYCLE', 'Circular main-component references include ' + chosen.get(id).name + '.');
    if (complete.has(id)) return;
    active.add(id);
    for (const next of edges.get(id)) checkCycle(next);
    active.delete(id);
    complete.add(id);
    dependencyFirst.push(chosen.get(id));
  };
  for (const id of chosen.keys()) checkCycle(id);
  dumps._provenance.closure = {
    rule: 'follow-instances', cap: DEPENDENCY_SET_CAP,
    requested: captureSets.map(describe),
    pulled: [...chosen.values()].filter((node) => !requestedIds.has(node.id)).map((node) => ({
      ...describe(node), round: origins.get(node.id).round,
      referencedBy: [...origins.get(node.id).referencedBy].map(id=>captureName(chosen.get(id))).sort(),
    })),
    unresolved: [], cycles: [],
  };
  // The batch proposer registers each captured child before reading its host.
  // requested retains the user's parent identity independently of this order.
  captureSets = dependencyFirst;
}
for (const node of captureSets) {
    const capturedName=captureName(node);
    if (invalidDumpSetName(node.name)) throw new Error('DUMP_CAPTURE_SET_NAME: ' + JSON.stringify(node.name) + ' collides with dump metadata, object keys or integer ordering.');
    if (Object.prototype.hasOwnProperty.call(dumps, capturedName)) throw new Error('DUMP_CAPTURE_AMBIGUOUS_NAME: ' + JSON.stringify(node.name) + ' names multiple captured components.');
    const variants = [];
    if (node.type === 'COMPONENT_SET') {
      for (const variant of node.children) variants.push(await dumpNode(variant, capturedName + ':' + variant.name, node));
    } else {
      variants.push(await dumpNode(node, capturedName + ':' + node.name));
    }
    const defs = dumpPropertyDefinitions(node);
    dumps[capturedName] = {
      setName: capturedName,
      ...(capturedNames.has(node.id) ? {captureAlias:{sourceName:node.name,nodeId:node.id}} : {}),
      ...(detachedMainSnapshots.has(node.id) ? {detachedSnapshot:detachedMainSnapshots.get(node.id)} : {}),
    ...(remoteMainSnapshots.has(node.id) ? {remoteSnapshot:remoteMainSnapshots.get(node.id)} : {}),
      // dump v1.32: the set's own description + documentation links — the
      // designer's words and pointers, carried so propose can keep them
      // (REST reads the same two fields off the response metadata).
      ...(function () {
        const out = {};
        if (typeof node.description === 'string' && node.description.trim() !== '') out.description = node.description;
        const links = (node.documentationLinks || [])
          .filter(function (l) { return l && typeof l.uri === 'string' && l.uri !== ''; })
          .map(function (l) { return { uri: l.uri }; });
        if (links.length > 0) out.documentationLinks = links;
        return out;
      })(),
      // dump v1.21: the emitter's DECLARED sparse State matrix. A previews set
      // draws Cartesian(axes)×{Default} PLUS one row per state per primary
      // value, so holding it to a full Cartesian refused sets this repo drew
      // itself (Badge 24 vs 36, Button 45 vs 125). Carried verbatim; the
      // reader validates it against the axes and IGNORES a marker that does
      // not agree, so this can never widen what counts as exact.
      // dump v1.24: the contract's declared semantics. Figma draws no element,
      // role or ARIA, so without this the reader guesses from a name/axis
      // table — and a guess can be WRONG, not merely absent (a hover/active
      // axis made Badge's <span> read as a <button>).
      // dump v1.25: Figma property name -> the contract's prop name. The
      // canvas carries only the design-facing spelling, so the reader had to
      // canonicalise it and `children` came back as `content`.
      // dump v1.26: the contract id this pipeline stamped. Without it the
      // reader slugs the drawn set name and a set named "Alert (flowbite.alert)"
      // comes back as `ds.alert-flowbite-alert` instead of `flowbite.alert`.
      // dump v1.27: prototype CHANGE_TO wiring is named as a degradation
      // (see dumpNode); no extra set-level field.
      // dump v1.28: the emit specHash this pipeline stamped. Without it a
      // live dump cannot say whether the set matches the current engine, and
      // the amend loop has to Console-inspect hashes by hand.
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'contractId');
        if (typeof raw === 'string' && raw) return { contractId: raw };
        return {};
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'specHash');
        if (typeof raw === 'string' && raw) return { specHash: raw };
        return {};
      })(),
      // dump v1.29: the authored contract version this pipeline stamped.
      // Without it propose invents 0.1.0 even when the SET caption says v0.2.0.
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'version');
        if (typeof raw === 'string' && raw) return { version: raw };
        return {};
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'propNames');
        if (!raw) return {};
        try { return { propNames: JSON.parse(raw) }; } catch (e) { return {}; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'unsetVariantAxes');
        if (!raw) return {};
        try { return { unsetVariantAxes: JSON.parse(raw) }; } catch (e) { return { unsetVariantAxes: raw }; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'drawnVariants');
        if (!raw) return {};
        try { return { drawnVariants: JSON.parse(raw) }; } catch (e) { return { drawnVariants: raw }; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'rootSlot');
        if (!raw) return {};
        try { return { rootSlot: JSON.parse(raw) }; } catch (e) { return { rootSlot: raw }; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'selectionApi');
        if (!raw) return {};
        try { return { selectionApi: JSON.parse(raw) }; } catch (_) { return { selectionApi: raw }; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'codeValueAxes');
        if (!raw) return {};
        try { return { codeValueAxes: JSON.parse(raw) }; } catch (e) { return { codeValueAxes: raw }; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'semantics');
        if (!raw) return {};
        try { return { semantics: JSON.parse(raw) }; } catch (e) { return { semantics: raw }; }
      })(),
      ...(function () {
        const raw = node.getSharedPluginData('ds_contracts', 'statePreviewAxis');
        if (!raw) return {};
        try { return { statePreviewAxis: JSON.parse(raw) }; } catch (e) { return {}; }
      })(),
      type: node.type,
      nodeId: node.id,
      key: node.key,
      variants,
    };
    if (dumps[capturedName].rootSlot && dumps[capturedName].rootSlot.textTemplate === 1) {
      try {
        const graph = await readTemplateVariableGraph(node);
        if (graph) dumps[capturedName].templateVariableGraph = graph;
      } catch (e) {
        degrade('template-variable-graph-unavailable', node.name,
          'complete raw graph not captured (' + (e && e.message ? e.message : String(e)) + ')');
      }
    }
    if (Object.keys(defs.propertyDefinitions).length > 0) dumps[capturedName].propertyDefinitions = defs.propertyDefinitions;
    if (Object.keys(defs.swapPreferredValues).length > 0) dumps[capturedName].swapPreferredValues = defs.swapPreferredValues;
    if (Object.keys(defs.boolDefaults).length > 0) dumps[capturedName].boolDefaults = defs.boolDefaults;
    if (Object.keys(defs.slotDescriptions).length > 0) dumps[capturedName].slotDescriptions = defs.slotDescriptions;
}
// R8: the dump says WHAT it dumped, and a named set that is not in the file is
// a refusal — never a quiet `{}` that propose reads as "no sets".
const dumpedSets = captureSets.map(captureName);
if (TARGET_SETS.length > 0) {
  const missing = TARGET_SETS.filter((name) => !captureSets.some(node=>node.name===name));
  if (missing.length > 0) {
    const available = seenNames.slice(0, 40).map((n) => JSON.stringify(n)).join(', ') + (seenNames.length > 40 ? ', +' + (seenNames.length - 40) + ' more' : '');
    throw new Error(
      'dump refused: TARGET_SETS names ' + missing.length + ' set(s) not found on any page of this file: ' +
        missing.map((n) => JSON.stringify(n)).join(', ') +
        ' — ' + (seenNames.length > 0 ? 'sets in this file: ' + available : 'this file has no COMPONENT_SET / COMPONENT at all') +
        ' (dump v1.30; an empty TARGET_SETS dumps every set, or the selection)',
    );
  }
}
if (observedOccurrences) {
  for (const main of observedOccurrences.mains) {
    const owner=main.parent && main.parent.type==='COMPONENT_SET'?main.parent:main;
    const observed=observedOccurrences.roots.flatMap(root=>root.requiredMains).filter(pin=>pin.componentId===main.id);
    if (!observed.length || observed.some(pin=>pin.componentKey!==main.key || pin.ownerId!==owner.id || pin.ownerType!==owner.type || pin.ownerKey!==owner.key))
      throw Error('CALLER_OCCURRENCE_CAPTURED_MAIN_IDENTITY_CHANGED: '+main.id);
    const definition=dumps[captureName(owner)],matches=definition && definition.variants.filter(v=>v.nodeId===main.id);
    if (!definition || definition.nodeId!==owner.id || definition.key!==owner.key || !matches || matches.length!==1 || matches[0].componentKey!==main.key)
      throw Error('CALLER_OCCURRENCE_SERIALIZED_MAIN_DISAGREEMENT: '+main.id);
  }
  dumps._occurrences = {version:1,requested:[...selectedOccurrences.keys()],roots:observedOccurrences.roots,dependencyInventory:'complete'};
}
if (Object.keys(nativeImageAssets).length) dumps._imageAssets = nativeImageAssets;
if (Object.keys(capturedTokenLineage).length) dumps._tokenLineage = capturedTokenLineage;
dumps._provenance.nativeInstanceVisibility = nativeInstanceVisibility;
dumps._provenance.sets = dumpedSets;
console.log('dump v1.30 (' + scope + '): ' + dumpedSets.length + ' set(s)' + (dumpedSets.length > 0 ? ' — ' + dumpedSets.join(', ') : ' — nothing to dump: this file has no COMPONENT_SET / COMPONENT outside the Slot utility'));
return dumps;

} finally {
figma.skipInvisibleInstanceChildren = previousInvisibleChildFlag;
}
