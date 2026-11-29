/**
 * Contract-editor validation — the same two refusal layers the generator
 * applies, run live: ContractSchema (zod, shown exactly as zod reports) and
 * validateContract + generateCss (the named violations emitReact refuses on).
 */
import {
  ContractSchema,
  generateCss,
  validateContract,
  type Contract,
} from '../../../core/index.js';
import { contractsById, icons } from './data.js';
import type { RefusalIssue } from './refusal-lines.js';
import { sessionRegistry, contractsInSession, type SessionRegistry } from './session-registry.js';
import { activeChildStubs } from './stub-contracts.js';
import { activeTokens, type TokenSource } from './token-source.js';
import { linkedImportScope, applyLinkedScope } from './linked-scope.js';

export type ValidationResult =
  | { status: 'empty' }
  | { status: 'json-error'; message: string }
  | { status: 'schema-error'; issues: string[]; details: RefusalIssue[] }
  | {
      status: 'violations';
      contract: Contract;
      contracts: Map<string, Contract>;
      issues: string[];
      details: RefusalIssue[];
    }
  | { status: 'valid'; contract: Contract; contracts: Map<string, Contract> };

export type ValidationContext = Pick<SessionRegistry, 'contracts' | 'layersByContractId'> & { tokens: TokenSource };

export function validateContractText(text: string, surface?: Parameters<typeof validateContract>[4], context?: ValidationContext): ValidationResult {
  if (!text.trim()) return { status: 'empty' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return { status: 'json-error', message: e instanceof Error ? e.message : String(e) };
  }
  const parsed = ContractSchema.safeParse(raw);
  if (!parsed.success) {
    // Keep zod's structured paths alongside the display strings — the editor
    // resolves them to lines (refusal-lines.ts) for click-to-scroll.
    const details: RefusalIssue[] = parsed.error.issues.map((i) => ({
      text: `${i.path.length ? i.path.join('.') : '(root)'}: ${i.message}`,
      path: i.path.filter((p): p is string | number => typeof p !== 'symbol'),
    }));
    return { status: 'schema-error', issues: details.map((d) => d.text), details };
  }
  const contract = parsed.data;
  // Imported/edited contracts join the known set so their composition refs
  // (and self-references) resolve the way the repo's contracts do.
  // SESSION contracts (dump v1.5 linking): everything imported earlier this
  // session joins the render scope, so a composite that LINKED to a prior
  // import renders the child's real anatomy instead of "no contract in
  // scope" (field failure: imported-to-imported refs rendered hollow — the
  // workspace was a display log, never a scope).
  const session = context ? undefined : sessionRegistry();
  const contracts = context ? new Map([...context.contracts, [contract.id, contract]]) : contractsInSession(contractsById, session!, contract);
  // Auto-proposed child STUBS (labeled provisional in the receipts) fill ids
  // that would otherwise refuse "no contract in scope" — never overriding a
  // repo contract, a session contract, or the contract in the editor (field
  // case: CBDS ds.icon). The CURRENT contract's stubs first, then session
  // entries' stubs.
  for (const [id, stub] of context ? [] : activeChildStubs()?.stubs ?? []) {
    if (!contracts.has(id)) contracts.set(id, stub);
  }
  for (const [id, stub] of session?.stubs ?? []) {
    if (!contracts.has(id)) contracts.set(id, stub);
  }
  const errors: string[] = [];
  validateContract(contract, contracts, errors, icons, surface);
  // Pass the active values as well as their names: value-dependent checks
  // (including tracked text sizing) need the same trees the emitters receive.
  const tokens = context?.tokens ?? activeTokens();
  const linked = linkedImportScope(contract, contracts, context?.layersByContractId ?? session!.layersByContractId, tokens.inventory);
  generateCss(contract, new Set([...tokens.inventory, ...linked.paths]), errors, applyLinkedScope(tokens.tree, linked), contracts);
  if (errors.length > 0) {
    return {
      status: 'violations',
      contract,
      contracts,
      issues: errors,
      // Generator messages carry no structured path — the line resolver
      // anchors on the offending value the message quotes.
      details: errors.map((text) => ({ text })),
    };
  }
  return { status: 'valid', contract, contracts };
}
