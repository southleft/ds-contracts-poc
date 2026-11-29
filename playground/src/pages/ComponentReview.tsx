import { useRef, useState } from 'react';
import { parseLibraryRequest } from '../../server/react-library-input';
import { ContractEditor } from '../components/ContractEditor';
import { previewControlsFor } from '../components/PreviewControls';
import { capturedProps, parseComponentReview, serializeReviewDraft, type Review } from './component-review-input';
import type { PreviewPropOverrides } from '../engine/preview';
import './component-review.css';

interface Preview { preview: string; sha256: string; downloadUrl: string; }
const json = (value: unknown) => JSON.stringify(value, null, 2);

export function ComponentReview() {
  const [reviews, setReviews] = useState<Review[]>([]), [selected, setSelected] = useState(0);
  const [draft, setDraft] = useState(''), [variant, setVariant] = useState(0), [values, setValues] = useState<PreviewPropOverrides>({});
  const [preview, setPreview] = useState<Preview | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null), generation = useRef(0);
  const review = reviews[selected];
  let input: ReturnType<typeof parseLibraryRequest> | null = null;
  try { if (review) input = parseLibraryRequest(JSON.parse(draft)); } catch { /* A draft may be incomplete while typing. */ }
  const changed = review && draft !== json(review.request), shot = review?.capture.variants[variant];
  const propsChanged = review && json(values) !== json(capturedProps(parseComponentReview(review).root, shot!.name));
  const send = (next: PreviewPropOverrides, reset = false) => frame.current?.contentWindow?.postMessage({ type: 'component-preview-props', values: next, reset }, '*');
  function choose(index: number, rows = reviews, reset = false) {
    const request = reset ? rows[index].request : rows[index].draft ?? rows[index].request;
    generation.current++; setBusy(false); setSelected(index); setDraft(json(request));
    setVariant(0); setValues(capturedProps(parseLibraryRequest(request).root, rows[index].capture.variants[0].name)); setPreview(null); setError('');
  }
  async function load(files: FileList | null) {
    if (!files?.length) return;
    try {
      const loaded: Review[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 5 * 1024 * 1024) throw Error('A review file exceeds 5 MB.');
        const row: Review = JSON.parse(await file.text()); parseComponentReview(row);
        for (const v of row.capture.variants) {
          const image = new Image(); image.src = `data:image/png;base64,${v.box.png}`; await image.decode();
          if (image.naturalWidth !== Math.ceil(v.box.bounds.width) || image.naturalHeight !== Math.ceil(v.box.bounds.height)) throw Error('Captured image dimensions do not match its bounds.');
        }
        loaded.push(row);
      }
      const rows = [...reviews, ...loaded]; setReviews(rows); choose(reviews.length, rows);
    } catch (cause) { setError(String(cause)); }
  }
  function selectVariant(index: number) {
    if (!input || !review) return;
    try {
      const next = capturedProps(input.root, review.capture.variants[index].name);
      setVariant(index); setValues(next); setError(''); send(next, true);
    } catch (cause) { setError(String(cause)); }
  }
  function update(name: string, value?: string | boolean | number) {
    const next = { ...values }; if (value === undefined) delete next[name]; else next[name] = value;
    setValues(next); send(next);
  }
  function save() {
    try {
      const url = URL.createObjectURL(new Blob([serializeReviewDraft(review, draft)], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'component-draft.review.json';
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { setError(String(cause)); }
  }
  async function build() {
    if (!review) return;
    const version = ++generation.current; setBusy(true); setError(''); setPreview(null);
    try {
      const request = JSON.parse(draft); parseComponentReview({ ...review, draft: request });
      const response = await fetch('/api/react-library?preview=1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...request, ...(review.fonts.length ? { fonts: review.fonts } : {}) }) });
      const result = await response.json(); if (!response.ok) throw Error(result.error);
      if (version === generation.current) setPreview(result);
    } catch (cause) { if (version === generation.current) setError(String(cause)); }
    finally { if (version === generation.current) setBusy(false); }
  }
  return <section className="component-review">
    <h1>Component comparison</h1>
    <p>Inspect captured Figma beside real React. Edit a contract draft to explore drift; the captured design stays fixed until you export it again.</p>
    <p id="component-review-help" className="component-review__note">Export a file with <code>ds-contracts review --prepared ./output --capture ./capture.json --fonts ./fonts.json --out ./component.review.json</code>. It contains the contract, matching Figma capture and supplied fonts. This view rebuilds React using the current engine in the light theme and default brand. It does not execute the original checked archive or issue a fidelity pass.</p>
    <label htmlFor="component-review-files">Load review files</label> <input id="component-review-files" aria-describedby="component-review-help" type="file" accept=".json" multiple onChange={event => void load(event.target.files)} />
    {error && <p role="alert">{error}</p>}
    {review && <>
      {review.source && <p className="component-review__note">Supplied prepared-result status: <strong>{review.source.checkStatus}</strong>. It has not been reverified for this preview. Capture freshness is not established.</p>}
      <div className="component-review__tools">
        <label>Component <select value={selected} onChange={event => choose(Number(event.target.value))}>{reviews.map((row, index) => <option value={index} key={index}>{parseLibraryRequest(row.request).root.name} · {row.capture.nodeId}</option>)}</select></label>
        <label>Captured variant <select value={variant} onChange={event => selectVariant(Number(event.target.value))}>{review.capture.variants.map((row, index) => <option value={index} key={row.nodeId}>{row.name}</option>)}</select></label>
        <button onClick={() => void build()} disabled={busy || !input}>{busy ? 'Building React…' : 'Build React preview'}</button>
        <button onClick={save} disabled={!input}>Save contract draft</button>
        <button onClick={() => choose(selected, reviews, true)}>Reset to captured contract</button>
        <button disabled={!preview} onClick={() => send(values, true)}>Reset React state</button>
      </div>
      <p role="status">{changed ? 'Contract draft differs from the captured baseline. Figma has not changed.' : propsChanged ? 'React props differ from the captured variant. Figma has not changed.' : 'Showing the supplied baseline contract and variant.'}</p>
      <div className="component-review__panes">
        <article><h2>Captured Figma</h2><div className="component-review__surface">{shot && <img src={`data:image/png;base64,${shot.box.png}`} width={shot.box.bounds.width} height={shot.box.bounds.height} alt={shot.name} />}</div>
          <a target="_blank" rel="noreferrer" href={`https://www.figma.com/design/${encodeURIComponent(review.capture.fileKey)}?node-id=${encodeURIComponent(shot?.nodeId ?? review.capture.nodeId)}`}>Open this variant in Figma</a><p className="component-review__note">Supplied capture; capture time is not recorded.</p></article>
        <article><h2>Interactive React {changed || propsChanged ? 'draft' : 'baseline'}</h2>{preview ? <iframe ref={frame} sandbox="allow-scripts" srcDoc={preview.preview} title="Interactive React package" onLoad={() => send(values)} /> : <p>Build the preview to load this contract’s generated package and real stylesheet.</p>}
          {preview && <a href={preview.downloadUrl}>Download this React package</a>}</article>
      </div>
      {input && <div className="component-review__tools" role="group" aria-label="React props">{previewControlsFor(input.root).map(c => <label key={c.name}>
        {c.name}{c.kind === 'code-only' ? <span>Structured value; edit the contract.</span> : <>
          <span><input type="checkbox" checked={Object.hasOwn(values, c.name)} aria-label={`Send ${c.name}`} onChange={e => update(c.name, e.target.checked ? c.fallback : undefined)} /> Send prop</span>
          {c.kind === 'enum' || c.kind === 'boolean' ? <select aria-label={c.name} disabled={!Object.hasOwn(values, c.name)} value={String(values[c.name] ?? c.fallback)} onChange={e => update(c.name, c.kind === 'boolean' ? e.target.value === 'true' : e.target.value)}>
            {(c.values ?? ['false', 'true']).map(v => <option key={v}>{v}</option>)}</select> : <input aria-label={c.name} disabled={!Object.hasOwn(values, c.name)} type={c.kind === 'number' ? 'number' : 'text'} value={String(values[c.name] ?? c.fallback)} onChange={e => update(c.name, c.kind === 'number' ? Number(e.target.value) : e.target.value)} />}
        </>}</label>)}</div>}
      <p className="component-review__note">Prop edits affect React only. Uncheck Send prop to exercise an uncontrolled input; use Reset React state after changing ownership. Callback counts come from the running package.</p>
      <p className="component-review__note">Save preserves the baseline and contract draft, not temporary props or React state. To check the saved package against this capture, run <code>ds-contracts review verify --review ./component-draft.review.json --dump ./matching.dump.json --out ./draft-check --pinned</code>. The matching design dump is required; the check does not establish capture freshness.</p>
      <details open><summary>Contract and token context</summary><div className="component-review__editor"><ContractEditor text={draft} highlights={new Set()} onChange={text => { generation.current++; setBusy(false); setDraft(text); setPreview(null); }} /></div></details>
      {review.source && <details><summary>Supplied input fingerprints</summary><pre>{json(review.source)}</pre></details>}
    </>}
  </section>;
}
