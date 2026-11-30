import { useRef, useState } from 'react';
import { parseLibraryRequest } from '../../server/react-library-input';
import { ContractEditor } from '../components/ContractEditor';
import { previewControlsFor } from '../components/PreviewControls';
import { capturedProps, parseComponentReview, verifyAuthoredPreview, serializeReviewDraft, type Review } from './component-review-input';
import type { PreviewPropOverrides } from '../engine/preview';
import './component-review.css';

interface Preview { preview: string; sha256: string; downloadUrl: string; }
const json = (value: unknown) => JSON.stringify(value, null, 2);

export function ComponentReview() {
  const [reviews, setReviews] = useState<Review[]>([]), [selected, setSelected] = useState(0);
  const [draft, setDraft] = useState(''), [variant, setVariant] = useState(0), [values, setValues] = useState<PreviewPropOverrides>({});
  const [downloadNotice, setDownloadNotice] = useState('');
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
    generation.current++; setBusy(false); setDownloadNotice(''); setSelected(index); setDraft(json(request));
    setVariant(0); setValues(capturedProps(parseLibraryRequest(request).root, rows[index].capture.variants[0].name)); setPreview(null); setError('');
  }
  async function load(files: FileList | null) {
    if (!files?.length) return;
    try {
      const loaded: Review[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 5 * 1024 * 1024) throw Error('A review file exceeds 5 MB.');
        const row: Review = JSON.parse(await file.text()); parseComponentReview(row); await verifyAuthoredPreview(row);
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
      document.body.append(link); link.click(); link.remove(); setDownloadNotice('Review draft download requested. Keep the downloaded file to reopen your changes.'); setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  return <section className={`component-review${review ? " component-review--loaded" : ""}`} aria-labelledby="workspace-title">
    <header className="component-review__header">
      <div><p className="component-review__eyebrow">Code ↔ canvas</p><h1 id="workspace-title">Component workspace</h1>
        {!review && <p>Open a review, explore generated React, and keep a contract draft.</p>}</div>
      <div className="component-review__open"><label htmlFor="component-review-files">{review ? 'Open more review files' : 'Open review files'}</label>
        <input id="component-review-files" aria-describedby="component-review-help" type="file" accept=".json" multiple onChange={event => { void load(event.target.files); event.target.value = ''; }} />
        <p id="component-review-help" className="component-review__note">{review ? ".review.json files · adds to this workspace" : "Choose exported .review.json files with contracts, captured images, and fonts."}</p></div>
    </header>
    {error && <div role="alert" className="component-review__error"><strong>Unable to complete this action.</strong><p>{error}</p><p>Check the supplied inputs, then try again. {review ? "Your loaded review is still available." : "Choose a valid exported review file to begin."}</p></div>}
    {!review && <div className="component-review__start">
      <h2>Bring your starting point into a review</h2>
      <p>Capture and conversion use the CLI and Figma companion. This workspace opens their exported reviews.</p>
      <details><summary>Start from React — code to canvas</summary><p>Prepare the styled component with its dependencies, fonts, and supported states in an authenticated source session. Use the CLI and companion to create editable Figma, then export a review. Original authored React is not displayed here.</p></details>
      <details><summary>Start from Figma — canvas to code</summary><p>Capture the component with the Figma companion, including variables and component dependencies. Supply its fonts and behavior declarations, then prepare and export a review. Build the generated React preview here before downloading it.</p></details>
      <details><summary>Review changes — code and design</summary><p>Open an existing review to compare a captured design with generated output. To use code or design as the source, recapture and prepare that source through the CLI and companion. Downloads here do not update source files or Figma layers.</p></details>
    </div>}
    {review && <>
      <div className="component-review__tools">
        <label>Component <select value={selected} onChange={event => choose(Number(event.target.value))}>{reviews.map((row, index) => <option value={index} key={index}>{parseLibraryRequest(row.request).root.name} · {row.capture.nodeId}</option>)}</select></label>
        <label>Captured variant <select value={variant} onChange={event => selectVariant(Number(event.target.value))}>{review.capture.variants.map((row, index) => <option value={index} key={row.nodeId}>{row.name}</option>)}</select></label>
      </div>
      {changed && <p className="component-review__warning">Download your review draft before switching components, opening more files, or leaving. Edits are not autosaved.</p>}
      <dl className="component-review__evidence">
        <div><dt>Previous check</dt><dd>{review.source?.checkStatus ?? 'Unavailable'}</dd></div>
        <div><dt>Current preview</dt><dd>Not checked</dd></div>
        <div><dt>Capture time</dt><dd>Unknown</dd></div>
      </dl>
      <section aria-labelledby="preview-title">
        <div className="component-review__section-heading"><h2 id="preview-title">Preview and explore</h2>
          <button className={preview ? '' : 'component-review__primary'} onClick={() => void build()} disabled={busy || !input}>{busy ? 'Building React…' : 'Build React preview'}</button></div>
        <p role="status">{busy ? 'Generating React preview… ' : preview ? 'React preview ready. This preview has not been checked. ' : ''}{changed ? 'Contract draft differs from the captured baseline. Figma has not changed.' : propsChanged ? 'React props differ from the captured variant. Figma has not changed.' : 'Showing the supplied baseline contract and variant.'}</p>
        {!input && <p className="component-review__error" role="alert">Fix the contract JSON in Contract and tokens to preview or download this draft, or restore the captured contract.</p>}
        <div className="component-review__panes">
          <article><header><h3>Captured Figma image</h3><p>Snapshot · not interactive</p></header>
            <div className="component-review__surface" tabIndex={0} role="region" aria-label="Captured Figma image canvas">{shot && <img src={`data:image/png;base64,${shot.box.png}`} width={shot.box.bounds.width} height={shot.box.bounds.height} alt={`${parseLibraryRequest(review.request).root.name}: ${shot.name}`} />}</div>
            <footer><a target="_blank" rel="noreferrer" href={`https://www.figma.com/design/${encodeURIComponent(review.capture.fileKey)}?node-id=${encodeURIComponent(shot?.nodeId ?? review.capture.nodeId)}`}>Open this variant in Figma ↗</a><p>Capture time was not supplied. Recapture to review a newer design.</p></footer></article>
          <article><header><h3>Generated React</h3><p>Interactive · generated from this contract</p></header>
            {preview ? <iframe ref={frame} sandbox="allow-scripts" srcDoc={preview.preview} title="Generated React interactive preview" onLoad={() => send(values)} /> : <div className="component-review__placeholder"><p>{busy ? 'Building your preview…' : 'Build the preview to try this component.'}</p></div>}
            <footer>{preview && <a href={preview.downloadUrl}>Download React package ↓</a>}<p>Current engine · light theme · default brand. Original authored React is not shown. This preview does not issue a fidelity pass.</p></footer></article>
        </div>
        <details><summary>Try properties — preview only</summary>
          {input && <div className="component-review__tools" role="group" aria-label="React props">{previewControlsFor(input.root).map(c => <label key={c.name}>
            {c.name}{c.kind === 'code-only' ? <span>Structured value; edit the contract.</span> : <>
              <span><input type="checkbox" checked={Object.hasOwn(values, c.name)} aria-label={`Send ${c.name}`} onChange={e => update(c.name, e.target.checked ? c.fallback : undefined)} /> Pass this prop</span>
              {c.kind === 'enum' || c.kind === 'boolean' ? <select aria-label={c.name} disabled={!Object.hasOwn(values, c.name)} value={String(values[c.name] ?? c.fallback)} onChange={e => update(c.name, c.kind === 'boolean' ? e.target.value === 'true' : e.target.value)}>
                {(c.values ?? ['false', 'true']).map(v => <option key={v}>{v}</option>)}</select> : <input aria-label={c.name} disabled={!Object.hasOwn(values, c.name)} type={c.kind === 'number' ? 'number' : 'text'} value={String(values[c.name] ?? c.fallback)} onChange={e => update(c.name, c.kind === 'number' ? Number(e.target.value) : e.target.value)} />}
            </>}</label>)}</div>}
          <p className="component-review__note">These props affect only the preview. Uncheck a prop to let the component use its own value. Restart after changing ownership; your chosen props are kept. Callback counts come from the running package.</p>
          <button disabled={!preview} onClick={() => send(values, true)}>Restart interaction</button>
        </details>
      </section>
      <section aria-labelledby="save-title" className="component-review__delivery">
        <h2 id="save-title">Save and check</h2>
        <details><summary>Contract and tokens</summary><p>Edit the draft and shared context, then build again. Property controls above are temporary and are not saved here.</p>
          <div className="component-review__editor"><ContractEditor text={draft} highlights={new Set()} onChange={text => { generation.current++; setBusy(false); setDownloadNotice(''); setDraft(text); setPreview(null); }} /></div></details>
        <div className="component-review__tools"><button onClick={save} disabled={!input}>Download review draft</button><button onClick={() => choose(selected, reviews, true)}>Restore captured contract</button></div>
        <p className="component-review__note">Downloads the baseline and contract draft. Temporary props and interaction state are not included. Restore discards local edits. No source files or Figma layers are updated.</p>
        {downloadNotice && <p role="status">{downloadNotice}</p>}
        <details><summary>Run a fresh check</summary><p>The previous result has not been reverified. To check the saved package against this capture, run the CLI with the matching design dump:</p>
          <pre tabIndex={0} role="region" aria-label="Review verification command"><code>ds-contracts review verify --review ./component-draft.review.json --dump ./matching.dump.json --out ./draft-check --pinned</code></pre><p>This check does not establish capture freshness. It runs outside this workspace.</p></details>
        <details><summary>Input identity and previous check</summary><p>Supplied evidence, not a fresh verification of this preview. Capture root: {review.capture.nodeId}.</p>
          <ul>{review.fonts.map((font, index) => <li key={index}>{font.family} · {font.weight} · {font.style}{font.license && <> · <a download={`${font.family}-NOTICE.txt`} href={`data:text/plain;base64,${font.license.dataBase64}`}>Download {font.family} font notice</a></>}</li>)}</ul><pre tabIndex={0} role="region" aria-label="Supplied input fingerprints"><code>{json(review.source ?? { checkStatus: 'unavailable' })}</code></pre></details>
      </section>
    </>}
    <details className="component-review__setup"><summary>Create a review file</summary>
      <p>From the CLI, supply the prepared output, its matching Figma capture, and font inputs. Replace these example paths with your own.</p>
      <pre tabIndex={0} role="region" aria-label="Review export command"><code>ds-contracts review --prepared ./output --capture ./capture.json --fonts ./fonts.json --out ./component.review.json</code></pre>
    </details>
  </section>;
}
