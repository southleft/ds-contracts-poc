import { useEffect, useRef, useState } from 'react';
import type { AuthoredPreview, Review } from './component-review-input';
import './authored-preview.css';
import { createCleanupQueue } from './authored-preview-cleanup';

let credential: Promise<string> | undefined;
function token() {
  return credential ??= fetch('/api/authored-preview').then(async response => {
    if (!response.ok) throw Error('The isolated preview service is unavailable.');
    return (await response.json()).token as string;
  }).catch(error => { credential = undefined; throw error; });
}
type Props = { source: AuthoredPreview; review: Review; variant: string; reviewEpoch: number };
type Snapshot = { html: string; focusedId?: string; unchanged?: boolean };
async function request(body: object) {
  const response = await fetch('/api/authored-preview', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Preview-Token': await token() }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) { if (response.status === 403) credential = undefined; throw Error(result.error); }
  return result;
}
const release = createCleanupQueue(id => request({ action: 'release', id }));
export function AuthoredReact(props: Props) {
  if (!props.source.variants.some(row => row.nodeId === props.variant)) return <article><h3>Authored React</h3><p role="alert">The selected source variant is unavailable. Source execution is stopped.</p></article>;
  return <Session key={`${props.reviewEpoch}:${props.source.bindingSha256}`} {...props} />;
}
function Session({ source, review, variant }: Props) {
  const [phase, setPhase] = useState('stopped'), [error, setError] = useState(''), [snapshot, setSnapshot] = useState<Snapshot>();
  const frame = useRef<HTMLIFrameElement>(null), stopButton = useRef<HTMLButtonElement>(null);
  const currentVariant = useRef(variant); currentVariant.current = variant;
  const state = useRef({ generation: 0, version: 0, id: '', epoch: 0, running: false, pending: 0, serial: 0, channel: crypto.randomUUID(), ready: false });
  const latest = useRef<Snapshot | undefined>(undefined); latest.current = snapshot;
  function stop() {
    const s = state.current, id = s.id; s.generation++; s.id = ''; s.running = false; s.ready = false;
    setSnapshot(undefined); setPhase('stopped');
    void release(id).catch(cause => setError(String(cause)));
  }
  useEffect(() => () => { const s = state.current; s.generation++; s.running = false; void release(s.id).catch(() => {}); s.id = ''; }, []);
  async function run() {
    const s = state.current, generation = ++s.generation, previous = s.id;
    s.id = ''; s.running = false; s.ready = false; s.channel = crypto.randomUUID();
    setSnapshot(undefined); setPhase('starting'); setError('');
    try {
      await release(previous);
      if (generation !== s.generation) return;
      const opened = await request({ action: 'open', review });
      if (generation !== s.generation) { await release(opened.id); return; }
      s.id = opened.id; s.epoch = opened.epoch;
      const requestedVariant = currentVariant.current;
      let result = await request({ action: 'run', id: s.id, epoch: s.epoch, variant: requestedVariant });
      if (generation !== s.generation) return;
      s.epoch = result.epoch;
      // A selection made while Docker starts must never display the old variant.
      let renderedVariant = requestedVariant;
      while (renderedVariant !== currentVariant.current) {
        renderedVariant = currentVariant.current;
        result = await request({ action: 'variant', id: s.id, epoch: s.epoch, variant: renderedVariant });
        if (generation !== s.generation) return;
      }
      s.running = true; setSnapshot(result.result); setPhase('running');
    } catch (cause) { if (generation === s.generation) { stop(); setError(String(cause)); } }
  }
  async function input(command: object, update = false) {
    const s = state.current, generation = s.generation, version = s.version;
    if (!s.running || (!update && s.pending >= 4)) return;
    s.pending++;
    try {
      const result = await request({ ...command, id: s.id, epoch: s.epoch });
      if (generation !== s.generation || version !== s.version) return;
      if (!result.result.unchanged) setSnapshot(result.result);
      if (update) setPhase('running');
    } catch (cause) { if (generation === s.generation) { stop(); setError(String(cause)); } }
    finally { s.pending--; }
  }
  useEffect(() => {
    const s = state.current; s.version++;
    if (s.running) { setPhase('updating'); setSnapshot(undefined); s.ready = false; void input({ action: 'variant', variant }, true); }
  }, [variant]);
  const paint = () => {
    const s = state.current;
    if (s.ready && latest.current) frame.current?.contentWindow?.postMessage({ type: 'snapshot', channel: s.channel, serial: ++s.serial, ...latest.current }, '*');
  };
  useEffect(paint, [snapshot]);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      const s = state.current;
      if (!frame.current || event.source !== frame.current.contentWindow || event.data?.channel !== s.channel) return;
      const data = event.data;
      if (data.type === 'ready') { s.ready = true; paint(); }
      if (data.type === 'exit') stopButton.current?.focus();
      if (data.type === 'error') { stop(); setError('Preview view failed: ' + String(data.message)); }
      if (data.type === 'input' && ['focus', 'activate', 'key'].includes(data.action)) void input({ action: data.action, target: data.target, key: data.key });
    };
    window.addEventListener('message', listener);
    const poll = setInterval(() => { if (state.current.running && !state.current.pending) void input({ action: 'frame' }); }, 500);
    return () => { window.removeEventListener('message', listener); clearInterval(poll); };
  }, []);
  const captured = source.variants.find(row => row.nodeId === variant)!;
  return <article>
    <header><h3>Authored React</h3><p>Original captured source · uses its captured props</p></header>
    {snapshot ? <div className="isolated-preview-surface" tabIndex={0} role="region" aria-label="Original source canvas"><iframe ref={frame} sandbox="allow-scripts" referrerPolicy="no-referrer" title="Original component controls" src={'/api/authored-preview/frame' + ('parseHTML' in Document ? '' : '?fallback=1') + '#' + state.current.channel} /></div> :
      <div className="component-review__placeholder" aria-live="polite"><p>{phase === 'starting' ? 'Starting isolated renderer…' : phase === 'updating' ? 'Rendering captured variant…' : 'Run the captured source to inspect its behavior.'}</p></div>}
    <footer>
      <p>Source runs in Docker with networking disabled. This view forwards supported keyboard and pointer input.</p>
      {error && <p role="alert">{error}</p>}
      <div className="component-review__tools">{phase === 'stopped' ? <button onClick={() => void run()}>Run authored component</button> : <button ref={stopButton} onClick={stop}>Stop authored component</button>}
        {phase === 'running' && <button onClick={() => void run()}>Restart authored component</button>}</div>
      <p>Restarting or choosing a variant resets local state. Contract drafts and generated React props do not change this source. The original 400 px canvas can be scrolled on narrow screens.</p>
      <details><summary>Captured source props</summary><p>Some controlled components stay in the selected captured state.</p><pre tabIndex={0} role="region" aria-label="Captured source variant props"><code>{JSON.stringify(captured.props, null, 2)}</code></pre></details>
    </footer>
  </article>;
}
