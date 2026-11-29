import { createRequire } from 'node:module';
import path from 'node:path';
import type { ReactLibraryInput } from './react-library-input.js';

/** Bundle the actual generated package, including its CSS and embedded fonts.
 * The caller keeps this document in an opaque, script-only sandbox. */
export async function reactLibraryPreview(dist: string, input: ReactLibraryInput) {
  const { build } = await import('esbuild');
  const require = createRequire(import.meta.url);
  const alias = Object.fromEntries(['react', 'react/jsx-runtime', 'react-dom/client'].map(name => [name, require.resolve(name)]));
  const data = JSON.stringify({ props: input.root.props, events: input.root.events ?? [], button: !!input.root.semantics?.button });
  const entry = `import React from 'react';import {createRoot} from 'react-dom/client';
import {${input.root.name} as Component} from ${JSON.stringify(path.join(dist, 'index.js'))};
const spec=${data}, host=document.getElementById('subject'), status=document.getElementById('events');
let revision=0,calls=0;const root=createRoot(host);
const defaults=Object.fromEntries(spec.props.filter(p=>Object.hasOwn(p,'default')).map(p=>[p.name,p.default]));
const callback=name=>()=>{status.textContent='Callbacks: '+(++calls)+' · '+name;};
function render(values={}){const props={};for(const p of spec.props){if(!Object.hasOwn(values,p.name))continue;
const value=values[p.name],binding=p.bindings?.code,map=binding?.values;
props[binding?.prop??p.name]=map&&Object.hasOwn(map,String(value))?map[String(value)]:value;}
if(spec.button)props.onClick=callback('onClick');
for(const event of spec.events)if(event.bindings?.code?.prop)props[event.bindings.code.prop]=callback(event.name);
root.render(React.createElement(Component,{...props,key:revision}));}
addEventListener('message',event=>{if(event.source!==parent||event.data?.type!=='component-preview-props')return;
const values=event.data.values;if(!values||typeof values!=='object'||Array.isArray(values))return;
if(Object.values(values).some(v=>v!==null&&!['string','boolean','number'].includes(typeof v)))return;
if(event.data.reset){revision++;calls=0;status.textContent='Callbacks: 0';}render(values);});
addEventListener('error',event=>{status.textContent='Preview error: '+event.message;});
render(defaults);status.textContent='Callbacks: 0';`;
  const compiled = await build({ stdin: { contents: entry, resolveDir: path.dirname(dist), loader: 'js' },
    alias, bundle: true, write: false, outfile: 'preview.js', format: 'iife', platform: 'browser',
    tsconfigRaw: {}, define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.ttf': 'dataurl', '.otf': 'dataurl' } });
  const js = compiled.outputFiles.find(file => file.path.endsWith('.js'))!.text.replace(/<\/script/gi, '<\\/script');
  const css = (compiled.outputFiles.find(file => file.path.endsWith('.css'))?.text ?? '').replace(/<\/style/gi, '<\\/style');
  return `<!doctype html><html lang="en" data-theme="light" data-brand="default"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">
<style>${css}\nbody{margin:0;padding:24px;background:white;color:#222}#events{font:12px system-ui;margin-top:24px}</style>
</head><body><div id="subject"></div><p id="events" role="status"></p><script>${js}</script></body></html>`;
}
