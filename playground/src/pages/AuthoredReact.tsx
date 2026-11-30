import { useMemo, useState } from 'react';
import type { AuthoredPreview } from './component-review-input';
import { authoredPreviewDocument } from './authored-preview';

type Props = { source: AuthoredPreview; variant: string; reviewEpoch: number };
export function AuthoredReact(props: Props) {
  if (!props.source.variants.some(row => row.nodeId === props.variant)) return <article><h3>Authored React</h3><p role="alert">The selected source variant is unavailable. Source execution is stopped.</p></article>;
  return <AuthoredReactSession key={`${props.reviewEpoch}:${props.source.bindingSha256}`} {...props} />;
}
function AuthoredReactSession({ source, variant }: Props) {
  const [run, setRun] = useState(0);
  const captured = source.variants.find(row => row.nodeId === variant)!;
  const document = useMemo(() => run ? authoredPreviewDocument(source.html, captured.props) : undefined, [source.html, captured.props, run]);
  return <article>
    <header><h3>Authored React</h3><p>Original captured source · uses its captured props</p></header>
    {run ? <iframe key={`${run}:${variant}`} sandbox="allow-scripts" referrerPolicy="no-referrer" title="Authored React interactive preview" srcDoc={document} /> :
      <div className="component-review__placeholder"><p>Run the captured source to inspect its behavior.</p></div>}
    <footer>
      <p>Runs attached JavaScript. Network isolation is incomplete. Only run source you trust.</p>
      <div className="component-review__tools"><button onClick={() => setRun(run ? 0 : 1)}>{run ? 'Stop authored component' : 'Run authored component'}</button>
        {!!run && <button onClick={() => setRun(run + 1)}>Restart authored component</button>}</div>
      <p>Restarting or choosing a variant resets local state. Contract drafts and generated React props do not change this source.</p>
      <details><summary>Captured source props</summary><p>Variant overrides below are applied to the original source setup. Some controlled components stay in the selected captured state.</p>
        <pre tabIndex={0} role="region" aria-label="Captured source variant props"><code>{JSON.stringify(captured.props, null, 2)}</code></pre></details>
    </footer>
  </article>;
}
