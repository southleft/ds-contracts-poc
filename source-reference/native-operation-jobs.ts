import {createNativeJournalReplayMemo} from './native-journal-replay-memo.js';
import {withObservedFamilyPreparation,withObservedFamilyCommandPreparation,assertOutsideObservedFamilyCommandPreparation} from './react-observed-family.js';
import {isReactObservedFamilyNativeRequest,reactObservedFamilyReservation,prepareReactObservedFamilyNativePlan,type ReactObservedFamilyNativeRequest} from './react-observed-family-native.js';
import {isReactAuthoredOperationRequest as isReactAuthoredNativeRequest,reactAuthoredNativeReservation,type ReactAuthoredStateApiNativeRequest,
  reactAuthoredOwnershipAnchor,type ReactAuthoredOperationRequest as ReactAuthoredNativeRequest} from './react-authored-native-request.js';
import type {prepareReactAuthoredNativePlan} from './react-authored-native-plan.js';
import {isPreparedLibraryNativeRequest, preparedLibraryNativeReservation, type PreparedLibraryNativeRequest} from './prepared-library-native-request.js';
import {declaredLibraryFontRefusal,preflightLibraryFonts} from './prepared-library-fonts.js';
import type {prepareReactLibraryNativePlan} from '../playground/server/react-library-native.js';
import {nativeGraphVariants} from '../core/native-prepared-library.js';
import {emitNativePartialReadbackScript,verifyNativePartialReadback,type NativePartialObservation} from '../core/native-partial-observation.js';
import {emitNativeLibraryReplacementReadbackScript,prepareNativeLibraryReplacement,wrapNativeLibraryReplacement,type NativeLibraryReplacement} from '../core/native-library-replacement.js';
import { isNativeSourcePin, nativeSourcePinCase, nativeSourcePinReference, type NativeSourcePin } from './native-source-succession.js';
import {isReactStateApiNativeRequest,reactStateApiNativeReservation,type ReactStateApiNativeRequest} from './react-state-api-native-request.js';
import type {prepareReactStateApiNativePlan} from './react-state-api-native-plan.js';
import {nativeDefaultFillRepairBaseline} from '../core/native-contract-default-fill-update.js';
import {rebaseComparisonCreation} from '../core/native-comparison-main-migration.js';
import {prepareNativeComparisonMigrationRepair} from '../core/native-comparison-migration-repair.js';
import {assertOutsideEvidenceSnapshot,evidenceReadOnce,readSnapshotValue,type EvidenceReadEntry} from './evidence-read-snapshot.js';
import {refreshedComparisonPlan,type ReactComparisonRefresh} from './react-comparison-refresh.js';
import { prepareNativeComparisonFrameRepair, prepareNativeComparisonRepair, emitNativeComparisonRepairScript, nativeComparisonRepairMatches, type NativeComparisonRepairPlan } from '../core/native-comparison-repair.js';
import { emitNativeComparisonRecoveryReadbackScript, prepareNativeComparisonRecovery, type PreparedNativeComparisonRecovery } from '../core/native-comparison-recovery.js';
import { isReactInitialNativeRequest, reactInitialNativeReservation, type ReactInitialNativeRequest } from './react-initial-native-request.js';
import type { prepareReactInitialNativePlan } from './react-initial-native-plan.js';
import { isReactComparisonRequest, isReactComparisonParentUpdate, reactComparisonReservation, type ReactComparisonRequest, type ReactComparisonBirth, type ReactComparisonParentUpdate } from './react-comparison-request.js';
import type { NativeTemplateConsumerInput } from '../core/native-template-value-consumers.js';
import type { prepareReactComparisonPlan } from './react-comparison-plan.js';
import { emitNativeContractComparisonReadbackScript, verifyNativeContractComparisonReadback, type NativeContractComparisonObservationInput } from '../core/native-contract-comparison-observation.js';
/** Durable, server-owned source-native operations. Transport executes the
 * returned command; it cannot choose its target, scope, script or expectations.
 * A native acknowledgement is retained before a separate observation is issued.
 * This first stage qualifies tokens only, never component fidelity or a Contract.
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  closeSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import path from "node:path";
import {
  collectNativeImages,
  collectExpectedNativeImages,
  type NativeImageObservation,
} from "./native-operation-images.js";
import { canonicalJson, revisionOf } from "../core/contract-provenance.js";
import {
  verifyNativeTokenContextReceipt,
  type NativeTokenIdentity,
} from "../core/native-token-context.js";
import {
  emitNativeInspectionReadbackScript,
  verifyNativeInspectionReadback,
  type NativeSourceObservationInput,
  type NativeInspectionInput,
  type NativeContractObservationInput,
} from "../core/native-source-observation.js";
import type { NativeSourceWriteContext } from "../core/native-source-write.js";
import {emitNativeTemplateGraphScript,emitNativeTemplateGraphReadbackScript,type NativeTemplateGraphIdentity} from '../core/native-root-text-template-graph-native.js';
import {acceptTemplateGraphAllocation,observeTemplateGraph} from './native-template-operation.js';
import {
  emitNativeTokenContextReadbackScript,
  emitNativeTokenContextScript,
  type NativeTokenCreationResult,
  type NativeTokenReadbackResult,
} from "../core/token-set.js";
import {
  isBindingEvidenceRequest,
  type BindingEvidenceRequest,
} from "./binding-evidence.js";
import type { VerifiedCandidateVisual } from "./candidate-jobs.js";
import type { CandidatePreparationReport } from "./candidate-report.js";
import { readCandidateVisualTokens } from "./candidate-visual-report.js";
import {
  prepareNativeSourceInspectionPlan,
  buildNativeSourceComponentWrite,
} from "./native-source-plan.js";
import { readVerifiedRuntimeArtifact } from "./runtime-artifact.js";
import type { prepareReactNativePlan } from './react-native-plan.js';
import { isReactNativeRequest, reactNativeReservation, type ReactNativeRequest } from './react-native-request.js';
import type { prepareReactCallerNativePlan } from './react-caller-native-plan.js';
import {validNativeGraphCreation} from '../core/native-graph-creation.js';
import { isReactCallerNativeRequest, reactCallerNativeReservation, type ReactCallerNativeRequest } from './react-caller-native-request.js';

import { DEFAULT_REACT_FIGMA_FILE_KEY, reactFigmaFileKey, validFigmaFileKey } from './figma-target.js';
/** The current owner-approved writable target. A request/plan cannot override it. */
export const SOURCE_NATIVE_FILE_KEY = "byMp6lt0Ij9b2QbkDGFwBh";
/** Owner-supplied evaluation file: the default target for new React
 * operation identities when the app is not given the user's own file. */
export const REACT_NATIVE_FILE_KEY = DEFAULT_REACT_FIGMA_FILE_KEY;
const POLICY = {
  version: 1,
  fileKey: SOURCE_NATIVE_FILE_KEY,
  ownership: "new-operation-only",
} as const;
type SourcePlan = ReturnType<typeof prepareNativeSourceInspectionPlan>;
type FamilyPlan = ReturnType<typeof prepareReactObservedFamilyNativePlan>;
const isFamilyPlan = (p: Plan): p is FamilyPlan => 'kind' in p.plan && p.plan.kind === 'react-observed-family-draft-inspection';
type ReactPlan = ReturnType<typeof prepareReactNativePlan>;
type CallerGraphPlan = ReturnType<typeof prepareReactCallerNativePlan>;
type ComparisonPlan = ReturnType<typeof prepareReactComparisonPlan>;
type InitialPlan = ReturnType<typeof prepareReactInitialNativePlan>;
type StateApiPlan = ReturnType<typeof prepareReactStateApiNativePlan>;
type LibraryPlan = ReturnType<typeof prepareReactLibraryNativePlan>;
type AuthoredPlan = ReturnType<typeof prepareReactAuthoredNativePlan>;
const isAuthoredPlan = (p: Plan): p is AuthoredPlan => 'kind' in p.plan && p.plan.kind === 'react-authored-draft-inspection';
type Plan = FamilyPlan | AuthoredPlan | SourcePlan | ReactPlan | CallerGraphPlan | ComparisonPlan | InitialPlan | StateApiPlan | LibraryPlan;
const isLibraryPlan = (p: Plan): p is LibraryPlan => 'kind' in p.plan && p.plan.kind === 'prepared-library-native-inspection';
const templateGraphPlan = (p: Plan) => 'templateGraph' in p.plan ? p.plan.templateGraph : undefined;
const isStateApiPlan = (p: Plan): p is StateApiPlan => 'kind' in p.plan && p.plan.kind === 'react-state-api-draft-inspection';
const isInitialPlan = (p: Plan): p is InitialPlan => 'kind' in p.plan && p.plan.kind === 'react-initial-draft-inspection';
const isComparisonPlan = (p: Plan): p is ComparisonPlan => 'kind' in p.plan && p.plan.kind === 'react-content-comparison';
type OperationRequest = ReactObservedFamilyNativeRequest | ReactAuthoredNativeRequest | PreparedLibraryNativeRequest | BindingEvidenceRequest | ReactNativeRequest | ReactCallerNativeRequest | ReactComparisonRequest | ReactInitialNativeRequest | ReactStateApiNativeRequest;
const validRequest = (v: unknown): v is OperationRequest => isReactObservedFamilyNativeRequest(v) || isReactAuthoredNativeRequest(v) || isPreparedLibraryNativeRequest(v) || isReactStateApiNativeRequest(v) || isBindingEvidenceRequest(v) || isReactNativeRequest(v) || isReactCallerNativeRequest(v) || isReactComparisonRequest(v) || isReactInitialNativeRequest(v);
const reservation = (r: OperationRequest) => isReactObservedFamilyNativeRequest(r) ? reactObservedFamilyReservation(r) : isReactAuthoredNativeRequest(r) ? reactAuthoredNativeReservation(r) : isPreparedLibraryNativeRequest(r) ? preparedLibraryNativeReservation(r) : isReactStateApiNativeRequest(r) ? reactStateApiNativeReservation(r) : isReactInitialNativeRequest(r) ? reactInitialNativeReservation(r) : isReactComparisonRequest(r) ? reactComparisonReservation(r) : isReactCallerNativeRequest(r) ? reactCallerNativeReservation(r) : isReactNativeRequest(r) ? reactNativeReservation(r) : r.baseline.id;
const reactRequest = (r: OperationRequest) => isReactObservedFamilyNativeRequest(r) || isReactAuthoredNativeRequest(r) || isPreparedLibraryNativeRequest(r) || isReactStateApiNativeRequest(r) || isReactNativeRequest(r) || isReactCallerNativeRequest(r) || isReactComparisonRequest(r) || isReactInitialNativeRequest(r);
/** The policy a NEW operation records. React operations target the user's
 * configured file (DS_CONTRACTS_FIGMA_FILE), else the evaluation file. */
const policyFor = (r: OperationRequest) => ({ ...POLICY, fileKey: reactRequest(r) ? reactFigmaFileKey() : SOURCE_NATIVE_FILE_KEY });
/** A recorded policy stays valid for its operation: React operations keep the
 * file they were created with; source inspection only ever targets Scratch. */
const recordedPolicyValid = (policy: unknown, r: OperationRequest) => {
  if (!object(policy)) return false;
  const p = policy as { fileKey?: unknown };
  return same({ ...policy, fileKey: null }, { ...POLICY, fileKey: null }) &&
    (reactRequest(r) ? validFigmaFileKey(p.fileKey) : p.fileKey === SOURCE_NATIVE_FILE_KEY);
};
const isReactPlan = (p: Plan): p is FamilyPlan | AuthoredPlan | ReactPlan | CallerGraphPlan | InitialPlan | StateApiPlan => isFamilyPlan(p) || isAuthoredPlan(p) || 'kind' in p.plan && (p.plan.kind === 'react-root-draft-inspection' || p.plan.kind === 'react-caller-graph-draft-inspection' || p.plan.kind === 'react-initial-draft-inspection' || p.plan.kind === 'react-state-api-draft-inspection');
const isMainPlan = (p: Plan): p is FamilyPlan | AuthoredPlan | ReactPlan | CallerGraphPlan | InitialPlan | StateApiPlan | LibraryPlan => isReactPlan(p) || isLibraryPlan(p);
type Pin = { id: string; reportSha256: string };
type LibraryPin = { id: string; inputSha256: string; tarballSha256: string };
type SourcePins = { visual: Pin; preparation: Pin; artifact?: never };
type LibraryPins = { artifact: LibraryPin; visual?: never; preparation?: never };
export type NativeOperationPreparation<P extends Plan = SourcePlan> = {
  plan: P;
  sourceCompatibility?: 'identity-opacity-omission';
} & (P extends LibraryPlan ? LibraryPins : SourcePins);
export type NativeOperationPhase =
  "token-create" | "token-readback" | "component-create" | "component-readback" | "partial-component-readback"
  | "library-replacement-readback" | "library-replacement-apply"
  | "update-preflight-readback" | "update-apply" | "update-readback" | "comparison-recovery-readback" | "comparison-recovery-apply" | "comparison-repair-preflight-readback" | "comparison-repair-apply";
