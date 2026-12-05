/**
 * The playground's Figma dump → React library request, without a browser.
 *
 * This is the engine half of the Playground page's JSON-dump import
 * (Playground.tsx: proposalsFromDump → capturedTokensFromDump → dumpClosure →
 * recordFigmaClosure → applyProposal) followed by "Prepare React library"
 * (validateContractText → linkedImportScope → reactLibraryFamily →
 * applyLinkedScope). It calls the SAME engine functions in the SAME order on a
 * fresh session. React preparation additionally permits captured positive
 * tuple domains because the generated runtime rejects undrawn combinations;
 * the general editor does not grant that surface permission. Only referenced
 * dependencies count toward the package family limit. No visual pass or
 * interaction behavior is inferred from successful preparation.
 */
import { CAPTURED_ALIAS_LIMIT } from '../../../core/captured-aliases.js';
import {scalarIdentityView,originalScalarNames} from '../../../core/captured-scalar-identity.js';
import { ContractSchema } from '../../../core/index.js';
import { dumpClosure } from '../../../extract/figma/rest/closure.js';
import type { FontVerticalMetrics } from '../../../core/profile-conventions.js';
import type { ButtonProfile } from '../../../core/figma-button-profile.js';
import { icons } from './data.js';
import { recordFigmaClosure, selectFigmaClosure } from './figma-import-workspace.js';
import { capturedTokensFromDump, proposalsFromDump, type FigmaImportResult, type FigmaProposal } from './figma-import.js';
import { applyLinkedScope, linkedImportScope } from './linked-scope.js';
import { reactLibraryFamily } from './react-library.js';
import { sessionRegistry } from './session-registry.js';
import { setChildStubs } from './stub-contracts.js';
import { activeTokens, capturedImportTokens, setCapturedTokens, setMintedTokens } from './token-source.js';
import { validateContractText, type ValidationContext } from './validate.js';
import { recordImport } from './workspace.js';

export interface HeadlessLibraryRequest {
  rootId: string;
  contracts: unknown[];
  tokens: unknown;
  icons: Array<[string, string]>;
}

export interface HeadlessImportResult {
  request: HeadlessLibraryRequest;
  /** The set the page would display (the closure's requested set, else the first proposal). */
  setName: string;
  proposed: string[];
  skipped: Array<{ setName: string; reason: string }>;
  notes: string[];
  buttonDeclaration?: 'system-profile' | 'native-metadata';
}

/** `source` is the workspace origin the page records: 'json' for a pasted or
 *  uploaded dump (the JSON tab), 'figma' for a Figma URL import. */
export function figmaDumpToLibraryRequest(dump: FigmaImportResult['dump'], source: 'json' | 'figma' = 'json', options: { conventions?: readonly string[]; fontMetrics?: FontVerticalMetrics; figmaButton?: ButtonProfile } = {}): HeadlessImportResult {
  const identities=scalarIdentityView(dump as Record<string,unknown>,options.conventions);dump=identities.dump as FigmaImportResult['dump'];
  const isolated = options.conventions?.includes('captured-family-contract-scope');
  const batch = proposalsFromDump(dump, 'react-runtime', options.conventions, options.fontMetrics, options.figmaButton);
  if (batch.proposals.length === 0) {
    throw Error(batch.skipped.length > 0
      ? `figma-to-react-nothing-proposed: none of the ${batch.skipped.length} component set(s) could be proposed — `
        + batch.skipped.map(s => `${s.setName}: ${s.reason}`).join('; ')
      : 'figma-to-react-no-component-set: no component set found in the dump');
  }
  const receipts = () => ({ source: source === 'json' ? 'Figma JSON import' : 'Figma REST import', groups: [] });
  const captured = originalScalarNames(capturedTokensFromDump(dump as Record<string, unknown>),identities.names);
  const closure = dumpClosure(dump);
  const family = closure ? isolated ? selectFigmaClosure(batch, closure, 'referenced') : recordFigmaClosure(batch, closure, receipts, captured, source, 'referenced') : undefined;
  const proposal: FigmaProposal = family?.proposal ?? batch.proposals[0];
  let context: ValidationContext | undefined;
  if (isolated) {
    context = { contracts: new Map(), layersByContractId: new Map(), tokens: capturedImportTokens(captured, proposal.mintedTokens ?? null) };
    for (const row of batch.proposals) for (const stub of row.childStubs ?? []) {
      const parsed = ContractSchema.safeParse(stub);
      if (parsed.success) context.contracts.set(parsed.data.id, parsed.data);
    }
    for (const row of batch.proposals) {
      const parsed = ContractSchema.safeParse(row.contract);
      if (!parsed.success) continue;
      context.contracts.set(parsed.data.id, parsed.data);
      context.layersByContractId.set(parsed.data.id, { name: row.setName, minted: row.mintedTokens ?? null, captured });
    }
  }

  // applyProposal, engine half: the minted and captured layers register before
  // validation, then child stubs, then the workspace record.
  if (!isolated) {
    setMintedTokens(proposal.mintedTokens && proposal.mintedTokens.count > 0 ? proposal.mintedTokens : null);
    setCapturedTokens(captured);
    setChildStubs(proposal.childStubs ?? null);
  }
  const contractText = JSON.stringify(proposal.contract, null, 2);
  if (!isolated && !(family && 'recorded' in family && family.recorded)) {
    recordImport({
      name: proposal.setName,
      contractId: String((proposal.contract as { id?: unknown }).id ?? ''),
      source,
      contractText,
      receipts: receipts(),
      ...(proposal.mintedTokens && proposal.mintedTokens.count > 0 ? { mintedTokens: proposal.mintedTokens } : {}),
      ...(captured && captured.count > 0 ? { capturedTokens: captured } : {}),
      ...(proposal.childStubs && proposal.childStubs.length > 0 ? { childStubs: proposal.childStubs } : {}),
    });
  }

  // "Prepare React library": only a valid contract can be packaged.
  const validation = validateContractText(contractText, { drawnVariants: 'react-runtime' }, context);
  if (validation.status !== 'valid') {
    const detail = 'issues' in validation ? JSON.stringify((validation as { issues?: unknown }).issues).slice(0, 2000) : validation.status;
    throw Error(`figma-to-react-contract-not-valid: ${validation.status}: ${detail}`);
  }
  const tokenSource = context?.tokens ?? activeTokens();
  const scope = linkedImportScope(validation.contract, validation.contracts, context?.layersByContractId ?? sessionRegistry().layersByContractId, tokenSource.inventory);
  return {
    request: {
      rootId: validation.contract.id,
      contracts: reactLibraryFamily(validation.contract, validation.contracts),
      tokens: applyLinkedScope(tokenSource.tree, scope),
      icons: [...icons],
    },
    setName: proposal.setName,
    ...(validation.contract.semantics.button ? { buttonDeclaration: options.figmaButton ? 'system-profile' as const : 'native-metadata' as const } : {}),
    proposed: batch.proposals.map(p => p.setName),
    skipped: batch.skipped.map(s => ({ setName: s.setName, reason: s.reason })),
    notes: [...(proposal.notes ?? []).map(String), CAPTURED_ALIAS_LIMIT,...identities.names.map(n=>`Native variable ${n.id} (${n.name}) retains its separate identity at ${n.allocatedName}; historical lineage does not merge variables.`)],
  };
}
