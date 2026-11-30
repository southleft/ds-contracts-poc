export function authoredPreviewDocument(html: string, props: Record<string, unknown>): string {
  const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const values = JSON.stringify(props).replaceAll('<', '\\u003c');
  const source = html + `<script>window.render(${values})</script>`;
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src 'none'; form-action 'none'; base-uri 'none'";
  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}"><style>html,body{margin:0;height:100%}iframe{display:block;border:0;width:100%;height:100%}</style><iframe title="Authored component" sandbox="allow-scripts" referrerpolicy="no-referrer" srcdoc="${escape(source)}"></iframe>`;
}