export interface NativeOperationComponentContext {
  operation: NativeSourceWriteContext["operation"];
  tokens: NativeSourceWriteContext["tokens"];
  planRevision: string;
  journalRevision: string;
  comparisonRecovery?: PreparedNativeComparisonRecovery;
  templateGraph?: NativeSourceWriteContext['templateGraph'];
}
export interface NativeOperationCommand {
  version: 1;
  kind: "SOURCE-NATIVE-OPERATION";
  operationId: string;
  phase: NativeOperationPhase;
  attemptId: string;
  nonce: string;
  fileKey: string;
  planRevision: string;
  scriptSha256: string;
  readOnly: boolean;
  script: string;
  /** Optional read-only protocol, pinned independently of executable bytes. */
  fixedCrossSizeReadback?: NativeContractObservationInput['fixedCrossSizeReadback'];
}
export interface NativeOperationResult {
  version: 1;
  operationId: string;
  phase: NativeOperationPhase;
  attemptId: string;
  nonce: string;
  fileKey: string;
  planRevision: string;
  scriptSha256: string;
  result:
    | NativeTokenCreationResult
    | NativeTokenReadbackResult
    | Record<string, unknown>;
}
/** A durable journal acknowledgment, never source or native qualification. */
export interface NativeOperationReceipt {
  status: 'result-recorded';
  id: string;
  attemptId: string;
  nativeQualification: 'unqualified';
}
export interface NativeOperationSnapshot {
  graphVerification?: 1 | 2;
  preparedLibrary?: {artifactId: string; mode: 'light' | 'dark'; brand: string};
  sizingObservation?: { status: 'pending' | 'observed' | 'refused'; nodeCount: number };
  comparisonBaselineRefreshed?: boolean;
  id: string;
  componentName?: string;
  sourceOwnedContent?: boolean;
  comparisonWidth?: number;
  /** Observed containing width framing a fill-width root; never the main's size. */
  comparisonContainerWidth?: number;
  canResumeComparison?: boolean;
  canInspectPartial?: boolean;
  partialObservation?: NativePartialObservation & {attemptId:string};
  canReviewLibraryReplacement?: boolean;
  libraryReplacement?: {revision:string;nodeCount:number;variableCount:number;componentCount:number;rootVariants:number};
  libraryReplacementOutcome?: {status:string;retiredNodeCount:number};
  comparisonRepair?: {changes: NativeComparisonRepairPlan["changes"]};
  operation: "source-native-inspection";
  phase:
    | "prepared"
    | "awaiting-native-result"
    | "tokens-created"
    | "partial-allocation"
    | "creation-refused"
    | "creation-invalid"
    | "tokens-observed"
    | "observation-refused"
    | "components-created"
    | "component-structure-observed"
    | "component-observation-refused"
    | "component-creation-refused"
    | "component-creation-invalid"
    | "comparison-recovery-observed"
    | "comparison-recovery-refused"
    | "comparison-repair-observed"
    | "comparison-repair-refused"
    | "component-partial-allocation"
    | "library-replacement-observed"
    | "library-replacement-refused"
    | "library-replacement-unknown"
    | "evidence-unavailable";
  structuralObservation?: {
    scope: "supported-structure";
    status: "supported-structure-observed" | "supported-comparison-structure-observed" | "refused";
    limitations: string[];
    /** Named verifier boundaries only; node IDs and receipt metadata stay private. */
    refusalReasons?: string[];
  };
  imageObservation?: NativeImageObservation & { attemptId: string };
  pendingPhase?: NativeOperationPhase;
  nativeOutcome?: "unknown";
  sourceCurrent: boolean;
  sourceCompilerRecompiled?: boolean;
  sourceCompatibility?: 'identity-opacity-omission';
  acceptedContract: null;
  nativeQualification: "unqualified";
  counters: {
    variants: number;
    sourceCases: number;
    loweredCases: number;
    variables: number;
  };
  problems: string[];
}
type Header = (SourcePins | LibraryPins) & {
  version: 1;
  id: string;
  startedAt: string;
  request: OperationRequest;
  policy: ReturnType<typeof policyFor>;
  planRevision: string;
  planSha256: string;
  tokenScriptSha256: string;
}
type Dispatch = Omit<NativeOperationCommand, "script"> & { script: string };
type Event = {
  version: 1;
  sequence: number;
  previousSha256: string;
  recordedAt: string;
} & (
  | { kind: "dispatch"; command: Dispatch; comparisonRepair?: NativeComparisonRepairPlan; comparisonRefresh?: ReactComparisonRefresh; libraryReplacementPlan?: LibraryPlan }
  | { kind: "result"; envelope: NativeOperationResult }
  | { kind: "abandon-observation"; attemptId: string }
  | { kind: "retry-refused-creation" }
);
interface State {
  fixedCrossSizeReadback?: NativeContractObservationInput['fixedCrossSizeReadback'];
  phase: NativeOperationSnapshot["phase"];
  identity?: NativeTokenIdentity;
  templateGraphIdentity?: NativeTemplateGraphIdentity;
  componentCreation?: Record<string, any>;
  allocationAnchor?: NativeSourceObservationInput["allocationAnchor"];
  componentObservation?: ReturnType<typeof verifyNativeInspectionReadback> | ReturnType<typeof verifyNativeContractComparisonReadback>;
  imageReadback?: NativeOperationResult;
  pending?: NativeOperationCommand;
  problems: string[];
  dispatchedCreate: boolean;
  dispatchedComponent: boolean;
  partialCreation?: Record<string, any>;
  partialObservation?: NativePartialObservation & {attemptId:string};
  recovery?: PreparedNativeComparisonRecovery;
  recoveryWritten?: boolean;
  comparisonRepair?: NativeComparisonRepairPlan;
  comparisonMigration?:NativeComparisonRepairPlan;
  repairWritten?: boolean;
  repairRevisionsWritten?: string[];
  comparisonRefresh?: ReactComparisonRefresh;
  libraryReplacementPlan?: LibraryPlan;
  libraryReplacement?: NativeLibraryReplacement;
  libraryReplacementWritten?: boolean;
  libraryReplacementWriteRevisions?: string[];
  libraryReplacementLastClaim?: string;
  libraryReplacementOutcome?: {status:string;retiredNodeCount:number};
}
export interface NativeOperationJobsOptions {
  observedFamily?: {
    prepare(request:ReactObservedFamilyNativeRequest,operation:{id:string;fileKey:string}):NativeOperationPreparation<FamilyPlan>;
    buildComponent(request:ReactObservedFamilyNativeRequest,context:NativeOperationComponentContext):{planRevision:string;script:string};
  };
  preparedLibrary?: {
    prepare(request: PreparedLibraryNativeRequest, operation: {id: string; fileKey: string}): NativeOperationPreparation<LibraryPlan>;
    buildComponent(request: PreparedLibraryNativeRequest, context: NativeOperationComponentContext): {planRevision: string; script: string};
  };
  reactStateApi?: {
    prepare(request:ReactStateApiNativeRequest,operation:{id:string;fileKey:string}):NativeOperationPreparation<StateApiPlan>;
    buildComponent(request:ReactStateApiNativeRequest,context:NativeOperationComponentContext):{planRevision:string;script:string};
  };
  reactInitial?: {
    prepare(request: ReactInitialNativeRequest, operation: { id: string; fileKey: string }): NativeOperationPreparation<InitialPlan>;
    buildComponent(request: ReactInitialNativeRequest, context: NativeOperationComponentContext): { planRevision: string; script: string };
  };
  reactComparison?: {
    refresh?(request: ReactComparisonRequest, operation: { id: string; fileKey: string }): ReactComparisonRefresh;
    prepare(request: ReactComparisonRequest, operation: { id: string; fileKey: string }): NativeOperationPreparation<ComparisonPlan>;
    buildComponent(request: ReactComparisonRequest, context: NativeOperationComponentContext): { planRevision: string; script: string };
  };
  react?: {
    /** The sealed source observation an existing operation follows today. A
     * recorded succession may replace the creation pin; absent, it is the pin. */
    effectiveSource?(id: string, original: NativeSourcePin): NativeSourcePin;
    updatedObservation?(id: string, purpose?: 'caller'): { input: import('../core/native-source-observation.js').NativeContractObservationInput;
      receipt: import('../core/native-source-observation.js').NativeSourceReadback; parentUpdate?:ReactComparisonParentUpdate } | undefined;
    prepare(request: ReactNativeRequest, operation: { id: string; fileKey: string }): NativeOperationPreparation<ReactPlan>;
    buildComponent(request: ReactNativeRequest, context: NativeOperationComponentContext): { planRevision: string; script: string };
  };
  reactAuthored?: {
    prepare(request: ReactAuthoredNativeRequest, operation: {id:string;fileKey:string}): NativeOperationPreparation<AuthoredPlan>;
    buildComponent(request: ReactAuthoredNativeRequest, context: NativeOperationComponentContext): {planRevision:string;script:string};
  };
  reactCaller?: {
    prepare(request: ReactCallerNativeRequest, operation: { id: string; fileKey: string }): NativeOperationPreparation<CallerGraphPlan>;
    buildComponent(request: ReactCallerNativeRequest, context: NativeOperationComponentContext): { planRevision: string; script: string };
  };
  /** Trusted in-process preparer. Reopens latest visual/source/runtime evidence
   * and compiles it for this exact host-allocated operation. Never an HTTP input. */
  prepare(
    request: BindingEvidenceRequest,
    operation: { id: string; fileKey: string },
  ): NativeOperationPreparation;
  /** Host-authenticated source rederivation and existing shared renderer. */
  buildComponent?(
    request: BindingEvidenceRequest,
    context: NativeOperationComponentContext,
  ): { planRevision: string; script: string };
}

const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const HASH = /^[a-f0-9]{64}$/;
const REVISION = /^sha256:[a-f0-9]{64}$/;
// These are named branches before the first native allocation in the shared
// writer. A generic API exception may have happened during creation and is
// not proof of zero side effects, even when no allocated ID was returned.
const PREALLOCATION_REFUSALS = new Set([
  "native-token-write-file-mismatch",
  "native-token-write-api-unavailable",
  "native-token-write-inventory-unreadable",
  "native-token-write-collection-name-collision",
  "native-token-write-scope-collision",
  "native-token-write-ownership-unreadable",
]);
const same = (a: unknown, b: unknown) => canonicalJson(a) === canonicalJson(b);
const sha = (bytes: string | Buffer) =>
  createHash("sha256").update(bytes).digest("hex");
const encode = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const object = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === "object" && !Array.isArray(value);
function fail(code: string): never {
  throw Error(`native-operation-${code}`);
}
const pin = (value: unknown): value is Pin =>
  object(value) &&
  UUID.test(value.id) &&
  HASH.test(value.reportSha256) &&
  Object.keys(value).length === 2;
const libraryPin = (value: unknown): value is LibraryPin => object(value) &&
  Object.keys(value).sort().join(',') === 'id,inputSha256,tarballSha256' &&
  typeof value.id === 'string' && HASH.test(value.id) &&
  typeof value.inputSha256 === 'string' && HASH.test(value.inputSha256) &&
  typeof value.tarballSha256 === 'string' && HASH.test(value.tarballSha256);
const validEvidence = (value: SourcePins | LibraryPins, request: OperationRequest) =>
  isPreparedLibraryNativeRequest(request)
    ? libraryPin(value.artifact) && value.artifact.id === request.artifactId && value.visual === undefined && value.preparation === undefined
    : value.artifact === undefined && pin(value.visual) && pin(value.preparation);
const evidencePins = (value: SourcePins | LibraryPins): SourcePins | LibraryPins => value.artifact
  ? {artifact: value.artifact} : {visual: value.visual!, preparation: value.preparation!};
const date = (value: unknown): value is string =>
  typeof value === "string" && new Date(value).toISOString() === value;

/** Production preparer: it only reads the manager's already verified private
 * artifact. The retained source runtime is never imported or executed here. */
export function prepareVerifiedNativeOperation(
  repoRoot: string,
  selected: VerifiedCandidateVisual,
  operation: { id: string; fileKey: string },
): NativeOperationPreparation {
  const source = readVerifiedNativeSource(repoRoot, selected);
  return {
    visual: { id: selected.id, reportSha256: selected.reportSha256 },
    preparation: {
      id: selected.preparation.id,
      reportSha256: selected.preparation.reportSha256,
    },
    plan: prepareNativeSourceInspectionPlan({ operation, source }),
  };
}

export function prepareVerifiedNativeComponentWrite(
  repoRoot: string,
  selected: VerifiedCandidateVisual,
  context: NativeOperationComponentContext,
) {
  if (context.operation.fileKey !== SOURCE_NATIVE_FILE_KEY)
    fail("write-policy-refused");
  return buildNativeSourceComponentWrite({
    source: readVerifiedNativeSource(repoRoot, selected),
    operation: context.operation,
    tokens: context.tokens,
    expectedPlanRevision: context.planRevision,
  });
}

function readVerifiedNativeSource(
  repoRoot: string,
  selected: VerifiedCandidateVisual,
) {
  if (
    selected.report.version !== 3 ||
    selected.report.status !== "measured-candidate"
  )
    fail("visual-unavailable");
  const preparation = selected.preparation;
  const report = preparation.report as CandidatePreparationReport;
  const revision = report.runtime.artifactRevision;
  if (!REVISION.test(revision)) fail("runtime-unavailable");
  const artifact = readVerifiedRuntimeArtifact(
    path.join(preparation.directory, "runtime", revision.slice(7)),
    revision,
  );
  return {
    preparation: { ...preparation, report },
    selection: selected.selection,
    expectedReportRevision: revisionOf(selected.report),
    tokens: readCandidateVisualTokens(repoRoot),
    artifact: {
      artifactRevision: artifact.artifactRevision,
      interfaceRevision: artifact.interfaceRevision,
      registrationTag: artifact.registrationTag,
      interface: artifact.manifest.interface,
      stylesheets: artifact.manifest.files
        .filter((f) => f.kind === "stylesheet")
        .map((f) => f.path),
    },
  };
}

