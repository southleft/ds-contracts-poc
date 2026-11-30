function Command({ children, label }: { children: string; label: string }) {
  return <pre tabIndex={0} role="region" aria-label={label}><code>{children}</code></pre>;
}
export function PreparationGuide({ loaded }: { loaded: boolean }) {
  return <details className="component-review__setup" open={!loaded}>
    <summary>Prepare your component / review source changes</summary>
    <p>Already have a .review.json file? Open it above. Otherwise, choose your starting point. These steps run in your terminal and Figma companion; this workspace does not run them or observe their status.</p>
    <details><summary>React to Figma — start with your code</summary>
      <p>You need an installed React project and a trusted source profile declaring the component, styles/build, states, dependencies, fonts, token files and authorized Figma destination. Its build commands run locally. This guide does not create that profile or inspect an arbitrary repository.</p>
      <ol>
        <li>Run in your terminal to capture the declared source:
          <Command label="Start a source session">{'ds-contracts roundtrip start --profile ./source-profile.json --root ./my-library --out ./source-session'}</Command></li>
        <li>Create the profile’s named page in the authorized Figma file. Start sync, keep the CLI running, then use <strong>Advanced → Connect and run</strong> in the matching companion on the same port:
          <Command label="Sync the source session">{'ds-contracts roundtrip sync --session ./source-session --port 9231'}</Command>
          Inspect the editable output and reported differences. Continue only after the session is ready.</li>
        <li>Select that exact component set in the companion. Export its family as component.family.json and matching references as component.capture.json, retaining dependencies. Follow the Figma preparation below, adding <code>--from-session ./source-session</code> to figma-to-react. This binds the import to that source session; imports from a native return use their appropriate native session instead.</li>
        <li>To include the original captured React, also add <code>--source-session ./source-session</code> to the review export below. It requires the original source session’s exact Figma root, captured variant IDs and pinned preview bytes. A later returned root remains reviewable without that original-source attachment; a native session does not authorize attaching the original source. Matching names are not enough.</li>
      </ol>
    </details>
    <details><summary>Figma to React — start with your design</summary>
      <p>You need a supported selected component family, its matching reference capture, import profile/declarations and local font manifest. Export the family and references from the companion, including dependencies. A Figma-only import does not require an original React project or source session.</p>
      <p>Run in your terminal, using a new output directory:</p>
      <Command label="Prepare generated React from Figma">{'ds-contracts figma-to-react --dump ./component.family.json --capture ./component.capture.json --profile ./import-profile.json --fonts ./fonts.json --out ./prepared --pinned --require-pass'}</Command>
      <p>Stop on a non-pass result. Read the named refusal or difference, fix the requirement, then rerun with a new output path. Missing required fonts remain refusals.</p>
      <Command label="Export the component review">{'ds-contracts review --prepared ./prepared --capture ./component.capture.json --fonts ./fonts.json --out ./component.review.json'}</Command>
      <p><strong>Open component.review.json above.</strong> The prepared directory contains the generated package and check output. Keep the family dump for later checks. The workspace shows the supplied previous result; a new preview is not a new verification.</p>
    </details>
    <details><summary>Review source changes — decide one change at a time</summary>
      <p>A review file compares supplied evidence. Source changes require the original linked source session. Downloading a draft, restoring its captured contract or viewing source does not authorize a source or Figma write. Two unrelated libraries are not automatically paired.</p>
      <Command label="Read source-session status">{'ds-contracts roundtrip status --session ./source-session'}</Command>
      <p>From a ready session, sync and use the companion’s Connect and run on the same port:</p>
      <Command label="Read current design changes">{'ds-contracts roundtrip sync --session ./source-session --port 9231'}</Command>
      <p>The result is unchanged state or a plan to review. Read each file, token path, before/after value and exact digest in plan.json before choosing:</p>
      <details><summary>Keep code values — reject an unapplied design proposal</summary>
        <Command label="Discard an unapplied proposal">{'ds-contracts roundtrip discard --session ./source-session'}</Command>
        <p>Discards the plan only. It does not restore Figma. Restore the intended canvas value, then sync/read again to confirm agreement.</p>
      </details>
      <details><summary>Use reviewed design values in code</summary>
        <Command label="Apply the exact reviewed proposal">{'ds-contracts roundtrip apply --session ./source-session --digest <exact-reviewed-digest>'}</Command>
        <Command label="Finish the applied source update">{'ds-contracts roundtrip sync --session ./source-session --port 9231'}</Command>
        <p>Apply writes the declared source tokens and prepares the native update. Connect the companion on the same port. Completion requires the successful readback.</p>
      </details>
      <details><summary>Send an intentional code token edit to Figma</summary>
        <p>Start from a ready session:</p>
        <Command label="Refresh an intentional code edit">{'ds-contracts roundtrip refresh --session ./source-session'}</Command>
        <Command label="Sync the refreshed code">{'ds-contracts roundtrip sync --session ./source-session --port 9231'}</Command>
        <p>Connect the companion on the same port and inspect its readback. Refresh is separate from discarding a design proposal.</p>
      </details>
      <p>These are per-change decisions, not a global source switch. Writable scope is declared source-backed colors, positive px font sizes and supported aliases. Application logic stays in code; a contract spacing experiment is not automatically eligible for source writeback.</p>
      <p>If source changes after review, preserve the files, reconcile the named conflict, discard the stale unapplied plan and review again. Never reuse its digest. If the canvas changes after apply, keep the pending session, reconcile the named canvas conflict and retry that same sync. Do not restart or delete a session to bypass a refusal.</p>
    </details>
    <details><summary>CLI setup requirements</summary>
      <p>Use your installed CLI and its matching companion and distribution instructions. You need supported Node, Chromium, authorized Figma access, and Docker for the pinned checks in this guide. Replace all example paths with your own. Supply required fonts and their notices; a fontless component may omit --fonts. Keep FIGMA_TOKEN in your process environment for read-only content checks.</p>
    </details>
  </details>;
}