export function createNativeOperationJobs(
  repoRoot: string,
  options: NativeOperationJobsOptions,
) {
  const prepareInput = (request: OperationRequest, operation: {id: string; fileKey: string}): NativeOperationPreparation<Plan> => {
    if(isReactObservedFamilyNativeRequest(request)) {
      if(!options.observedFamily)fail('react-family-adapter-unavailable');
      return options.observedFamily.prepare(request,operation);
    }
    if (isReactAuthoredNativeRequest(request)) {
      if (!options.reactAuthored) fail('react-authored-adapter-unavailable');
      return options.reactAuthored.prepare(request,operation);
    }
    if (isPreparedLibraryNativeRequest(request)) {
      if (!options.preparedLibrary) fail('prepared-library-adapter-unavailable');
      return options.preparedLibrary.prepare(request, operation);
    }
    if(isReactStateApiNativeRequest(request)) {
      if(!options.reactStateApi)fail('react-state-api-adapter-unavailable');
      return options.reactStateApi.prepare(request,operation);
    }
    if (isReactInitialNativeRequest(request)) {
      if (!options.reactInitial) fail('react-initial-adapter-unavailable');
      return options.reactInitial.prepare(request, operation);
    }
    if (isReactComparisonRequest(request)) {
      if (!options.reactComparison) fail('react-comparison-adapter-unavailable');
      return withObservedFamilyPreparation(()=>options.reactComparison!.prepare(request, operation));
    }
    if (isReactCallerNativeRequest(request)) {
      if (!options.reactCaller) fail('react-caller-adapter-unavailable');
      return options.reactCaller.prepare(request, operation);
    }
    if (isReactNativeRequest(request)) {
      if (!options.react) fail('react-adapter-unavailable');
      return options.react.prepare(request, operation);
    }
    return options.prepare(request, operation);
  };
  const privateRoot = path.join(repoRoot, "private");
  const root = path.join(privateRoot, "source-native-app");
  const operations = path.join(root, "operations"),
    baselines = path.join(root, "baselines");
  const present = (target: string) => {
    try {
      lstatSync(target);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw error;
    }
  };
  const dir = (id: string) => {
    if (!UUID.test(id)) fail("id-invalid");
    return path.join(operations, id);
  };
  const ensure = (target: string, create = false) => {
    if (create && !present(target)) {
      mkdirSync(target, { mode: 0o700 });
      syncDir(path.dirname(target));
    }
    if (!lstatSync(target).isDirectory()) fail("directory-refused");
  };
  const directories = (create = false) => {
    for (const target of [privateRoot, root, operations, baselines])
      ensure(target, create);
  };
  const bytes = (file: string) => {
    // Every parent is one of our fixed directories, never supplied by a request.
    if (!lstatSync(file).isFile()) fail("artifact-refused");
    const data = readFileSync(file);
    if (data.length > 8 * 1024 * 1024) fail("artifact-too-large");
    return data;
  };
  const syncDir = (target: string) => {
    const fd = openSync(target, "r");
    try {
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  };
  const write = (file: string, value: string | Buffer) => {
    const fd = openSync(file, "wx", 0o600);
    try {
      writeFileSync(fd, value);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    syncDir(path.dirname(file));
  };
  const pointer = (baseline: string) => {
    if (!UUID.test(baseline)) fail("request-invalid");
    return path.join(baselines, `${baseline}.json`);
  };
  const priorBaseline = (baseline: string) => {
    for (const id of readdirSync(operations)) {
      if (!UUID.test(id)) continue;
      ensure(dir(id));
      const header = JSON.parse(
        bytes(path.join(dir(id), "operation.json")).toString(),
      ) as Header;
      if (!validRequest(header.request))
        fail("history-unavailable");
      if (reservation(header.request) === baseline) return true;
    }
    return false;
  };
  // fileKey is the operation's recorded file: policyFor(request) for a new
  // operation, header.policy.fileKey for a loaded one. The plan must name it.
  const validatePlan = (prepared: NativeOperationPreparation<Plan>, id: string, request: OperationRequest, fileKey: string) => {
    const plan = prepared.plan;
    if (
      !recordedPolicyValid({ ...POLICY, fileKey }, request) ||
      !validEvidence(prepared, request) ||
      !plan ||
      plan.plan.version !== 1 ||
      plan.revision !== revisionOf(plan.plan) ||
      plan.plan.acceptedContract !== null ||
      plan.plan.nativeQualification !== "unqualified" ||
      plan.plan.purpose !== "source-candidate-inspection" ||
      isReactPlan(plan) !== (isReactObservedFamilyNativeRequest(request) || isReactAuthoredNativeRequest(request) || isReactStateApiNativeRequest(request) || isReactNativeRequest(request) || isReactCallerNativeRequest(request) || isReactInitialNativeRequest(request)) ||
      isFamilyPlan(plan) !== isReactObservedFamilyNativeRequest(request) ||
      (isFamilyPlan(plan) && (!isReactObservedFamilyNativeRequest(request) ||
        !same(plan.plan.family,request.family) || plan.plan.referenceId!==request.referenceId ||
        !same(prepared.visual,{id:plan.plan.ownership.id,reportSha256:plan.plan.ownership.sha256}) ||
        !same(prepared.preparation,{id:plan.plan.ownership.id,reportSha256:request.family.recordSha256}))) ||
      isAuthoredPlan(plan) !== isReactAuthoredNativeRequest(request) ||
      (isAuthoredPlan(plan) && (!isReactAuthoredNativeRequest(request) || plan.plan.graphVerification !== 1 ||
        plan.plan.draftRevision !== request.draftRevision ||
        !same(prepared.visual,request.version!==1?{id:request.initial.id,reportSha256:request.initial.reportSha256}:
          {id:request.ownership.id,reportSha256:request.ownership.sha256}) ||
        !same(prepared.preparation,{id:request.version===3?request.stateApi.id:request.version===2?request.initial.id:request.ownership.id,reportSha256:request.draftRevision.slice(7)}))) ||
      isLibraryPlan(plan) !== isPreparedLibraryNativeRequest(request) ||
      (isLibraryPlan(plan) && (plan.plan.graphVerification !== 2 || prepared.sourceCompatibility !== undefined ||
        !isPreparedLibraryNativeRequest(request) || plan.plan.artifactId !== request.artifactId ||
        plan.plan.projection.source.artifactId !== request.artifactId ||
        !same(plan.plan.projection.context, {mode:request.mode,brand:request.brand}) ||
        !same(plan.plan.tokenInput.source, plan.plan.projection.source) ||
        !same(prepared.artifact, {id:plan.plan.artifactId, inputSha256:plan.plan.projection.source.inputSha256,
          tarballSha256:plan.plan.projection.source.tarballSha256}))) ||
      isInitialPlan(plan) !== isReactInitialNativeRequest(request) ||
      isStateApiPlan(plan) !== isReactStateApiNativeRequest(request) ||
      isComparisonPlan(plan) !== isReactComparisonRequest(request) ||
      (isReactCallerNativeRequest(request) && (!('graphComponents' in plan.plan) ||
        plan.plan.graphVerification !== request.graphVerification)) ||
      !same(plan.plan.operation, { id, fileKey }) ||
      plan.plan.tokenInput.fileKey !== fileKey ||
      plan.plan.tokenInput.scopeId !== `source-${id}`
    )
      fail("preparation-invalid");
  };
  const validatePreparation = (
    prepared: NativeOperationPreparation<Plan>,
    id: string,
    request: OperationRequest,
    fileKey: string,
  ) => {
    validatePlan(prepared, id, request, fileKey);
    const plan = prepared.plan;
    const graph = templateGraphPlan(plan);
    if (graph) {
      const compiled = emitNativeTemplateGraphScript(graph.input);
      if (!same(graph.input.tokens, plan.plan.tokenInput) || !same(compiled.graph, graph.graph) ||
          !same(compiled.graph.sourceTokens, plan.plan.tokenPreparation)) fail('template-graph-preparation-changed');
      return compiled.script;
    }
    const compiled = emitNativeTokenContextScript(plan.plan.tokenInput,isLibraryPlan(plan)&&!!plan.plan.nativeProfile?.conventions.includes('native-token-lineage'));
    if (!same(compiled.preparation, plan.plan.tokenPreparation))
      fail("token-preparation-changed");
    return isLibraryPlan(plan) ? preflightLibraryFonts(compiled.script,plan.plan.fonts,fileKey,plan.plan.tokenPreparation.revision) : compiled.script;
  };
  const correlate = (
    envelope: NativeOperationResult,
    command: NativeOperationCommand,
  ) => {
    if (
      !object(envelope) ||
      !object(envelope.result) ||
      !same(
        Object.keys(envelope).sort(),
        [
          "version",
          "operationId",
          "phase",
          "attemptId",
          "nonce",
          "fileKey",
          "planRevision",
          "scriptSha256",
          "result",
        ].sort(),
      )
    )
      fail("result-envelope-invalid");
    for (const key of [
      "version",
      "operationId",
      "phase",
      "attemptId",
      "nonce",
      "fileKey",
      "planRevision",
      "scriptSha256",
    ] as const)
      if (envelope[key] !== command[key]) fail("result-correlation-mismatch");
  };
  const acceptCreation = (
    result: NativeTokenCreationResult,
    plan: Plan,
  ): Pick<State, "phase" | "identity" | "templateGraphIdentity" | "problems"> => {
    const graph = templateGraphPlan(plan);
    if (graph) return acceptTemplateGraphAllocation(graph.input, graph.graph.revision, result);
    const invalid = {
      phase: "creation-invalid" as const,
      problems: ["native-operation-creation-result-invalid"],
    };
    if (
      !object(result) ||
      result.version !== 1 ||
      result.acceptedContract !== null ||
      result.nativeQualification !== "unqualified" ||
      result.preparationRevision !== plan.plan.tokenPreparation.revision ||
      result.receiptKind !== "creation-objects-only" ||
      !Array.isArray(result.problems) ||
      !["created-candidate", "partial-allocation", "refused"].includes(
        result.status,
      ) ||
      !object(result.allocation) ||
      !Array.isArray(result.allocation.variables) ||
      !Array.isArray(result.allocation.modes)
    )
      return invalid;
    if (result.status === "refused") {
      const fontRefusal=isLibraryPlan(plan) && declaredLibraryFontRefusal(result.problems[0],plan.plan.fonts) &&
        Object.keys(result).sort().join(',')==='acceptedContract,allocation,nativeQualification,preparationRevision,problems,receiptKind,status,version' &&
        Object.keys(result.allocation).sort().join(',')==='collection,modes,variables';
      return result.allocation.collection === null &&
        !result.creationIdentity &&
        !result.allocation.variables.length &&
        !result.allocation.modes.length &&
        result.problems.length === 1 &&
        (PREALLOCATION_REFUSALS.has(result.problems[0]) || fontRefusal)
        ? {
            phase: "creation-refused",
            problems: [fontRefusal ? result.problems[0] : "native-operation-native-creation-refused"],
          }
        : invalid;
    }
    if (!object(result.allocation.collection)) return invalid;
    const identity = result.creationIdentity;
    if (identity) {
      if (
        identity.origin !== "created" ||
        !same(identity.collection, result.allocation.collection) ||
        !same(identity.modes, result.allocation.modes) ||
        !same(identity.variables, result.allocation.variables)
      )
        return invalid;
      try {
        emitNativeTokenContextReadbackScript(plan.plan.tokenInput, identity);
      } catch {
        return invalid;
      }
    }
    if (
      result.status === "created-candidate" &&
      (!identity ||
        result.created !== plan.plan.tokenPreparation.variables.length ||
        result.problems.length)
    )
      return invalid;
    return {
      phase:
        result.status === "created-candidate"
          ? "tokens-created"
          : "partial-allocation",
      ...(identity ? { identity: structuredClone(identity) } : {}),
      problems:
        result.status === "partial-allocation"
          ? ["native-operation-partial-allocation-retained"]
          : [],
    };
  };
  const observe = (
    result: NativeTokenReadbackResult,
    identity: NativeTokenIdentity,
    plan: Plan,
    graphIdentity?: NativeTemplateGraphIdentity,
  ): Pick<State, "phase" | "problems"> => {
    const graph = templateGraphPlan(plan);
    if (graph) return observeTemplateGraph(graph.input, graphIdentity, result);
    if (
      !object(result) ||
      result.version !== 1 ||
      result.status !== "readback-collected" ||
      result.acceptedContract !== null ||
      result.nativeQualification !== "unqualified" ||
      result.receiptKind !== "independent-native-readback" ||
      result.preparationRevision !== plan.plan.tokenPreparation.revision ||
      !result.receipt ||
      !Array.isArray(result.problems) ||
      result.problems.length
    )
      return {
        phase: "observation-refused",
        problems: ["native-operation-readback-refused"],
      };
    const checked = verifyNativeTokenContextReceipt({
      input: plan.plan.tokenInput,
      expectedIdentity: identity,
      receipt: result.receipt,
    });
    return checked.status === "native-token-context-observed"
      ? { phase: "tokens-observed", problems: [] }
      : {
          phase: "observation-refused",
          problems: ["native-operation-native-token-drift"],
        };
  };
  /** A creation acknowledgement is allocation evidence, not readback. Check
   * its references and coverage before reporting components-created; never
   * qualify appearance/editability from this self-report. Raw invalid/partial
   * acknowledgements are still preserved in the immutable result event. */
  const acceptComponentCreation = (
    value: unknown,
    plan: Plan,
    id: string,
  ): Pick<State, "phase" | "problems"> => {
    const invalid = {
      phase: "component-creation-invalid" as const,
      problems: ["native-operation-component-result-invalid"],
    };
    if (
      !object(value) ||
      value.version !== 1 ||
      value.operationId !== id ||
      value.fileKey !== plan.plan.operation.fileKey ||
      value.acceptedContract !== null ||
      value.nativeQualification !== "unqualified" ||
      !Array.isArray(value.nodes) ||
      !Array.isArray(value.problems)
    )
      return invalid;
    if (
      value.status === "refused" &&
      value.allocationAttempted === false &&
      value.pageId === null &&
      value.target === null &&
      !value.nodes.length &&
      value.problems.length
    ) {
      return {
        phase: "component-creation-refused",
        problems: ["native-operation-component-write-refused"],
      };
    }
    if (
      value.status === "partial-or-unknown-allocation" &&
      value.allocationAttempted === true
    ) {
      return {
        phase: "component-partial-allocation",
        problems: ["native-operation-component-partial-allocation"],
      };
    }
    const textId = (x: unknown): x is string =>
      typeof x === "string" && x.length > 0 && x.length <= 512;
    if (isComparisonPlan(plan)) {
      const c = value.comparisons?.[0];
      if (value.status !== 'created-candidate' || value.allocationAttempted !== true || value.problems.length || value.target !== null ||
          value.variants !== undefined || !textId(value.pageId) || !textId(value.comparisonBoardId) ||
          value.nodes.some((n: unknown) => !object(n) || !textId(n.id) || !textId(n.type)) ||
          new Set(value.nodes.map((n: any) => n.id)).size !== value.nodes.length ||
          !Array.isArray(value.comparisons) || value.comparisons.length !== 1 || !object(c) || c.id !== plan.plan.comparison.caseId ||
          c.status !== 'created-comparison' || c.mainId !== plan.plan.comparison.mainId || !textId(c.instanceId) || c.slots?.length !== 1 ||
          !same(c.slots[0].specPath, plan.plan.comparison.slotSpecPath)) return invalid;
      const nodes = new Map(value.nodes.map((n: any) => [n.id, n.type]));
      if (nodes.get(value.pageId) !== 'PAGE' || nodes.get(value.comparisonBoardId) !== 'FRAME' ||
          nodes.get(c.instanceId) !== 'INSTANCE' || nodes.get(c.slots[0].nodeId) !== 'SLOT' ||
          !textId(c.slots[0].propertyKey) || !Array.isArray(c.slots[0].contentNodeIds) ||
          c.slots[0].contentNodeIds.length !== plan.plan.comparison.specs.length ||
          c.slots[0].contentNodeIds.some((id: string) => !nodes.has(id))) return invalid;
      return { phase: 'components-created', problems: [] };
    }
    if (
      value.status !== "created-candidate" ||
      value.allocationAttempted !== true ||
      value.problems.length ||
      !textId(value.pageId) ||
      !object(value.target) ||
      !textId(value.target.id) ||
      !textId(value.target.key) ||
      !Array.isArray(value.variants) ||
      value.variants.length !== nativeGraphVariants(plan.plan.component, isLibraryPlan(plan) ? 2 : 1).length ||
      !object(value.propertyDefinitions) ||
      (isMainPlan(plan) ? value.comparisons !== undefined || value.comparisonBoardId !== undefined :
        !Array.isArray(value.comparisons) || value.comparisons.length !== plan.plan.samples.cases.length || !textId(value.comparisonBoardId))
    )
      return invalid;
    if (
      value.nodes.some(
        (n: unknown) => !object(n) || !textId(n.id) || !textId(n.type),
      ) ||
      new Set(value.nodes.map((n: any) => n.id)).size !== value.nodes.length
    )
      return invalid;
    const nodes = new Map(value.nodes.map((n: any) => [n.id, n.type]));
    if (
      nodes.get(value.pageId) !== "PAGE" ||
      (!isMainPlan(plan) && nodes.get(value.comparisonBoardId) !== "FRAME") ||
      nodes.get(value.target.id) !== value.target.type ||
      !["COMPONENT", "COMPONENT_SET"].includes(value.target.type) ||
      value.variants.some(
        (v: any) =>
          !object(v) || nodes.get(v.id) !== "COMPONENT" || !textId(v.key),
      )
    )
      return invalid;
    if (isMainPlan(plan)) {
      if ('graphComponents' in plan.plan && (plan.plan.graphVerification !== undefined || value.graphVerification !== undefined) &&
          (plan.plan.graphVerification !== (isLibraryPlan(plan) ? 2 : 1) ||
            !validNativeGraphCreation(plan.plan.graphComponents, value, isLibraryPlan(plan) ? 2 : 1, 'observedLayout' in plan.plan ? plan.plan.observedLayout : undefined))) return invalid;
      return { phase: 'components-created', problems: [] };
    }
    const instanceIds: string[] = [];
    for (const [index, c] of value.comparisons.entries()) {
      const expected = plan.plan.samples.cases[index];
      if (!object(c) || c.id !== expected.id) return invalid;
      if (expected.status === "refused") {
        if (c.status !== "refused" || c.instanceId !== undefined)
          return invalid;
      } else {
        if (
          c.status !== "created-comparison" ||
          nodes.get(c.instanceId) !== "INSTANCE" ||
          !value.variants.some((v: any) => v.id === c.mainId) ||
          !Array.isArray(c.sourceParts) ||
          !Array.isArray(c.slots) ||
          c.sourceParts.some(
            (p: any) =>
              !object(p) || !nodes.has(p.nodeId) || !Array.isArray(p.partPath),
          ) ||
          c.slots.some(
            (s: any) =>
              !object(s) ||
              nodes.get(s.nodeId) !== "SLOT" ||
              !textId(s.propertyKey) ||
              !Array.isArray(s.contentNodeIds) ||
              s.contentNodeIds.some((n: unknown) => !nodes.has(n)),
          )
        )
          return invalid;
        instanceIds.push(c.instanceId);
      }
    }
    if (new Set(instanceIds).size !== instanceIds.length) return invalid;
    return { phase: "components-created", problems: [] };
  };
  const sizingReadbackScope = (state: State, plan: Plan): NonNullable<NativeContractObservationInput['fixedCrossSizeReadback']> => {
    if (!isReactPlan(plan) || 'graphComponents' in plan.plan || !state.componentCreation)
      fail('sizing-observation-unavailable');
    const nodeIds = state.componentCreation.nodes
      .filter((node: any) => ['COMPONENT', 'FRAME', 'RECTANGLE', 'ELLIPSE'].includes(node.type))
      .map((node: any) => node.id).sort();
    if (!nodeIds.length) fail('sizing-observation-unavailable');
    return { version: 1, nodeIds };
  };
  const componentObservationInput = (
    state: State,
    plan: Plan,
  ): NativeInspectionInput => {
    if(state.libraryReplacementWritten && state.libraryReplacementPlan) plan=state.libraryReplacementPlan;
    if (isComparisonPlan(plan)) fail('root-observation-required');
    if (!state.identity || !state.componentCreation)
      fail("component-allocation-identity-unavailable");
    if (isLibraryPlan(plan)) {
      if (state.fixedCrossSizeReadback) fail('prepared-library-sizing-observation-unavailable');
      return {
        operation:plan.plan.operation, planRevision:plan.revision, component:plan.plan.component,
        projection:plan.plan.projection, graphComponents:plan.plan.graphComponents, graphVerification:2,
        tokenInput:plan.plan.tokenInput, tokenIdentity:state.identity, creation:state.componentCreation,
        allocationAnchor:state.allocationAnchor,
      };
    }
    return {
      operation: plan.plan.operation,
      planRevision: plan.revision,
      component: plan.plan.component,
      ...(isReactPlan(plan) ? { projection: plan.plan.projection } : {
        projection: plan.plan.sourceProjection, samples: plan.plan.samples,
      }),
      ...('graphComponents' in plan.plan ? { graphComponents: plan.plan.graphComponents,
        ...(plan.plan.graphVerification ? {graphVerification:plan.plan.graphVerification} : {}),
        ...('observedLayout' in plan.plan&&plan.plan.observedLayout?{observedLayout:plan.plan.observedLayout}:{}) } : {}),
      tokenInput: plan.plan.tokenInput,
      tokenIdentity: state.identity,
      creation: state.componentCreation,
      allocationAnchor: state.allocationAnchor,
      ...(templateGraphPlan(plan) ? { templateGraph: { input: templateGraphPlan(plan)!.input, identity: state.templateGraphIdentity! } } : {}),
      ...(state.fixedCrossSizeReadback ? { fixedCrossSizeReadback: structuredClone(state.fixedCrossSizeReadback) } : {}),
    };
  };
  const comparisonObservationInput = (state: State, plan: ComparisonPlan): NativeContractComparisonObservationInput => {
    const refreshed:ReturnType<typeof refreshedComparisonPlan>=state.comparisonRefresh?refreshedComparisonPlan(plan,state.comparisonRefresh.request,state.comparisonRefresh):plan;
    if (!state.identity || !state.componentCreation) fail('component-allocation-identity-unavailable');
    const mainMigrations=refreshed.mainMigrations;
    const migrated=state.comparisonMigration&&state.repairRevisionsWritten?.includes(state.comparisonMigration.revision);
    const creation=migrated?state.comparisonMigration!.input.creation:mainMigrations?rebaseComparisonCreation(state.componentCreation,mainMigrations):state.componentCreation;
    return { operation: refreshed.plan.operation, planRevision: refreshed.revision, comparison: refreshed.plan.comparison,
      tokenInput: refreshed.plan.tokenInput, tokenIdentity: state.identity, creation,...(mainMigrations?{mainMigrations}:{}) };
  };
  const partialInput = (state: State, plan: Plan) => {
    if(!isLibraryPlan(plan) || !state.identity || !state.partialCreation) fail('partial-library-allocation-required');
    return {operation:plan.plan.operation,planRevision:plan.revision,creation:state.partialCreation,
      sourceContractId:plan.plan.projection.contractId,sourceContractRevision:plan.plan.projection.contractRevision,
      tokenInput:plan.plan.tokenInput,tokenIdentity:state.identity};
  };
  const canInspectPartial = (state: State, plan: Plan) => {
    if(state.pending || state.libraryReplacementWritten || state.phase!=='component-partial-allocation') return false;
    try {emitNativePartialReadbackScript(partialInput(state,plan)); return true;} catch {return false;}
  };
  const canReviewLibraryReplacement = (state:State,plan:Plan) => {
    if(state.pending || state.libraryReplacementWritten&&state.libraryReplacementOutcome?.status!=='retirement-unknown' ||
      !['component-partial-allocation','library-replacement-refused','library-replacement-observed','library-replacement-unknown'].includes(state.phase))return false;
    try {emitNativeLibraryReplacementReadbackScript(libraryReplacementInput(state,plan));return true;}catch{return false;}
  };
  const libraryReplacementInput=(state:State,plan:Plan)=>({...partialInput(state,plan),
    ...(state.libraryReplacementLastClaim?{priorClaim:state.libraryReplacementLastClaim}:{})});
  const libraryReplacementReviewRevision=(state:State)=>revisionOf({replacement:state.libraryReplacement!.revision,planRevision:state.libraryReplacementPlan!.revision});
  const validateLibraryReplacementPlan = (header:Header,original:Plan,next:LibraryPlan) => {
    validatePlan({...evidencePins(header),plan:next},header.id,header.request,header.policy.fileKey);
    if(!isLibraryPlan(original)||!isLibraryPlan(next)||!same(original.plan.tokenInput,next.plan.tokenInput)||
      !same(original.plan.projection.source,next.plan.projection.source))fail('library-replacement-source-changed');
  };
  const recoveryInput = (state: State, plan: Plan) => {
    if (!isComparisonPlan(plan) || !state.identity || !state.partialCreation) fail('comparison-partial-required');
    return comparisonObservationInput({...state,componentCreation:state.partialCreation},plan);
  };
  const canRecover = (state: State, plan: Plan) => {
    if (state.pending || state.recoveryWritten || !['component-partial-allocation','comparison-recovery-refused'].includes(state.phase)) return false;
    try { emitNativeComparisonRecoveryReadbackScript(recoveryInput(state,plan)); return true; } catch { return false; }
  };
  const repairWasWritten=(state:State,repair:NativeComparisonRepairPlan)=>repair.version===1
    ? state.repairWritten===true : state.repairRevisionsWritten?.includes(repair.revision)===true;
  const repairPlan = (state: State, plan: Plan) => {
    if(!isComparisonPlan(plan)) fail('comparison-repair-unavailable');
    if(state.phase==='comparison-repair-refused'&&state.comparisonRepair&&!repairWasWritten(state,state.comparisonRepair))return state.comparisonRepair;
    if(!['component-structure-observed','component-observation-refused'].includes(state.phase)||!state.imageReadback)fail('comparison-repair-observation-required');
    const input=comparisonObservationInput(state,plan);
    if(input.mainMigrations?.length&&!(state.comparisonMigration&&repairWasWritten(state,state.comparisonMigration))){
      const migration=prepareNativeComparisonMigrationRepair(input,state.imageReadback.result);
      if(!repairWasWritten(state,migration))return migration;
    }
    // A fresh supported observation can expose a diagnostic-frame defect even
    // after a previous, separately claimed correction of linked instances.
    try {
      const frame=prepareNativeComparisonFrameRepair(input,state.imageReadback.result);
      if(!repairWasWritten(state,frame))return frame;
    } catch { /* Other differences must pass the existing bounded planner. */ }
    if(state.repairWritten||state.comparisonRefresh)fail('comparison-repair-unavailable');
    return prepareNativeComparisonRepair(input,state.imageReadback.result);
  };
  const availableRepair = (state: State,plan: Plan) => {
    if(state.pending || !['component-structure-observed','component-observation-refused','comparison-repair-refused'].includes(state.phase)) return undefined;
    try{return repairPlan(state,plan);}catch{return undefined;}
  };
  const observeComponent = (
    result: unknown,
    state: State,
    plan: Plan,
  ): Pick<State, "phase" | "problems" | "componentObservation"> => {
    const checked = isComparisonPlan(plan) ? verifyNativeContractComparisonReadback(comparisonObservationInput(state, plan), result) : verifyNativeInspectionReadback(
      componentObservationInput(state, plan), result,
    );
    return {
      phase:
        checked.status !== "refused"
          ? "component-structure-observed"
          : "component-observation-refused",
      // Exact node diagnostics stay in the private readback. The display
      // snapshot separately exposes names without their diagnostic suffixes.
      problems:
        checked.status !== "refused"
          ? []
          : ["native-operation-component-readback-refused"],
      componentObservation: checked,
    };
  };
  // A display response can visit the same dependency many times. Reuse its
  // checked observation only within this synchronous, non-authorizing scope.
  // Nothing survives into another request or a native command's authorization.
  let readSnapshot: Map<string, EvidenceReadEntry> | undefined;
  const evidenceReadScope = 'native-operation-jobs:' + randomUUID();
  const assertWriteScope = () => { assertOutsideEvidenceSnapshot(); assertOutsideObservedFamilyCommandPreparation(); if (readSnapshot) fail('write-during-read-snapshot'); };
  function withReadSnapshot<T>(read: () => T): T {
    const outer = readSnapshot;
    readSnapshot ??= new Map();
    try {
      const result = read();
      if (result && typeof (result as any).then === 'function') fail('async-read-snapshot');
      return result;
    } finally { readSnapshot = outer; }
  }
  function readOnce<T>(key: string, read: () => T): T {
    // Standalone update views open the shared synchronous evidence scope.
    // Their native dependencies need the same reuse as a full native listing.
    // Store identity prevents a separate compiler configuration sharing reads.
    if (!readSnapshot) return evidenceReadOnce(evidenceReadScope,key,read);
    return readSnapshotValue(readSnapshot,key,read);
  }
  type LoadedJournal = {header:Header;plan:Plan;script:string;state:State;events:Event[];previous:string;fingerprint:string};
  const journalReplayMemo=createNativeJournalReplayMemo<LoadedJournal>();
  const loadFresh = (id: string, baselineRevision?: string):LoadedJournal => {
   try {
    if (baselineRevision !== undefined && !HASH.test(baselineRevision)) fail('baseline-revision-invalid');
    directories();
    ensure(dir(id));
    ensure(path.join(dir(id), "events"));
    const headerBytes = bytes(path.join(dir(id), "operation.json"));
    const header = JSON.parse(headerBytes.toString()) as Header;
    if (
      !object(header) ||
      header.version !== 1 ||
      header.id !== id ||
      !date(header.startedAt) ||
      !validRequest(header.request) ||
      !recordedPolicyValid(header.policy, header.request) ||
      !validEvidence(header, header.request) ||
      !REVISION.test(header.planRevision) ||
      !HASH.test(header.planSha256) ||
      !HASH.test(header.tokenScriptSha256)
    )
      fail("header-invalid");
    // Atomic publication reserves exactly one operation for a source baseline.
    // Unpublished partial preparations can never dispatch. They remain on disk.
    if (!bytes(pointer(reservation(header.request))).equals(headerBytes))
      fail("baseline-reservation-mismatch");
    const planBytes = bytes(path.join(dir(id), "plan.json"));
    const scriptBytes = bytes(path.join(dir(id), "token-create.js"));
    if (
      sha(planBytes) !== header.planSha256 ||
      sha(scriptBytes) !== header.tokenScriptSha256
    )
      fail("artifact-changed");
    // Historical commands are immutable evidence. Recompiling them with a new
    // writer must not prevent retention of a delayed native acknowledgement.
    // Fresh compilation is mandatory before any new creation is dispatched.
    const script = scriptBytes.toString();
    const entries = readdirSync(path.join(dir(id), "events")).sort();
    const claimPath = path.join(dir(id), "creation.json");
    const claimBytes = present(claimPath) ? bytes(claimPath) : null;
    if (!!claimBytes !== !!entries.length) fail("creation-journal-incomplete");
    const componentClaimPath = path.join(dir(id), "component-creation.json");
    const componentClaimBytes = present(componentClaimPath)
      ? bytes(componentClaimPath)
      : null;
    const recoveryClaimPath=path.join(dir(id),"comparison-recovery.json");
    const recoveryClaimBytes=present(recoveryClaimPath)?bytes(recoveryClaimPath):null;
    const libraryReplacementClaimPath=path.join(dir(id),'library-replacement.json');
    const libraryReplacementClaimBytes=present(libraryReplacementClaimPath)?bytes(libraryReplacementClaimPath):null;
    const directoryEntries=readdirSync(dir(id));
    const laterLibraryClaimBytes=directoryEntries.filter(n=>/^library-replacement-[a-f0-9]{64}\.json$/.test(n))
      .map(n=>[n,bytes(path.join(dir(id),n))] as const);
    const repairClaimPath=path.join(dir(id),"comparison-repair.json");
    const repairClaimBytes=present(repairClaimPath)?bytes(repairClaimPath):null;
    const revisionRepairClaimBytes=directoryEntries.filter(n=>/^comparison-repair-[a-f0-9]{64}\.json$/.test(n)).sort()
      .map(n=>[n,bytes(path.join(dir(id),n))] as const);
    // Reopen and hash ALL bytes on every call. No mtime/inode or previous
    // freshness verdict authorizes reuse; renamed/extra event files change key.
    const eventBytes=entries.map(file=>({file,data:bytes(path.join(dir(id),"events",file))}));
    const replayKey=id+':'+sha(encode({directoryEntries,header:sha(headerBytes),plan:sha(planBytes),script:sha(scriptBytes),
      claim:claimBytes?sha(claimBytes):null,componentClaim:componentClaimBytes?sha(componentClaimBytes):null,
      recovery:recoveryClaimBytes?sha(recoveryClaimBytes):null,replacement:libraryReplacementClaimBytes?sha(libraryReplacementClaimBytes):null,
      repair:repairClaimBytes?sha(repairClaimBytes):null,
      later:laterLibraryClaimBytes.map(([name,data])=>[name,sha(data)]),
      revisions:revisionRepairClaimBytes.map(([name,data])=>[name,sha(data)]),
      events:eventBytes.map(({file,data})=>[file,sha(data)])}));
    if(baselineRevision===undefined) {const saved=journalReplayMemo.get(replayKey);if(saved)return saved;}
    journalReplayMemo.clear();
    const plan = JSON.parse(planBytes.toString()) as Plan;
    validatePlan(
      { ...evidencePins(header), plan },
      id,
      header.request,
      header.policy.fileKey,
    );
    if (plan.revision !== header.planRevision) fail("compiled-plan-changed");
    const claim = claimBytes ? JSON.parse(claimBytes.toString()) : null;
    const componentClaim = componentClaimBytes ? JSON.parse(componentClaimBytes.toString()) : null;
    const recoveryClaim=recoveryClaimBytes?JSON.parse(recoveryClaimBytes.toString()):null;
    const libraryReplacementClaim=libraryReplacementClaimBytes?JSON.parse(libraryReplacementClaimBytes.toString()):null;
    const laterLibraryClaims=Object.fromEntries(laterLibraryClaimBytes.map(([name,data])=>['sha256:'+name.slice('library-replacement-'.length,-5),JSON.parse(data.toString())]));
    const repairClaim=repairClaimBytes?JSON.parse(repairClaimBytes.toString()):null;
    const revisionRepairClaims=Object.fromEntries(revisionRepairClaimBytes.map(([name,data])=>['sha256:'+name.slice(18,-5),JSON.parse(data.toString())]));
    const events: Event[] = [];
    const digests: string[] = [];
    const fingerprintOf = () => sha(encode({
      header: sha(headerBytes), plan: sha(planBytes), script: sha(scriptBytes),
      claim: claimBytes ? sha(claimBytes) : null,
      componentClaim: componentClaimBytes ? sha(componentClaimBytes) : null,
      ...(repairClaim ? {repairClaim:sha(encode(repairClaim))} : {}),
      ...(Object.keys(revisionRepairClaims).length ? {revisionRepairClaims:sha(encode(revisionRepairClaims))} : {}),
      ...(recoveryClaim ? {recoveryClaim:sha(encode(recoveryClaim))} : {}),
      ...(libraryReplacementClaim ? {libraryReplacementClaim:sha(encode(libraryReplacementClaim))} : {}),
      ...(Object.keys(laterLibraryClaims).length?{laterLibraryClaims:sha(encode(laterLibraryClaims))}:{}),
      digests,
    }));
    let pinned: {state: State; count: number; previous: string} | undefined;
    let previous = sha(headerBytes);
    const state: State = {
      phase: "prepared",
      problems: [],
      dispatchedCreate: false,
      dispatchedComponent: false,
    };
    const attempts = new Set<string>(),
      nonces = new Set<string>();
    for (const [sequence, file] of entries.entries()) {
      if (file !== `${String(sequence).padStart(8, "0")}.json`)
        fail("journal-sequence-invalid");
      const data = eventBytes[sequence].data;
      const event = JSON.parse(data.toString()) as Event;
      if (
        !object(event) ||
        event.version !== 1 ||
        event.sequence !== sequence ||
        event.previousSha256 !== previous ||
        !date(event.recordedAt)
      )
        fail("journal-chain-invalid");
      if (event.kind === "dispatch") {
        const c = event.command;
        if(event.libraryReplacementPlan) {
          if(c.phase!=='library-replacement-readback'||!c.readOnly||!canReviewLibraryReplacement(state,plan))fail('library-replacement-plan-invalid');
          validateLibraryReplacementPlan(header,plan,event.libraryReplacementPlan);
          state.libraryReplacementPlan=structuredClone(event.libraryReplacementPlan);
          delete state.libraryReplacement;
        }
        if (event.comparisonRefresh) {
          if (c.phase !== "component-readback" || !c.readOnly || !isComparisonPlan(plan) || !isReactComparisonRequest(header.request)) fail("comparison-refresh-read-only");
          refreshedComparisonPlan(plan,header.request,event.comparisonRefresh);
          state.comparisonRefresh=structuredClone(event.comparisonRefresh);
          // Preserve the issued reader across compiler upgrades. Its bytes are
          // hash-bound below; the independent verifier uses the pinned input.
        }
        if (sequence === 0 && (!same(c, claim) || c.phase !== "token-create"))
          fail("creation-claim-mismatch");
        if (
          state.pending ||
          !object(c) ||
          c.version !== 1 ||
          c.kind !== "SOURCE-NATIVE-OPERATION" ||
          c.operationId !== id ||
          c.fileKey !== header.policy.fileKey ||
          c.planRevision !== plan.revision ||
          !UUID.test(c.attemptId) ||
          !HASH.test(c.nonce) ||
          attempts.has(c.attemptId) ||
          nonces.has(c.nonce) ||
          typeof c.script !== "string" ||
          sha(c.script) !== c.scriptSha256
        )
          fail("dispatch-invalid");
        if (c.fixedCrossSizeReadback !== undefined) {
          if (c.phase !== 'component-readback' || c.readOnly !== true ||
              (!state.fixedCrossSizeReadback && state.phase !== 'component-structure-observed') ||
              !same(c.fixedCrossSizeReadback, sizingReadbackScope(state, plan)))
            fail('sizing-observation-precondition-invalid');
          state.fixedCrossSizeReadback = structuredClone(c.fixedCrossSizeReadback);
        } else if (c.phase === 'component-readback' && state.fixedCrossSizeReadback) {
          fail('sizing-observation-downgrade-refused');
        }
        if (c.phase === "token-create") {
          if (
            state.dispatchedCreate ||
            c.readOnly !== false ||
            c.script !== script
          )
            fail("creation-replay-refused");
          state.dispatchedCreate = true;
        } else if (c.phase === "token-readback") {
          if (
            !state.identity ||
            c.readOnly !== true ||
            state.dispatchedComponent
          )
            fail("observation-precondition-invalid");
        } else if (c.phase === "component-create") {
          if (
            !state.identity ||
            state.phase !== "tokens-observed" ||
            state.dispatchedComponent ||
            c.readOnly !== false ||
            !componentClaim ||
            !same(c, componentClaim)
          )
            fail("component-creation-precondition-invalid");
          state.dispatchedComponent = true;
        } else if(c.phase==='comparison-repair-preflight-readback'){
          if(!availableRepair(state,plan)||c.readOnly!==true||!event.comparisonRepair||!same(event.comparisonRepair,repairPlan(state,plan)))fail('repair-read-precondition-invalid');
          state.comparisonRepair=structuredClone(event.comparisonRepair);
          if(event.comparisonRepair.version===3)state.comparisonMigration=structuredClone(event.comparisonRepair);
        } else if(c.phase==='comparison-repair-apply'){
          if(state.phase!=='comparison-repair-observed'||!state.comparisonRepair||repairWasWritten(state,state.comparisonRepair)||c.readOnly!==false||!same(c,state.comparisonRepair.version===1?repairClaim:revisionRepairClaims[state.comparisonRepair.revision]))fail('repair-write-precondition-invalid');
          if(state.comparisonRepair.version===1)state.repairWritten=true;
          else (state.repairRevisionsWritten??=[]).push(state.comparisonRepair.revision);
        } else if(c.phase==='library-replacement-readback') {
          if(!canReviewLibraryReplacement(state,plan)||c.readOnly!==true||!event.libraryReplacementPlan)fail('library-replacement-read-invalid');
        } else if(c.phase==='library-replacement-apply') {
          const revision=state.libraryReplacement?.revision;
          const claim=state.libraryReplacementWritten?laterLibraryClaims[revision!]:libraryReplacementClaim;
          if(state.phase!=='library-replacement-observed'||!state.libraryReplacement||!state.libraryReplacementPlan||state.libraryReplacementWriteRevisions?.includes(revision!)||c.readOnly!==false||!same(c,claim))fail('library-replacement-write-invalid');
          state.libraryReplacementWritten=true;
          (state.libraryReplacementWriteRevisions??=[]).push(revision!);
          state.libraryReplacementLastClaim=revision;
          delete state.partialObservation;
        } else if (c.phase === 'partial-component-readback') {
          if(!canInspectPartial(state,plan) || c.readOnly!==true) fail('partial-read-precondition-invalid');
          delete state.partialObservation;
        } else if (c.phase === 'comparison-recovery-readback') {
          // Stored reader bytes are hash-bound above. Compiler upgrades can
          // change the reader; its result still must pass the independent
          // recovery planner below against the unchanged pinned input.
          if (!canRecover(state,plan) || c.readOnly!==true) fail('recovery-read-precondition-invalid');
        } else if (c.phase === 'comparison-recovery-apply') {
          if (state.phase!=='comparison-recovery-observed' || !state.recovery || state.recoveryWritten || c.readOnly!==false || !same(c,recoveryClaim)) fail('recovery-write-precondition-invalid');
          state.recoveryWritten=true;
        } else if (c.phase === "component-readback") {
          if (
            !state.identity ||
            !state.componentCreation ||
            !state.dispatchedComponent ||
            c.readOnly !== true
          )
            fail("component-observation-precondition-invalid");
        } else fail("phase-invalid");
        attempts.add(c.attemptId);
        nonces.add(c.nonce);
        delete state.componentObservation;
        delete state.imageReadback;
        state.pending = c;
        state.phase = "awaiting-native-result";
        state.problems = [];
      } else if (event.kind === "result") {
        if (!state.pending) fail("unsolicited-result");
        correlate(event.envelope, state.pending);
        let recoveryOutcome: Pick<State,'phase'|'problems'> | undefined;
        if(state.pending.phase==='library-replacement-readback') {
          try {
            state.libraryReplacement=prepareNativeLibraryReplacement(libraryReplacementInput(state,plan),event.envelope.result);
            recoveryOutcome={phase:'library-replacement-observed',problems:[]};
          } catch(error) {
            delete state.libraryReplacement;
            const code=error instanceof Error ? /^native-library-replacement-[a-z-]+$/.test(error.message)?error.message:'native-library-replacement-preflight-refused':'native-library-replacement-preflight-refused';
            recoveryOutcome={phase:'library-replacement-refused',problems:[code]};
          }
        }
        if(state.pending.phase==='library-replacement-apply') {
          const r=event.envelope.result as any,review=state.libraryReplacement!;
          const valid=r?.version===1&&r.operationId===id&&r.fileKey===header.policy.fileKey&&r.replacementRevision===review.revision&&
            r.acceptedContract===null&&r.nativeQualification==='unqualified'&&Array.isArray(r.problems)&&Array.isArray(r.retiredNodeIds);
          recoveryOutcome={phase:'library-replacement-unknown',problems:['native-operation-library-replacement-outcome-unconfirmed']};
          state.libraryReplacementOutcome={status:valid?String(r.status):'invalid-result',retiredNodeCount:valid?r.retiredNodeIds.length:0};
          if(valid&&r.status==='replacement-executed'&&r.mutationAttempted===true&&r.problems.length===0&&
            r.retiredPageId===review.input.creation.pageId&&same([...r.retiredNodeIds].sort(),review.observation.content.nodes.map((n:any)=>n.id).sort())) {
            const created=acceptComponentCreation(r.creation,state.libraryReplacementPlan!,id);
            if(created.phase==='components-created'&&r.creation.nodes.every((n:any)=>!r.retiredNodeIds.includes(n.id))) {
              state.componentCreation=structuredClone(r.creation);
              recoveryOutcome=created;
            } else recoveryOutcome={phase:'library-replacement-unknown',problems:['native-operation-library-replacement-creation-incomplete']};
          } else if(valid&&r.status==='refused'&&r.mutationAttempted===false&&r.retiredPageId===null&&!r.retiredNodeIds.length&&r.creation===null&&r.problems.length) {
            recoveryOutcome={phase:'library-replacement-refused',problems:['native-operation-library-replacement-write-refused']};
          }
        }
        if(state.pending.phase==='partial-component-readback') {
          const observation=verifyNativePartialReadback(partialInput(state,plan),event.envelope.result);
          state.partialObservation={...observation,attemptId:event.envelope.attemptId};
          recoveryOutcome={phase:'component-partial-allocation',problems:['native-operation-component-partial-allocation',...observation.problems]};
        }
        if(state.pending.phase==='comparison-recovery-readback') {
          try {state.recovery=prepareNativeComparisonRecovery(recoveryInput(state,plan),event.envelope.result);recoveryOutcome={phase:'comparison-recovery-observed',problems:[]};}
          catch {delete state.recovery;recoveryOutcome={phase:'comparison-recovery-refused',problems:['native-operation-recovery-preflight-refused']};}
        }
        if(state.pending.phase==='comparison-repair-preflight-readback'){
          const r=event.envelope.result as any;
          recoveryOutcome=r?.status==='preflight-observed'&&nativeComparisonRepairMatches(state.comparisonRepair!,r.observation)
            ?{phase:'comparison-repair-observed',problems:[]}:{phase:'comparison-repair-refused',problems:['native-operation-comparison-repair-preflight-refused']};
        }
        if(state.pending.phase==='comparison-repair-apply'){
          const r=event.envelope.result as any;
          recoveryOutcome={phase:'components-created',problems:['updated','no-op'].includes(r?.status)?[]:['native-operation-comparison-repair-'+String(r?.status??'unknown')]};
        }
        const outcome = recoveryOutcome ?? (
          state.pending.phase === "token-create"
            ? acceptCreation(
                event.envelope.result as NativeTokenCreationResult,
                plan,
              )
            : ["component-create","comparison-recovery-apply"].includes(state.pending.phase)
              ? acceptComponentCreation(event.envelope.result, plan, id)
              : state.pending.phase === "component-readback"
                ? observeComponent(event.envelope.result, state, plan)
                : observe(
                    event.envelope.result as NativeTokenReadbackResult,
                    state.identity!,
                    plan,
                    state.templateGraphIdentity,
                  ));
        if(state.pending.phase==='component-create' && outcome.phase==='component-partial-allocation') state.partialCreation=structuredClone(event.envelope.result);
        if (
          ["component-create","comparison-recovery-apply"].includes(state.pending.phase) &&
          outcome.phase === "components-created"
        )
          state.componentCreation = structuredClone(event.envelope.result);
        if (state.pending.phase === "component-readback") {
          state.imageReadback = event.envelope;
          // Preserve a legacy anchor only when its node inventory still exactly
          // matches creation. The verifier rechecks its complete semantics before
          // using it; newer writers carry durable allocation stamps themselves.
          const r = event.envelope.result as any;
          if (
            !isComparisonPlan(plan) && !state.allocationAnchor &&
            outcome.phase === "component-structure-observed" &&
            same(
              r.nodes.map((n: any) => n.id).sort(),
              state.componentCreation!.nodes.map((n: any) => n.id).sort(),
            )
          )
            state.allocationAnchor = structuredClone(r);
        }
        Object.assign(state, outcome);
        delete state.pending;
      } else if (event.kind === "abandon-observation") {
        if (
          !["token-readback", "component-readback", "partial-component-readback", "library-replacement-readback", "comparison-recovery-readback", "comparison-repair-preflight-readback"].includes(
            state.pending?.phase ?? "",
          ) ||
          state.pending?.attemptId !== event.attemptId
        )
          fail("observation-abandon-refused");
        const phase = state.pending!.phase;
        delete state.pending;
        delete state.componentObservation;
        delete state.imageReadback;
        if(phase==='partial-component-readback') delete state.partialObservation;
        if(phase==='library-replacement-readback')delete state.libraryReplacement;
        state.phase =
          phase === 'library-replacement-readback' ? 'library-replacement-refused' : phase === 'partial-component-readback' ? 'component-partial-allocation' : phase === "comparison-repair-preflight-readback" ? "comparison-repair-refused" : phase === "comparison-recovery-readback" ? "comparison-recovery-refused" : phase === "component-readback"
            ? "component-observation-refused"
            : "observation-refused";
        state.problems = ["native-operation-observation-interrupted"];
      } else if (event.kind === "retry-refused-creation") {
        if (
          state.pending ||
          state.identity ||
          state.phase !== "creation-refused"
        )
          fail("creation-retry-refused");
        state.dispatchedCreate = false;
        state.phase = "prepared";
        state.problems = [];
      } else fail("journal-event-invalid");
      previous = sha(data);
      digests.push(previous);
      events.push(event);
      if (baselineRevision !== undefined && fingerprintOf() === baselineRevision)
        pinned = {state: structuredClone(state), count: events.length, previous};
    }
    if (!!componentClaim !== state.dispatchedComponent)
      fail("component-creation-journal-incomplete");
    if (!!repairClaim !== !!state.repairWritten) fail("repair-write-journal-incomplete");
    if (!!recoveryClaim !== !!state.recoveryWritten) fail("recovery-write-journal-incomplete");
    if(!!libraryReplacementClaim!==!!state.libraryReplacementWritten)fail('library-replacement-write-journal-incomplete');
    if(Object.keys(laterLibraryClaims).length!==Math.max(0,(state.libraryReplacementWriteRevisions?.length??0)-1))fail('library-replacement-write-journal-incomplete');
    const fingerprint = fingerprintOf();
    if (baselineRevision !== undefined) {
      // A written correction pins a historical parent observation. Later reads
      // must remain in the validated journal, but cannot replace that baseline.
      // Validate the COMPLETE journal above before admitting a historical prefix.
      if (!pinned) fail('baseline-revision-unavailable');
      if (state.pending || pinned.state.pending) fail('baseline-observation-unsettled');
      const suffix = events.slice(pinned.count);
      if (suffix.some(event => event.kind === 'dispatch'
        ? event.command.phase !== 'component-readback' || !event.command.readOnly || !!event.comparisonRefresh || !!event.comparisonRepair
        : event.kind !== 'result' && event.kind !== 'abandon-observation'))
        fail('baseline-suffix-not-read-only');
      return {header, plan, script, state: pinned.state, events: events.slice(0,pinned.count),
        previous: pinned.previous, fingerprint: baselineRevision};
    }
    const result={ header, plan, script, state, events, previous, fingerprint };
    if(baselineRevision===undefined)journalReplayMemo.put(replayKey,result,
      headerBytes.length+planBytes.length+scriptBytes.length+(claimBytes?.length??0)+(componentClaimBytes?.length??0)+
      (recoveryClaimBytes?.length??0)+(libraryReplacementClaimBytes?.length??0)+(repairClaimBytes?.length??0)+
      laterLibraryClaimBytes.reduce((n,[,b])=>n+b.length,0)+revisionRepairClaimBytes.reduce((n,[,b])=>n+b.length,0)+
      eventBytes.reduce((n,e)=>n+e.data.length,0));
    return result;
   }catch(error){journalReplayMemo.clear();throw error;}
  };
  type Loaded = ReturnType<typeof loadFresh>;
  const load = (id: string): Loaded => readOnce('journal:'+id, () => loadFresh(id));
  // Creation evidence stays pinned to its own source revision. Only root and
  // initial-state and state-API operations can follow a later observation of the same case.
  const effectiveSource = <R>(id: string, request: R): R | NativeSourcePin =>
    options.react?.effectiveSource && (isReactStateApiNativeRequest(request) || isReactInitialNativeRequest(request) ||
      (isReactAuthoredNativeRequest(request) && request.version === 3) || (isReactNativeRequest(request) && request.version === 1))
      ? options.react.effectiveSource(id, request) : request;
  const authenticate = (loaded: Loaded) => readOnce('source:'+loaded.header.id+':'+loaded.fingerprint, () => {
    const current = prepareInput(structuredClone(loaded.state.comparisonRefresh?.request ?? loaded.header.request), {
      id: loaded.header.id,
      fileKey: loaded.header.policy.fileKey,
    });
    if (validatePreparation(current, loaded.header.id, loaded.header.request, loaded.header.policy.fileKey) !== loaded.script)
      fail("compiled-script-changed");
    if (
      !same(evidencePins(current), evidencePins(loaded.header)) ||
      !same(current.plan, loaded.state.libraryReplacementWritten ? loaded.state.libraryReplacementPlan : loaded.state.comparisonRefresh?.plan ?? loaded.plan)
    )
      fail("source-plan-stale");
    if (loadFresh(loaded.header.id).fingerprint !== loaded.fingerprint)
      fail("evidence-changed-during-validation");
    return current.sourceCompatibility;
  });
  // The journal is authoritative. Re-derive exports from its current readback;
  // old exports remain private history and cannot survive a retry as current.
  const imageArtifacts = (loaded: Loaded) => {
    const envelope = loaded.state.imageReadback;
    if (!envelope) return null;
    const collected = isComparisonPlan(loaded.plan) ? collectExpectedNativeImages(
      { operation: loaded.plan.plan.operation, planRevision: loaded.plan.revision },
      [{ id: loaded.plan.plan.comparison.caseId, instanceId: loaded.state.componentCreation!.comparisons[0].instanceId }],
      (envelope.result as Record<string, any>).content,
    ) : collectNativeImages(componentObservationInput(loaded.state, loaded.plan), envelope.result);
    if (collected.bytes.size) {
      const directory = path.join(dir(loaded.header.id), "images");
      ensure(directory, true);
      for (const [hash, png] of collected.bytes) {
        const file = path.join(directory, `${hash}.png`);
        if (!present(file)) {
          // Publish a complete fsynced export atomically. A crash may leave
          // a private temporary file; it cannot poison the canonical hash path.
          const temporary = path.join(
            directory,
            `${hash}-${randomUUID()}.pending`,
          );
          write(temporary, png);
          try {
            linkSync(temporary, file);
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
          } finally {
            unlinkSync(temporary);
            syncDir(directory);
          }
        }
        if (!bytes(file).equals(png)) fail("image-artifact-changed");
      }
    }
    return { ...collected, attemptId: envelope.attemptId };
  };
  const snapshot = (
    loaded: Loaded,
    sourceCurrent: boolean,
    sourceCompatibility?: 'identity-opacity-omission',
  ): NativeOperationSnapshot => {
    const images = imageArtifacts(loaded);
    const displayPlan=loaded.state.libraryReplacementWritten?loaded.state.libraryReplacementPlan!:loaded.plan;
    return {
      id: loaded.header.id,
      operation: "source-native-inspection",
      ...('graphVerification' in loaded.plan.plan && loaded.plan.plan.graphVerification ? {graphVerification:loaded.plan.plan.graphVerification} : {}),
      ...(loaded.state.comparisonRefresh ? {comparisonBaselineRefreshed:true}:{}),
      canResumeComparison: sourceCurrent && canRecover(loaded.state,loaded.plan),
      ...(isLibraryPlan(loaded.plan)?{
        canReviewLibraryReplacement:canReviewLibraryReplacement(loaded.state,loaded.plan),
        ...(loaded.state.phase==='library-replacement-observed'&&loaded.state.libraryReplacement&&!loaded.state.libraryReplacementWriteRevisions?.includes(loaded.state.libraryReplacement.revision) ? {
          libraryReplacement:{revision:libraryReplacementReviewRevision(loaded.state),
            nodeCount:loaded.state.libraryReplacement.observation.content.nodes.length,
            variableCount:loaded.state.identity!.variables.length,
            componentCount:loaded.state.libraryReplacementPlan!.plan.graphComponents.length,
            rootVariants:nativeGraphVariants(loaded.state.libraryReplacementPlan!.plan.component,2).length},
        }:{}),
        ...(loaded.state.libraryReplacementOutcome?{libraryReplacementOutcome:structuredClone(loaded.state.libraryReplacementOutcome)}:{}),
      }:{}),
      ...(isLibraryPlan(loaded.plan) && loaded.state.partialCreation ? {
        canInspectPartial:loaded.state.pending?.phase==='partial-component-readback' || canInspectPartial(loaded.state,loaded.plan),
        ...(loaded.state.partialObservation ? {partialObservation:structuredClone(loaded.state.partialObservation)} : {}),
      } : {}),
      ...(sourceCurrent && availableRepair(loaded.state,loaded.plan) ? {comparisonRepair:{changes:structuredClone(availableRepair(loaded.state,loaded.plan)!.changes)}} : {}),
      ...(isComparisonPlan(loaded.plan) && loaded.plan.plan.comparison.instanceWidth !== undefined
        ? {comparisonWidth:loaded.plan.plan.comparison.instanceWidth} : {}),
      ...(isComparisonPlan(loaded.plan) && loaded.plan.plan.comparison.containerWidth !== undefined
        ? {comparisonContainerWidth:loaded.plan.plan.comparison.containerWidth} : {}),
      ...(isPreparedLibraryNativeRequest(loaded.header.request) ? {preparedLibrary: {
        artifactId:loaded.header.request.artifactId, mode:loaded.header.request.mode, brand:loaded.header.request.brand,
      }} : {}),
      phase: loaded.state.phase,
      ...(loaded.state.fixedCrossSizeReadback ? { sizingObservation: {
        status: loaded.state.pending ? 'pending' as const : loaded.state.phase === 'component-structure-observed' ? 'observed' as const : 'refused' as const,
        nodeCount: loaded.state.fixedCrossSizeReadback.nodeIds.length,
      } } : {}),
      ...(isMainPlan(loaded.plan) ? { componentName: loaded.plan.plan.component.setName,
        ...(!loaded.plan.plan.component.rootSlot ? {sourceOwnedContent:true} : {}) } : {}),
      ...(loaded.state.pending
        ? {
            pendingPhase: loaded.state.pending.phase,
            nativeOutcome: "unknown" as const,
          }
        : {}),
      ...([
        "creation-invalid",
        "component-creation-invalid",
        "component-partial-allocation",
        "library-replacement-unknown",
      ].includes(loaded.state.phase)
        ? { nativeOutcome: "unknown" as const }
        : {}),
      ...(loaded.state.componentObservation
        ? {
            structuralObservation: {
              scope: "supported-structure" as const,
              status: loaded.state.componentObservation.status,
              limitations: [...loaded.state.componentObservation.limitations],
              ...(loaded.state.componentObservation.status === 'refused' ? {
                refusalReasons: [...new Set(loaded.state.componentObservation.problems.flatMap(problem => {
                  const name = /^(native-(?:source-observation|contract-observation|contract-comparison)-[a-zA-Z0-9-]+)(?=:|$)/.exec(problem)?.[1];
                  return name ? [name] : [];
                }))],
              } : {}),
            },
          }
        : {}),
      ...(images
        ? {
            imageObservation: {
              ...images.observation,
              attemptId: images.attemptId,
            },
          }
        : {}),
      sourceCurrent,
      ...(isReactNativeRequest(loaded.header.request) && loaded.header.request.compilation === 'current' ? { sourceCompilerRecompiled: true } : {}),
      ...(sourceCurrent && sourceCompatibility ? {sourceCompatibility} : {}),
      acceptedContract: null,
      nativeQualification: "unqualified",
      counters: {
        variants: isComparisonPlan(displayPlan) ? 0 : nativeGraphVariants(displayPlan.plan.component, isLibraryPlan(displayPlan) ? 2 : 1).length,
        sourceCases: isFamilyPlan(loaded.plan) ? loaded.plan.plan.members.length : isLibraryPlan(loaded.plan) ? 0 : isReactPlan(loaded.plan) || isComparisonPlan(loaded.plan) ? 1 : loaded.plan.plan.samples.cases.length,
        loweredCases: isComparisonPlan(loaded.plan) ? 1 : isMainPlan(loaded.plan) ? 0 : loaded.plan.plan.samples.cases.filter(
          (c) => c.status === "lowered",
        ).length,
        variables: loaded.plan.plan.tokenPreparation.variables.length + (templateGraphPlan(loaded.plan)?.graph.routes.length ?? 0),
      },
      problems: [
        ...loaded.state.problems,
        ...(!sourceCurrent
          ? ["native-operation-source-evidence-unavailable"]
          : []),
      ],
    };
  };
  const current = (loaded: Loaded) => {
    try {
      authenticate(loaded);
      return true;
    } catch {
      return false;
    }
  };
  const append = (
    loaded: Loaded,
    event:
      | { kind: "dispatch"; command: Dispatch; comparisonRepair?: NativeComparisonRepairPlan; comparisonRefresh?: ReactComparisonRefresh; libraryReplacementPlan?: LibraryPlan }
      | { kind: "result"; envelope: NativeOperationResult }
      | { kind: "abandon-observation"; attemptId: string }
      | { kind: "retry-refused-creation" },
  ) => {
    assertWriteScope();
    if (load(loaded.header.id).fingerprint !== loaded.fingerprint)
      fail("journal-changed");
    const sequence = loaded.events.length;
    if (
      event.kind === "dispatch" &&
      event.command.phase === "component-create"
    ) {
      // Separate claim survives deletion of only the later component events.
      // A crash between this durable claim and event publication fails closed.
      write(
        path.join(dir(loaded.header.id), "component-creation.json"),
        encode(event.command),
      );
    }
    if(event.kind==='dispatch' && event.command.phase==='comparison-repair-apply')
      write(path.join(dir(loaded.header.id),loaded.state.comparisonRepair!.version===1?'comparison-repair.json':`comparison-repair-${loaded.state.comparisonRepair!.revision.slice(7)}.json`),encode(event.command));
    if(event.kind==='dispatch' && event.command.phase==='comparison-recovery-apply')
      write(path.join(dir(loaded.header.id),'comparison-recovery.json'),encode(event.command));
    if(event.kind==='dispatch'&&event.command.phase==='library-replacement-apply')
      write(path.join(dir(loaded.header.id),loaded.state.libraryReplacementWritten?`library-replacement-${loaded.state.libraryReplacement!.revision.slice(7)}.json`:'library-replacement.json'),encode(event.command));
    if (sequence === 0) {
      if (event.kind !== "dispatch" || event.command.phase !== "token-create")
        fail("first-dispatch-invalid");
      // This marker lives outside the event directory. Deleting/truncating a
      // history cannot turn an already-dispatched operation back into prepared.
      write(
        path.join(dir(loaded.header.id), "creation.json"),
        encode(event.command),
      );
    }
    // Exclusive creation makes concurrent dispatch/result appends compete for
    // one sequence. No command is returned until its event is durable.
    write(
      path.join(
        dir(loaded.header.id),
        "events",
        `${String(sequence).padStart(8, "0")}.json`,
      ),
      encode({
        version: 1,
        sequence,
        previousSha256: loaded.previous,
        recordedAt: new Date().toISOString(),
        ...event,
      }),
    );
  };
  const prepare = (
    request: OperationRequest,
  ): NativeOperationSnapshot => {
    assertWriteScope();
    if (!validRequest(request)) fail("request-invalid");
    directories(true);
    const target = pointer(reservation(request));
    if (present(target)) {
      const header = JSON.parse(bytes(target).toString()) as Header;
      if (!same(header.request, request)) fail("baseline-already-reserved");
      const loaded = load(header.id);
      authenticate(loaded);
      return snapshot(loaded, true);
    }
    // A missing index is not permission to create a replacement scope. An
    // earlier prepared/dispatched operation may still own native objects.
    if (priorBaseline(reservation(request)))
      fail("baseline-reservation-missing");
    const id = randomUUID();
    // Read the configured file once, so one operation never names two files.
    const policy = policyFor(request);
    const prepared = prepareInput(structuredClone(request), {
      id,
      fileKey: policy.fileKey,
    });
    const script = validatePreparation(prepared, id, request, policy.fileKey),
      planBytes = encode(prepared.plan);
    const header: Header = {
      version: 1,
      id,
      startedAt: new Date().toISOString(),
      request: structuredClone(request),
      policy,
      ...evidencePins(prepared),
      planRevision: prepared.plan.revision,
      planSha256: sha(planBytes),
      tokenScriptSha256: sha(script),
    };
    // Recheck source before publishing any executable operation identity.
    if (
      !same(
        prepareInput(structuredClone(request), {
          id,
          fileKey: policy.fileKey,
        }),
        prepared,
      )
    )
      fail("source-changed-during-preparation");
    mkdirSync(dir(id), { mode: 0o700 });
    syncDir(operations);
    mkdirSync(path.join(dir(id), "events"), { mode: 0o700 });
    write(path.join(dir(id), "plan.json"), planBytes);
    write(path.join(dir(id), "token-create.js"), script);
    write(path.join(dir(id), "operation.json"), encode(header));
    // Hard-link publication is atomic and exclusive, including across server
    // processes. A competing unpublished directory is retained, never applied.
    try {
      linkSync(path.join(dir(id), "operation.json"), target);
      syncDir(baselines);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST")
        return prepare(request);
      throw error;
    }
    return snapshot(load(id), true);
  };
  // An operation whose authentication reaches its own snapshot again (a
  // source selection that lists this reference) is refused by name instead of
  // recursing until the stack runs out, and a stack overflow is never read as
  // a stale source: which operations it would mark stale depends on how much
  // stack is left, and the inspection anchor chosen from them would drift
  // between identical requests (measured on the live shadcn Switch).
  const authenticating = new Set<string>();
  const get = (id: string): NativeOperationSnapshot => readOnce('snapshot:'+id, () => {
    if (authenticating.has(id)) fail('authentication-reentrant');
    const loaded = load(id);
    let compatibility;
    authenticating.add(id);
    try { compatibility = authenticate(loaded); }
    catch (error) {
      if (error instanceof RangeError) throw error;
      return snapshot(loaded, false);
    }
    finally { authenticating.delete(id); }
    return snapshot(loaded, true, compatibility);
  });
  const forBaseline = (baseline: string): NativeOperationSnapshot | null => {
    if (!present(root)) return null;
    try {
      directories();
      const target = pointer(baseline);
      if (!present(target)) {
        if (priorBaseline(baseline)) fail("baseline-reservation-missing");
        return null;
      }
      const header = JSON.parse(bytes(target).toString());
      return get(header.id);
    } catch {
      return {
        id: baseline,
        operation: "source-native-inspection",
        phase: "evidence-unavailable",
        sourceCurrent: false,
        acceptedContract: null,
        nativeQualification: "unqualified",
        counters: {
          variants: 0,
          sourceCases: 0,
          loweredCases: 0,
          variables: 0,
        },
        problems: ["native-operation-journal-unavailable"],
      };
    }
  };
  /** Pairing can recover a retained operation after source drift. Authenticate
   * its complete journal and exact reserved request, without a source verdict.
   * The transport rechecks the journal; start and dispatch still require fresh
   * source authentication before any native write. */
  const preparedLibraryPairingOperation = (request: PreparedLibraryNativeRequest): string | null => {
    if (!isPreparedLibraryNativeRequest(request)) fail('request-invalid');
    if (!present(root)) return null;
    directories();
    const target = pointer(preparedLibraryNativeReservation(request));
    if (!present(target)) return null;
    const header = JSON.parse(bytes(target).toString()) as Header;
    if (!object(header) || !UUID.test(header.id)) fail('header-invalid');
    const loaded = load(header.id);
    if (!same(loaded.header, header) || !isPreparedLibraryNativeRequest(loaded.header.request) ||
        !same(loaded.header.request, request)) fail('prepared-library-pairing-request-mismatch');
    return loaded.header.id;
  };
  const dispatch = (
    id: string,
    phase: NativeOperationPhase,
    inspectSizing = false,
    reviewedReplacementRevision?: string,
  ): NativeOperationCommand => {
    assertWriteScope();
    const loaded = load(id);
    if (loaded.state.pending) fail("native-outcome-unknown");
    if (inspectSizing && (phase !== 'component-readback' || loaded.state.phase !== 'component-structure-observed'))
      fail('sizing-observation-precondition-invalid');
    if (inspectSizing && templateGraphPlan(loaded.plan)) fail('template-graph-sizing-unqualified');
    const fixedCrossSizeReadback = phase === 'component-readback'
      ? inspectSizing ? sizingReadbackScope(loaded.state, loaded.plan) : loaded.state.fixedCrossSizeReadback
      : undefined;
    let script: string;
    let comparisonRepair: NativeComparisonRepairPlan | undefined;
    let comparisonRefresh: ReactComparisonRefresh | undefined;
    let libraryReplacementPlan: LibraryPlan | undefined;
    if (loaded.state.comparisonRefresh && !phase.endsWith("readback") && !(phase==='comparison-repair-apply'&&[2,3].includes(loaded.state.comparisonRepair?.version??0))) fail("comparison-refresh-read-only");
    if (phase === "token-create") {
      if (loaded.state.dispatchedCreate) fail("creation-already-dispatched");
      authenticate(loaded);
      script = loaded.script;
    } else if (phase === "token-readback") {
      if (loaded.state.dispatchedComponent)
        fail("component-phase-already-started");
      if (!loaded.state.identity) fail("allocation-identity-unavailable");
      // Readback remains available for known allocations after source changes.
      // It cannot authorize a write or advance a source/component baseline.
      const graph = templateGraphPlan(loaded.plan);
      if (graph && !loaded.state.templateGraphIdentity) fail('template-graph-allocation-identity-unavailable');
      script = graph ? emitNativeTemplateGraphReadbackScript(graph.input, loaded.state.templateGraphIdentity!) : emitNativeTokenContextReadbackScript(
        loaded.plan.plan.tokenInput,
        loaded.state.identity,
      );
    } else if(phase==='comparison-repair-preflight-readback'){
      comparisonRepair=availableRepair(loaded.state,loaded.plan);if(!comparisonRepair)fail('comparison-repair-unavailable');
      authenticate(loaded);script=emitNativeComparisonRepairScript(comparisonRepair,true);
    } else if(phase==='comparison-repair-apply'){
      if(loaded.state.phase!=='comparison-repair-observed'||!loaded.state.comparisonRepair||repairWasWritten(loaded.state,loaded.state.comparisonRepair))fail('comparison-repair-unavailable');
      authenticate(loaded);script=emitNativeComparisonRepairScript(loaded.state.comparisonRepair);
    } else if(phase==='library-replacement-readback') {
      if(!canReviewLibraryReplacement(loaded.state,loaded.plan)||!isPreparedLibraryNativeRequest(loaded.header.request)||!options.preparedLibrary)fail('library-replacement-unavailable');
      const prepared=options.preparedLibrary.prepare(structuredClone(loaded.header.request),loaded.plan.plan.operation);
      if(validatePreparation(prepared,id,loaded.header.request,loaded.header.policy.fileKey)!==loaded.script||!same(evidencePins(prepared),evidencePins(loaded.header)))fail('library-replacement-source-changed');
      validateLibraryReplacementPlan(loaded.header,loaded.plan,prepared.plan);
      if(loadFresh(id).fingerprint!==loaded.fingerprint)fail('evidence-changed-during-validation');
      libraryReplacementPlan=prepared.plan;
      script=emitNativeLibraryReplacementReadbackScript(libraryReplacementInput(loaded.state,loaded.plan));
    } else if(phase==='library-replacement-apply') {
      const review=loaded.state.libraryReplacement,next=loaded.state.libraryReplacementPlan;
      if(loaded.state.phase!=='library-replacement-observed'||!review||!next||reviewedReplacementRevision!==libraryReplacementReviewRevision(loaded.state)||
        loaded.state.libraryReplacementWriteRevisions?.includes(review.revision)||!isPreparedLibraryNativeRequest(loaded.header.request)||!options.preparedLibrary)fail('library-replacement-review-required');
      const replacementLoaded={...loaded,state:{...loaded.state,libraryReplacementWritten:true}};
      authenticate(replacementLoaded);
      const built=options.preparedLibrary.buildComponent(structuredClone(loaded.header.request),{
        operation:loaded.plan.plan.operation,planRevision:next.revision,journalRevision:loaded.fingerprint,
        tokens:{input:next.plan.tokenInput,identity:loaded.state.identity!,receipt:review.observation.content.tokens.receipt},
      });
      if(built.planRevision!==next.revision||typeof built.script!=='string'||!built.script.trim()||Buffer.byteLength(built.script)>4*1024*1024)fail('component-script-invalid');
      authenticate(replacementLoaded);
      script=wrapNativeLibraryReplacement(review,built.script);
    } else if (phase === 'partial-component-readback') {
      if(!canInspectPartial(loaded.state,loaded.plan)) fail('partial-observation-refused');
      // Historical allocation reads must survive a compiler/source change.
      // This never authenticates a new plan or releases its creation claim.
      script=emitNativePartialReadbackScript(partialInput(loaded.state,loaded.plan));
    } else if (phase === 'comparison-recovery-readback') {
      if(!canRecover(loaded.state,loaded.plan)) fail('comparison-recovery-refused');
      authenticate(loaded);
      script=emitNativeComparisonRecoveryReadbackScript(recoveryInput(loaded.state,loaded.plan));
    } else if (phase === 'comparison-recovery-apply') {
      if(loaded.state.phase!=='comparison-recovery-observed' || loaded.state.recoveryWritten || !loaded.state.recovery || !isReactComparisonRequest(loaded.header.request) || !options.reactComparison) fail('comparison-recovery-refused');
      authenticate(loaded);
      const recovery=loaded.state.recovery,request=loaded.header.request;
      const built=withObservedFamilyPreparation(()=>options.reactComparison!.buildComponent(request,{
        operation:loaded.plan.plan.operation,planRevision:loaded.plan.revision,journalRevision:loaded.fingerprint,
        tokens:{input:loaded.plan.plan.tokenInput,identity:loaded.state.identity!,receipt:(recovery.observation as any).content.tokens.receipt},comparisonRecovery:recovery,
      }));
      if(built.planRevision!==loaded.plan.revision || typeof built.script!=='string' || !built.script.trim() || Buffer.byteLength(built.script)>4*1024*1024) fail('component-script-invalid');
      authenticate(loaded);script=built.script;
    } else if (phase === "component-create") {
      if (loaded.state.dispatchedComponent)
        fail("component-creation-already-dispatched");
      if (isReactObservedFamilyNativeRequest(loaded.header.request) ? !options.observedFamily : isReactAuthoredNativeRequest(loaded.header.request) ? !options.reactAuthored : isPreparedLibraryNativeRequest(loaded.header.request) ? !options.preparedLibrary : isReactStateApiNativeRequest(loaded.header.request) ? !options.reactStateApi : isReactInitialNativeRequest(loaded.header.request) ? !options.reactInitial : isReactComparisonRequest(loaded.header.request) ? !options.reactComparison : isReactCallerNativeRequest(loaded.header.request) ? !options.reactCaller : isReactNativeRequest(loaded.header.request) ? !options.react : !options.buildComponent) fail("component-writer-unavailable");
      const build = () => {
        const context = verifiedTokenContext(id);
        if (context.journalRevision !== loaded.fingerprint)
          fail("journal-changed");
        const request = structuredClone(loaded.header.request);
        const built = isReactObservedFamilyNativeRequest(request) ? options.observedFamily!.buildComponent(request,context) : isReactAuthoredNativeRequest(request) ? options.reactAuthored!.buildComponent(request,context) : isPreparedLibraryNativeRequest(request) ? options.preparedLibrary!.buildComponent(request, context) : isReactStateApiNativeRequest(request) ? options.reactStateApi!.buildComponent(request, context) : isReactInitialNativeRequest(request) ? options.reactInitial!.buildComponent(request, context) : isReactComparisonRequest(request) ? withObservedFamilyPreparation(()=>options.reactComparison!.buildComponent(request, context)) : isReactCallerNativeRequest(request) ? options.reactCaller!.buildComponent(request, context) : isReactNativeRequest(request) ? options.react!.buildComponent(request, context)
          : options.buildComponent!(request, context);
        if (
          built.planRevision !== loaded.plan.revision ||
          typeof built.script !== "string" ||
          !built.script.trim() ||
          Buffer.byteLength(built.script) > 4 * 1024 * 1024
        )
          fail("component-script-invalid");
        // Compilation may reenter the manager or race another host process.
        authenticate(loaded);
        return built.script;
      };
      // Family evidence may be shared only through this pre-append computation.
      // The scope has ended before the fresh nonce and durable dispatch below;
      // pendingCommand independently authenticates again after publication.
      script = isReactObservedFamilyNativeRequest(loaded.header.request) ||
        (isReactComparisonRequest(loaded.header.request) && loaded.header.request.version === 5)
        ? withObservedFamilyCommandPreparation(build) : build();
    } else if (phase === "component-readback") {
      // Known allocations remain inspectable when the source changes. This
      // observes the saved plan only; sourceCurrent is checked separately and
      // observation never authorizes admission, allocation or baseline changes.
      if(isComparisonPlan(loaded.plan) && isReactComparisonRequest(loaded.header.request) && options.reactComparison?.refresh) {
        try {
          const request=structuredClone(loaded.header.request);
          const fresh=withObservedFamilyPreparation(()=>options.reactComparison!.refresh!(request,loaded.plan.plan.operation));
          refreshedComparisonPlan(loaded.plan,loaded.header.request,fresh);
          if(loadFresh(id).fingerprint!==loaded.fingerprint) fail('evidence-changed-during-validation');
          if (!same(fresh.plan,loaded.plan)) comparisonRefresh=fresh;
        } catch { /* Historical reads remain possible; freshness still refuses. */ }
      }
      script = isComparisonPlan(loaded.plan) ? emitNativeContractComparisonReadbackScript(comparisonObservationInput({...loaded.state,...(comparisonRefresh?{comparisonRefresh}:{})}, loaded.plan), true) : emitNativeInspectionReadbackScript(
        componentObservationInput({ ...loaded.state, ...(fixedCrossSizeReadback ? { fixedCrossSizeReadback } : {}) }, loaded.plan), true,
        isReactCallerNativeRequest(loaded.header.request) || isReactAuthoredNativeRequest(loaded.header.request),
      );
    } else fail("phase-invalid");
    const command: NativeOperationCommand = {
      version: 1,
      kind: "SOURCE-NATIVE-OPERATION",
      operationId: id,
      phase,
      attemptId: randomUUID(),
      nonce: randomBytes(32).toString("hex"),
      fileKey: loaded.header.policy.fileKey,
      planRevision: loaded.plan.revision,
      scriptSha256: sha(script),
      readOnly: phase.endsWith("-readback"),
      script,
      ...(fixedCrossSizeReadback ? { fixedCrossSizeReadback } : {}),
    };
    append(loaded, { kind: "dispatch", command, ...(comparisonRepair?{comparisonRepair}:{}),...(comparisonRefresh?{comparisonRefresh}:{}),...(libraryReplacementPlan?{libraryReplacementPlan}:{}) });
    return structuredClone(command);
  };
  const acceptResult = <T>(
    id: string,
    envelope: NativeOperationResult,
    finish: (loaded: Loaded, envelope: NativeOperationResult) => T,
  ): T => {
    assertWriteScope();
    const serialized = encode(envelope);
    if (Buffer.byteLength(serialized) > 4 * 1024 * 1024)
      fail("result-too-large");
    // Validate the bytes that will actually persist, including omission of
    // undefined fields in an in-process transport's malformed response.
    envelope = JSON.parse(serialized) as NativeOperationResult;
    const loaded = load(id);
    const prior = loaded.events.find(
      (e) =>
        e.kind === "result" && e.envelope.attemptId === envelope?.attemptId,
    );
    if (prior?.kind === "result") {
      if (!same(prior.envelope, envelope)) fail("result-replay-conflict");
      return finish(loaded, envelope);
    }
    if (!loaded.state.pending) fail("unsolicited-result");
    correlate(envelope, loaded.state.pending);
    // Preserve the native acknowledgement even when fresh source validation
    // fails: allocated IDs must never be lost because the source moved meanwhile.
    append(loaded, { kind: "result", envelope: structuredClone(envelope) });
    const next = load(id);
    return finish(next, envelope);
  };
  const accept = (id: string, envelope: NativeOperationResult): NativeOperationSnapshot =>
    acceptResult(id, envelope, loaded => snapshot(loaded, current(loaded)));
  // Reopening the complete journal above must succeed before the companion can
  // discard its saved result. Fresh source authority belongs to views/commands.
  const acceptDelivery = (id: string, envelope: NativeOperationResult): NativeOperationReceipt =>
    acceptResult(id, envelope, (loaded, result) => ({status:'result-recorded',id:loaded.header.id,
      attemptId:result.attemptId,nativeQualification:'unqualified'}));
  const retryObservation = (id: string) => {
    assertWriteScope();
    const loaded = load(id);
    const phase =
      loaded.state.pending?.phase ??
      (canInspectPartial(loaded.state,loaded.plan) ? 'partial-component-readback' : loaded.state.phase === "observation-refused"
        ? "token-readback"
        : loaded.state.phase === "component-observation-refused" ||
            loaded.state.phase === "component-structure-observed"
          ? "component-readback"
          : undefined);
    if (phase !== "token-readback" && phase !== "component-readback" && phase !== "partial-component-readback" && phase !== "library-replacement-readback" && phase !== "comparison-recovery-readback" && phase !== "comparison-repair-preflight-readback")
      fail("observation-retry-refused");
    if (loaded.state.pending) {
      append(loaded, {
        kind: "abandon-observation",
        attemptId: loaded.state.pending.attemptId,
      });
    }
    return dispatch(id, phase);
  };
  const retryCreation = (id: string) => {
    assertWriteScope();
    const loaded = load(id);
    if (
      loaded.state.pending ||
      loaded.state.identity ||
      loaded.state.phase !== "creation-refused"
    )
      fail("creation-retry-refused");
    authenticate(loaded);
    append(loaded, { kind: "retry-refused-creation" });
    return dispatch(id, "token-create");
  };
  /** Private host accessor for the next component phase. Reopens and validates
   * the entire journal and fresh source before returning native identities.
   * This is never included in public snapshots or returned by an HTTP route. */
  const verifiedTokenContext = (id: string) => {
    const loaded = load(id);
    if (
      loaded.state.phase !== "tokens-observed" ||
      loaded.state.pending ||
      !loaded.state.identity
    )
      fail("verified-token-observation-required");
    authenticate(loaded);
    const event = [...loaded.events]
      .reverse()
      .find(
        (e) => e.kind === "result" && e.envelope.phase === "token-readback",
      );
    if (event?.kind !== "result") fail("verified-token-observation-required");
    const result = event.envelope.result as NativeTokenReadbackResult;
    if (
      observe(result, loaded.state.identity, loaded.plan, loaded.state.templateGraphIdentity).phase !==
        "tokens-observed" ||
      !result.receipt
    )
      fail("verified-token-observation-required");
    return structuredClone({
      operation: { id, fileKey: loaded.header.policy.fileKey },
      planRevision: loaded.plan.revision,
      journalRevision: loaded.fingerprint,
      tokens: {
        input: loaded.plan.plan.tokenInput,
        identity: loaded.state.identity,
        receipt: templateGraphPlan(loaded.plan) ? (result.receipt as any).source : result.receipt,
      },
      ...(templateGraphPlan(loaded.plan) ? { templateGraph: { identity: loaded.state.templateGraphIdentity!, receipt: result.receipt as any } } : {}),
    });
  };
  return {
    withReadSnapshot,
    prepare,
    get,
    forBaseline,
    preparedLibraryPairingOperation,
    /** Historical identity only; fresh supplied captures are checked separately. */
    preparedLibraryTarget(id: string) {
      const loaded = load(id), target = loaded.state.componentCreation?.target;
      if (!isPreparedLibraryNativeRequest(loaded.header.request) || loaded.state.phase !== 'component-structure-observed' ||
          loaded.state.pending || loaded.state.problems.length || !target || !['COMPONENT', 'COMPONENT_SET'].includes(target.type))
        fail('prepared-library-observed-target-required');
      authenticate(loaded);
      return {fileKey: loaded.header.policy.fileKey, nodeId: target.id, type: target.type, journalRevision: loaded.fingerprint};
    },
    dispatch: (id: string, phase: NativeOperationPhase) => dispatch(id, phase),
    reviewLibraryReplacement:(id:string)=>dispatch(id,'library-replacement-readback'),
    applyLibraryReplacement:(id:string,revision:string)=>dispatch(id,'library-replacement-apply',false,revision),
    accept,
    acceptDelivery,
    retryObservation,
    inspectSizing: (id: string) => dispatch(id, 'component-readback', true),
    retryCreation,
    verifiedTokenContext,
    reactStateApiRequest(id:string):ReactStateApiNativeRequest {
      const {header}=load(id);
      if(!isReactStateApiNativeRequest(header.request))fail('react-state-api-operation-required');
      return structuredClone(header.request);
    },
    /** Desired source; the original request above remains historical review evidence. */
    reactEffectiveStateApiRequest(id: string): ReactStateApiNativeRequest {
      const { header } = load(id);
      if (!isReactStateApiNativeRequest(header.request)) fail('react-state-api-operation-required');
      return structuredClone(effectiveSource(id, header.request) as ReactStateApiNativeRequest);
    },
    reactInitialRequest(id: string): ReactInitialNativeRequest {
      const { header } = load(id);
      if (!isReactInitialNativeRequest(header.request)) fail('react-initial-operation-required');
      // Original-source images shown beside the native states follow the
      // observation this operation follows today.
      return structuredClone(effectiveSource(id, header.request) as ReactInitialNativeRequest);
    },
    reactUpdateBaseline(id: string, baselineRevision?: string) {
      const loaded = baselineRevision === undefined ? load(id)
        : readOnce('baseline:'+id+':'+baselineRevision, () => loadFresh(id,baselineRevision));
      if (!isNativeSourcePin(loaded.header.request) ||
          !isReactPlan(loaded.plan) || !['component-structure-observed','component-observation-refused'].includes(loaded.state.phase) ||
          loaded.state.pending || !loaded.state.imageReadback)
        fail('react-update-verified-baseline-required');
      // The old compiler plan is historical evidence, not write authority.
      // An update must separately authenticate and pin its current desired input.
      const input = componentObservationInput(loaded.state, loaded.plan) as import('../core/native-source-observation.js').NativeContractObservationInput;
      delete input.allocationAnchor;
      const receipt = structuredClone(loaded.state.imageReadback.result) as unknown as import('../core/native-source-observation.js').NativeSourceReadback;
      delete receipt.images;
      if (loaded.state.phase !== 'component-structure-observed' && !nativeDefaultFillRepairBaseline(input, receipt))
        fail('react-update-verified-baseline-required');
      return structuredClone({ input, receipt, request: loaded.header.request, source: effectiveSource(id, loaded.header.request),
        journalRevision: loaded.fingerprint });
    },
    /** Current parent context for a fresh correction observation. No historical
     * prefix is selected here, and an in-flight parent read cannot be ignored. */
    reactUpdateJournalRevision(id: string) {
      const loaded=load(id);
      if (!isNativeSourcePin(loaded.header.request) ||
          loaded.state.pending) fail('react-update-parent-context-unavailable');
      return loaded.fingerprint;
    },
    /** Authenticate an ordinary root caller's birth against the complete
     * current journals. Historical callers stay intact; an existing operation
     * can resume only under its own exact verified parent revision. Template
     * callers additionally require the full inventory checked below. */
    reactRootComparisonBirth(parentId: string, birth: ReactComparisonBirth) {
      const parent=load(parentId);
      if(!isReactNativeRequest(parent.header.request)||parent.header.request.version!==1||!isReactPlan(parent.plan)||
          templateGraphPlan(parent.plan)||parent.state.pending||!parent.state.imageReadback||
          !['component-structure-observed','component-observation-refused'].includes(parent.state.phase))
        fail('react-parent-observation-required');
      if(!birth||Object.keys(birth).sort().join(',')!=='operationId,parentUpdate'||!UUID.test(birth.operationId)||
          birth.operationId===parentId||!isReactComparisonParentUpdate(birth.parentUpdate))fail('react-caller-birth-invalid');
      let caller: Loaded|undefined;
      if(present(dir(birth.operationId))) {
        caller=load(birth.operationId);
        const request=caller.header.request;
        if(!isReactComparisonRequest(request)||request.version!==4||request.parentOperationId!==parentId||
            !same(request.parentUpdate,birth.parentUpdate)||!isComparisonPlan(caller.plan))fail('react-caller-birth-invalid');
        const comparison=caller.plan.plan.comparison,receipt=structuredClone(comparison.receipt);delete receipt.images;
        if(revisionOf({input:comparison.parent,receipt})!==birth.parentUpdate.observationRevision)
          fail('react-caller-birth-parent-changed');
      }
      if(loadFresh(parentId).fingerprint!==parent.fingerprint||
          (caller&&loadFresh(birth.operationId).fingerprint!==caller.fingerprint))fail('react-caller-birth-evidence-changed');
    },
    /** Current, independently observed caller journals. These records preserve
     * their original parent revision; an update chain must reconcile it before
     * writing. Source recompilation is intentionally separate: a retained
     * caller's historical source need not equal the main's desired successor. */
    reactTemplateConsumerBaselines(parentId: string,
      baselineRevisions: Array<{ operationId: string; journalRevision: string }> = [], birth?:ReactComparisonBirth) {
      const parent = load(parentId);
      if (!isNativeSourcePin(parent.header.request) || !isReactPlan(parent.plan) ||
          !templateGraphPlan(parent.plan) || parent.state.pending || !parent.state.componentCreation ||
          !parent.state.templateGraphIdentity) fail('template-consumer-parent-unavailable');
      const parentInput = componentObservationInput(parent.state, parent.plan) as NativeContractObservationInput;
      const discover = () => readdirSync(operations).filter(id => UUID.test(id)).sort().filter(id => {
        ensure(dir(id));
        const header = JSON.parse(bytes(path.join(dir(id), 'operation.json')).toString()) as Header;
        // Discovery is not authority. Even an invalid related request must be
        // loaded and refused, rather than disappearing from the inventory.
        return (header.request as any)?.parentOperationId === parentId;
      });
      const allIds = discover();
      if (allIds.length > 100) fail('template-consumer-inventory-too-large');
      if (!Array.isArray(baselineRevisions) || baselineRevisions.length > 100)
        fail('template-consumer-baseline-pin-invalid');
      // Only this new caller may authenticate its own creation against the
      // immediately preceding verified update. Normal update preparation and
      // all other callers still see the complete, possibly pending inventory.
      let excluded:Loaded|undefined;
      if(birth) {
        if(Object.keys(birth).sort().join(',')!=='operationId,parentUpdate' || !UUID.test(birth.operationId) ||
            birth.operationId===parentId || !isReactComparisonParentUpdate(birth.parentUpdate) ||
            baselineRevisions.some(pin=>pin.operationId===birth.operationId)) fail('template-consumer-birth-invalid');
        if(allIds.length===100&&!allIds.includes(birth.operationId))fail('template-consumer-inventory-too-large');
        if(allIds.includes(birth.operationId)) {
          excluded=load(birth.operationId);
          const r=excluded.header.request;
          if(!isReactComparisonRequest(r)||r.version!==4||r.parentOperationId!==parentId||
              !same(r.parentUpdate,birth.parentUpdate)||!isComparisonPlan(excluded.plan)) fail('template-consumer-birth-invalid');
          const comparison=excluded.plan.plan.comparison,receipt=structuredClone(comparison.receipt);delete receipt.images;
          if(revisionOf({input:comparison.parent,receipt})!==birth.parentUpdate.observationRevision)
            fail('template-consumer-birth-parent-changed');
        }
      }
      const ids=allIds.filter(id=>id!==birth?.operationId);
      const pins = new Map<string, string>();
      for (const pin of baselineRevisions) {
        if (!pin || !UUID.test(pin.operationId) || !HASH.test(pin.journalRevision) || pins.has(pin.operationId) ||
            !ids.includes(pin.operationId)) fail('template-consumer-baseline-pin-invalid');
        pins.set(pin.operationId, pin.journalRevision);
      }
      const consumers = ids.map(id => {
        const current = load(id), revision = pins.get(id);
        // Only the update store may select a WRITTEN historical prefix. The
        // complete current journal is still checked, including pending work
        // and every suffix event; a refresh/repair cannot be hidden by a pin.
        const loaded = revision === undefined ? current
          : readOnce('baseline:' + id + ':' + revision, () => loadFresh(id, revision));
        const { header, state, plan } = loaded;
        if (!isReactComparisonRequest(header.request) || header.request.parentOperationId !== parentId ||
            !isComparisonPlan(plan) || state.pending || state.phase !== 'component-structure-observed' ||
            !state.imageReadback) fail('template-consumer-observation-required:' + id);
        const input = comparisonObservationInput(state, plan as ComparisonPlan);
        if (!input.comparison.textTemplate || !same(input.comparison.parent.operation, parentInput.operation) ||
            !same(input.comparison.parent.creation, parentInput.creation) ||
            !same(input.comparison.parent.tokenIdentity, parentInput.tokenIdentity) ||
            !same(input.comparison.parent.templateGraph?.identity, parentInput.templateGraph?.identity))
          fail('template-consumer-parent-identity-changed:' + id);
        const baseline = structuredClone(state.imageReadback!.result) as NativeTemplateConsumerInput['baseline'];
        if (verifyNativeContractComparisonReadback(input, baseline).status !== 'supported-comparison-structure-observed')
          fail('template-consumer-observation-invalid:' + id);
        delete baseline.images; delete baseline.parent.images; delete baseline.content.images;
        const cleanInput = structuredClone(input); delete cleanInput.comparison.receipt.images;
        return { operationId: id, journalRevision: loaded.fingerprint,
          currentJournalRevision: current.fingerprint, input: cleanInput, baseline };
      });
      // A fresh call outside a display snapshot always validates full journals.
      // Recheck both membership and fingerprints before exposing the inventory.
      if (!same(allIds, discover()) || loadFresh(parentId).fingerprint !== parent.fingerprint ||
          (excluded&&loadFresh(excluded.header.id).fingerprint!==excluded.fingerprint) ||
          consumers.some(c => loadFresh(c.operationId).fingerprint !== c.currentJournalRevision))
        fail('template-consumer-evidence-changed');
      return structuredClone({ parentJournalRevision: parent.fingerprint, consumers,
        // A later independent update observation must pin this current context,
        // not just the immutable prefixes used to reconstruct value history.
        currentRevision: revisionOf({ parent: parent.fingerprint,
          consumers: consumers.map(c => ({ operationId: c.operationId, journalRevision: c.currentJournalRevision })) }) });
    },
    /** Creation pin of an operation that can follow a later source observation. */
    reactSuccessionSubject(id: string) {
      const loaded = load(id), { header } = loaded;
      if (!isReactStateApiNativeRequest(header.request) && !isReactInitialNativeRequest(header.request) &&
          !(isReactAuthoredNativeRequest(header.request) && header.request.version === 3) && !(isReactNativeRequest(header.request) && header.request.version === 1))
        fail('react-succession-kind-unsupported');
      // Only a finished, observed operation can follow another source revision.
      if (loaded.state.pending || !['component-structure-observed','component-observation-refused'].includes(loaded.state.phase))
        fail('react-succession-operation-unsettled');
      return structuredClone(header.request);
    },
    reactRequest(id: string): ReactNativeRequest {
      const { header } = load(id);
      if (!isReactNativeRequest(header.request)) fail('react-operation-required');
      return structuredClone(header.request);
    },
    /** The sealed root observation this operation follows today. */
    reactEffectiveRequest(id: string): ReactNativeRequest {
      const { header } = load(id);
      if (!isReactNativeRequest(header.request)) fail('react-operation-required');
      return structuredClone(effectiveSource(id, header.request) as ReactNativeRequest);
    },
    reactSourceRequest(id: string): ReactNativeRequest {
      const { header } = load(id);
      const request = isReactComparisonRequest(header.request) ? header.request.root : header.request;
      if (!isReactNativeRequest(request)) fail('react-operation-required');
      return structuredClone(request);
    },
    reactFamilyRequest(id:string):ReactObservedFamilyNativeRequest|null {
      const {header}=load(id);return isReactObservedFamilyNativeRequest(header.request)?structuredClone(header.request):null;
    },
    verifiedObservedFamilyObservation(id:string) {
      const loaded=load(id);
      if(!isReactObservedFamilyNativeRequest(loaded.header.request)||!isFamilyPlan(loaded.plan)||
          loaded.state.phase!=='component-structure-observed'||loaded.state.pending||!loaded.state.imageReadback)
        fail('react-family-parent-observation-required');
      authenticate(loaded);
      // This uses the complete main/template graph, not an individual variant.
      const input=componentObservationInput(loaded.state,loaded.plan) as NativeContractObservationInput;delete input.allocationAnchor;
      const receipt=structuredClone(loaded.state.imageReadback.result) as unknown as import('../core/native-source-observation.js').NativeSourceReadback;delete receipt.images;
      return structuredClone({input,receipt,request:loaded.header.request});
    },
    verifiedReactObservation(id: string) {
      const loaded = load(id);
      if (!isReactNativeRequest(loaded.header.request) || !isReactPlan(loaded.plan) ||
          !['component-structure-observed','component-observation-refused'].includes(loaded.state.phase) || loaded.state.pending || !loaded.state.imageReadback)
        fail('react-parent-observation-required');
      const updated = options.react?.updatedObservation?.(id);
      if (updated) return structuredClone({ ...updated, request: loaded.header.request });
      if (loaded.state.phase !== 'component-structure-observed') fail('react-parent-observation-required');
      authenticate(loaded);
      const input = componentObservationInput(loaded.state, loaded.plan) as import('../core/native-source-observation.js').NativeContractObservationInput;
      delete input.allocationAnchor;
      const receipt = structuredClone(loaded.state.imageReadback.result) as unknown as import('../core/native-source-observation.js').NativeSourceReadback;
      delete receipt.images;
      return structuredClone({ input, receipt, request: loaded.header.request });
    },
    /** Select current creation authority without rewriting the historical
     * request used by existing comparison operations. */
    verifiedReactCallerObservation(id:string) {
      const loaded=load(id);
      if(!isReactNativeRequest(loaded.header.request)||loaded.header.request.version!==1||!isReactPlan(loaded.plan)||
          loaded.state.pending||!loaded.state.imageReadback||!['component-structure-observed','component-observation-refused'].includes(loaded.state.phase))
        fail('react-parent-observation-required');
      const updated=options.react?.updatedObservation?.(id,'caller');
      if(updated) {
        if(!updated.input.component.rootSlot||!isReactComparisonParentUpdate(updated.parentUpdate))fail('react-updated-caller-unqualified');
        return structuredClone({...updated,request:effectiveSource(id,loaded.header.request) as ReactNativeRequest});
      }
      if(loaded.state.phase!=='component-structure-observed')fail('react-parent-observation-required');
      authenticate(loaded);
      const input=componentObservationInput(loaded.state,loaded.plan) as NativeContractObservationInput;delete input.allocationAnchor;
      const receipt=structuredClone(loaded.state.imageReadback.result) as unknown as import('../core/native-source-observation.js').NativeSourceReadback;delete receipt.images;
      return structuredClone({input,receipt,request:loaded.header.request,parentUpdate:undefined});
    },
    verifiedReactInitialObservation(id: string) {
      const loaded = load(id);
      if (!isReactInitialNativeRequest(loaded.header.request) || !isReactPlan(loaded.plan) ||
          !['component-structure-observed','component-observation-refused'].includes(loaded.state.phase) || loaded.state.pending || !loaded.state.imageReadback)
        fail('react-parent-observation-required');
      const updated = options.react?.updatedObservation?.(id);
      if (updated) return structuredClone({ ...updated, request: loaded.header.request });
      if (loaded.state.phase !== 'component-structure-observed') fail('react-parent-observation-required');
      authenticate(loaded);
      const input = componentObservationInput(loaded.state, loaded.plan) as import('../core/native-source-observation.js').NativeContractObservationInput;
      delete input.allocationAnchor;
      const receipt = structuredClone(loaded.state.imageReadback.result) as unknown as import('../core/native-source-observation.js').NativeSourceReadback;
      delete receipt.images;
      return structuredClone({ input, receipt, request: loaded.header.request });
    },
    reactOwnershipRequest(id: string) {
      const {header} = load(id);
      if (!isReactNativeRequest(header.request) && !isReactAuthoredNativeRequest(header.request)) fail('react-ownership-operation-required');
      return isReactAuthoredNativeRequest(header.request)?reactAuthoredOwnershipAnchor(header.request):structuredClone(header.request);
    },
    reactAuthoredRequest(id:string) {
      const {header}=load(id);
      if(!isReactAuthoredNativeRequest(header.request))fail('react-authored-operation-required');
      return structuredClone(header.request);
    },
    reactEffectiveAuthoredRequest(id:string) {
      const {header}=load(id);
      if(!isReactAuthoredNativeRequest(header.request))fail('react-authored-operation-required');
      const current=effectiveSource(id,header.request);
      if(!isReactAuthoredNativeRequest(current))fail('react-authored-operation-required');
      return structuredClone(current);
    },
    reactIdentity(id: string) {
      const { header,plan } = load(id);
      if(isReactObservedFamilyNativeRequest(header.request)&&isFamilyPlan(plan))return {
        authored:false,referenceId:header.request.referenceId,caseId:plan.plan.baseCaseId,
        ownershipId:plan.plan.ownership.id,fileKey:header.policy.fileKey,
      };
      if (isReactCallerNativeRequest(header.request)) return {
        authored: false, referenceId: header.request.referenceId, caseId: header.request.caseId,
        ownershipId: header.request.ownership.id, fileKey: header.policy.fileKey,
      };
      const effective = isReactComparisonRequest(header.request) ? header.request.root : effectiveSource(id, header.request as NativeSourcePin);
      if(isReactAuthoredNativeRequest(effective))return {
        authored:true, referenceId:effective.referenceId,caseId:effective.caseId,
        ownershipId:effective.ownership.id,fileKey:header.policy.fileKey,
      };
      const pin = isReactStateApiNativeRequest(effective) ? effective.initial : effective;
      const request = isReactInitialNativeRequest(pin) ? { ...pin.anchor, caseId: pin.caseId } : pin;
      if (!isReactNativeRequest(request)) fail('react-operation-required');
      return { authored:false, referenceId: request.referenceId, caseId: request.caseId,
        ownershipId: request.ownership.id, fileKey: header.policy.fileKey };
    },
    /** Existing operations for these source cases that follow another source
     * revision. They are candidates for an explicit succession, never listed
     * as current and never matched by recency. */
    listReactMoved(referenceId: string, currentStateApi?: (caseId: string) => ReactStateApiNativeRequest|ReactAuthoredStateApiNativeRequest,
      currentInitial?: (caseId: string) => ReactInitialNativeRequest) {
      // A fresh checkout has no operations directory until the first operation
      // is prepared: nothing has moved yet, which is not a failure.
      if (!present(operations)) return [];
      return withReadSnapshot(() => readdirSync(operations).filter(id => UUID.test(id)).flatMap(id => {
        const loaded = load(id), creation = loaded.header.request;
        if (!isReactStateApiNativeRequest(creation) && !isReactInitialNativeRequest(creation) &&
            !(isReactAuthoredNativeRequest(creation) && creation.version === 3) && !(isReactNativeRequest(creation) && creation.version === 1)) return [];
        // Positional `instance-N` initial states cannot follow a later observation.
        if (isReactInitialNativeRequest(creation) && creation.version !== 1) return [];
        let pin: NativeSourcePin, successionProblem: string | undefined;
        // An unreadable record must stay VISIBLE here: hidden, the only path left
        // under a changed source would allocate a second component.
        try { pin = effectiveSource(id, creation) as NativeSourcePin; }
        catch { pin = creation; successionProblem = 'native-source-succession-unreadable:' + id; }
        const followed = nativeSourcePinReference(pin);
        // Observer changes can require fresh initial states or a state experiment
        // without changing the React reference. Compare complete pins.
        let stateExperimentChanged = false, observationRequired = false;
        if ((isReactStateApiNativeRequest(pin) || pin.kind==='react-authored-draft') && currentStateApi) {
          try { stateExperimentChanged = !same(pin, currentStateApi(nativeSourcePinCase(pin))); }
          catch { stateExperimentChanged = true; observationRequired = true; }
        } else if (isReactInitialNativeRequest(pin) && currentInitial) {
          try { stateExperimentChanged = !same(pin, currentInitial(nativeSourcePinCase(pin))); }
          catch { stateExperimentChanged = true; observationRequired = true; }
        }
        if ((followed === referenceId && !successionProblem && !stateExperimentChanged) || !['component-structure-observed','component-observation-refused'].includes(loaded.state.phase)) return [];
        return [{ ...(successionProblem ? { successionProblem } : {}), observationRequired, operationId: id, caseId: nativeSourcePinCase(pin), kind: isReactStateApiNativeRequest(pin)||pin.kind==='react-authored-draft' ? 'state-api' as const : isReactInitialNativeRequest(pin) ? 'initial' as const : 'root' as const,
          followedReferenceId: followed, fileKey: loaded.header.policy.fileKey, phase: loaded.state.phase }];
      }));
    },
    listReact(referenceId: string, kind?: 'root' | 'mains' | 'authored',
      comparisonQuery?: {parentOperationId:string;caseId:string;ownershipId:string},
      inspectionQuery?: {operationId:string} | {caseId:string;ownershipId:string}) {
      return withReadSnapshot(() => {
      if (!HASH.test(referenceId) || (comparisonQuery && (kind !== undefined ||
          !UUID.test(comparisonQuery.parentOperationId) || !UUID.test(comparisonQuery.ownershipId) ||
          !/^[a-z][a-z-]{0,79}$/.test(comparisonQuery.caseId))) ||
          (inspectionQuery && (comparisonQuery !== undefined || !object(inspectionQuery) ||
            !('operationId' in inspectionQuery
              ? kind === undefined && Object.keys(inspectionQuery).join(',') === 'operationId' && UUID.test(inspectionQuery.operationId)
              : kind === 'root' && Object.keys(inspectionQuery).sort().join(',') === 'caseId,ownershipId' &&
                /^[a-z][a-z-]{0,79}$/.test(inspectionQuery.caseId) && UUID.test(inspectionQuery.ownershipId))))) fail('request-invalid');
      if (!present(root)) return [];
      directories();
      type ListingRow={caseId:string;ownershipId:string;kind:'family'|'root'|'nested'|'comparison'|'initial'|'state-api'|'authored'|'authored-initial'|'authored-state-api';
        family?:Pick<FamilyPlan['plan'],'axis'|'members'>;nestedInstanceId?:string;stateApiObservation?:ReactStateApiNativeRequest['observation'];
        initialObservation?:ReactInitialNativeRequest['observation'];parentOperationId?:string;sourceOperationId?:string;
        successionProblem?:string;fileKey:string;operation:ReturnType<typeof get>};
      const ids = inspectionQuery && 'operationId' in inspectionQuery ? [inspectionQuery.operationId]
        : readdirSync(operations).filter(id => UUID.test(id));
      return ids.flatMap((id):ListingRow[] => {
        if (comparisonQuery || inspectionQuery) ensure(dir(id));
        const header = JSON.parse(bytes(path.join(dir(id), 'operation.json')).toString()) as Header;
        if ((comparisonQuery || inspectionQuery) &&
            (!object(header) || header.version !== 1 || header.id !== id || !validRequest(header.request))) fail('header-invalid');
        if (comparisonQuery) {
          // Per-case preparation needs only matching comparisons, not fresh
          // authentication of every historical operation. Headers select;
          // the unchanged journal/source checks below still authorize the row.
          if (!object(header) || header.version !== 1 || header.id !== id || !validRequest(header.request))
            fail('header-invalid');
          if (!isReactComparisonRequest(header.request) || header.request.root.referenceId !== referenceId ||
              header.request.parentOperationId !== comparisonQuery.parentOperationId ||
              header.request.root.caseId !== comparisonQuery.caseId ||
              header.request.root.ownership.id !== comparisonQuery.ownershipId) return [];
          if (!same(load(id).header, header)) fail('header-changed');
        }
        if (kind === 'root' && !isReactNativeRequest(header.request)) return [];
        if (kind === 'mains' && !isReactNativeRequest(header.request) && !isReactInitialNativeRequest(header.request)) return [];
        // Filtered BEFORE get(): authenticating a state-API draft selects its
        // inspection source, which lists this reference again (see get()).
        if (kind === 'authored' && !(isReactAuthoredNativeRequest(header.request) && header.request.version !== 2 && header.request.version !== 3)) return [];
        if(isReactObservedFamilyNativeRequest(header.request)) {
          if(header.request.referenceId!==referenceId)return [];
          const loaded=load(id);if(!isFamilyPlan(loaded.plan))fail('react-family-plan-required');
          if (inspectionQuery && !same(loaded.header,header)) fail('header-changed');
          return [{caseId:loaded.plan.plan.baseCaseId,ownershipId:loaded.plan.plan.ownership.id,kind:'family' as const,
            family:{axis:structuredClone(loaded.plan.plan.axis),members:structuredClone(loaded.plan.plan.members)},
            fileKey:header.policy.fileKey,operation:get(id)}];
        }
        const comparison = isReactComparisonRequest(header.request) ? header.request : undefined;
        // One unreadable succession journal fails THAT operation closed (its
        // update planning refuses by name); it must not take the listing down.
        let pin: unknown, successionProblem: string | undefined;
        try { pin = comparison ? undefined : effectiveSource(id, header.request); }
        catch (error) {
          const message = error instanceof Error ? error.message : '';
          // Identifier-shaped names only, as for every other refusal that reaches the browser.
          pin = header.request; successionProblem = (/^[a-z][a-z0-9-]{2,100}$/.test(message) ? message : 'native-source-succession-unreadable') + ':' + id;
        }
        const stateApi = isReactStateApiNativeRequest(pin) ? pin : undefined;
        const initial = stateApi?.initial ?? (isReactInitialNativeRequest(pin) ? pin : undefined);
        const request = initial ? { ...initial.anchor, caseId: initial.caseId } : comparison?.root ?? pin;
        if (!(isReactNativeRequest(request) || isReactAuthoredNativeRequest(request)) || request.referenceId !== referenceId) return [];
        // A root lookup selects by the effective source pin, after checking any
        // succession. Header discovery never grants authority: get() still
        // validates the selected complete journal and current source below.
        if (inspectionQuery && !('operationId' in inspectionQuery) &&
            (!isReactNativeRequest(request) || request.version !== 1 || request.caseId !== inspectionQuery.caseId ||
              request.ownership.id !== inspectionQuery.ownershipId)) return [];
        if (inspectionQuery && !same(load(id).header,header)) fail('header-changed');
        // get() verifies the saved journal and separately reports source freshness.
        return [{ ...(successionProblem ? { successionProblem } : {}), caseId: request.caseId, ownershipId: request.ownership.id, kind: isReactAuthoredNativeRequest(request) ? request.version===3?'authored-state-api' as const:request.version===2?'authored-initial' as const:'authored' as const : stateApi ? 'state-api' as const : initial ? 'initial' as const : comparison ? 'comparison' as const : request.version !== 1 ? 'nested' as const : 'root' as const,
          ...(isReactNativeRequest(request) && request.version !== 1 ? { nestedInstanceId: request.selection!.instanceId } : {}),
          ...(stateApi ? { stateApiObservation: structuredClone(stateApi.observation) } : {}),
          ...(initial ? { initialObservation: structuredClone(initial.observation) } : {}),
          ...(comparison ? { parentOperationId: comparison.parentOperationId, sourceOperationId: comparison.version === 3 || comparison.version === 4 || comparison.version === 5 ? id : comparison.parentOperationId } : {}),
          fileKey: header.policy.fileKey, operation: get(id) }];
      });
      });
    },
    /** Transport scheduling only. Freshness is intentionally absent; writes
     * still authenticate their source during dispatch and first delivery. */
    deliveryState(id: string) {
      const { state, header } = load(id);
      return { phase: state.phase, pendingPhase: state.pending?.phase, fileKey: header.policy.fileKey };
    },
    abandonedObservationPhase(id: string, attemptId: string) {
      const loaded = load(id);
      if (
        !loaded.events.some(
          (event) =>
            event.kind === "abandon-observation" &&
            event.attemptId === attemptId,
        )
      )
        return null;
      const event = loaded.events.find(
        (event) =>
          event.kind === "dispatch" && event.command.attemptId === attemptId,
      );
      if (event?.kind !== "dispatch" || !event.command.readOnly) return null;
      return event.command.phase;
    },
    image(id: string, attemptId: string, hash: string) {
      if (!UUID.test(attemptId) || !HASH.test(hash))
        fail("image-request-invalid");
      const artifacts = imageArtifacts(load(id));
      if (
        !artifacts ||
        artifacts.attemptId !== attemptId ||
        !artifacts.bytes.has(hash)
      )
        fail("image-unavailable");
      return Buffer.from(artifacts.bytes.get(hash)!);
    },
    /** Trusted transport only. Never include executable bytes in a public
     * snapshot. Reauthenticate write inputs immediately before first delivery. */
    pendingCommand(id: string): NativeOperationCommand | null {
      assertWriteScope();
      const loaded = load(id);
      if (!loaded.state.pending) return null;
      if (!loaded.state.pending.readOnly) authenticate(loaded);
      return structuredClone(loaded.state.pending);
    },
  };
}
