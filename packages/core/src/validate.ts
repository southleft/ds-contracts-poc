import {revisionOf} from './contract-provenance.js';
import {scalarTextSizeInput} from '@ds-contracts/schema';
import {affineInstanceComposition} from './instance-affine-composition.js';
import {solidFillPartBindingPlan,solidFillPartTokenError} from './solid-fill-binding-tokens.js';
import {textStateTarget} from './text-state-target.js';
import {resolveLayout} from '@ds-contracts/schema';
import {instanceInsideStrokeChildIssue} from './instance-inside-stroke.js';
import {instanceIntrinsicSizePlan} from './instance-intrinsic-size.js';
import {childPaintOrderPlans} from './child-paint-order.js';
import {solidFillCompositionRules} from './css.js';
/**
 * Contract-level validation (beyond the Zod schema) — the deep referee every
 * emitter runs before it renders. Moved verbatim from the reference repo's
 * core/emit-react.ts. The signature is the one the CLI's promote step and
 * the web-components emitter depend on: it APPENDS to `errors` (never
 * throws) and takes the icon-asset map so icon refs are checked by name.
 * Pure; imports @ds-contracts/schema only.
 */
import {
  ContractSchema,
  PropSchema,
  TextArgumentTableSchema,
  absentVariantAxes,
  textByCombinationIssues,
  textBaselineIssues,
  lineBoxIssues,
  textWrapIssues,
  outsideStrokeIssues,
  callerContentGroups,
  defaultSlotFamilyIssue,
  slotPlacementsAt,
  filledPathIssue,
  strokedPathGeometryIssue,
  strokedPathDimensionOk,
  DECLARED_CHANNELS,
  LITERAL_CHANNELS,
  LITERAL_COMBINATION_CHANNELS,
  literalValueOk,
  literalsByCombinationRecords,
  REF_OVERRIDE_CHANNELS,
  TOKEN_CHANNELS,
  STATE_PREVIEW_PROPERTY,
  CODE_STATE_PREVIEWS,
  STYLES_WHEN_ALLOWED,
  absentVariantIssues,
  drawnVariantIssues,
  reachablePresenceTupleKeys,
  reachableVariantTupleKeys,
  isNativeCheckablePart,
  hasComponentGrow,
  absoluteGeometryVisibleDomains,
  statePreviewSubstProps,
  tokensByPropEntries,
  VOID_ELEMENTS,
  walkAnatomy,
  type Contract,
  type Part,
} from '@ds-contracts/schema';
import {
  boolProps,
  drawsStrokeRing,
  enumProps,
  isArrayType,
  isEnum,
  isMultiRoot,
  isStructural,
  isVariantBool,
  NATIVE_ROLE_HOSTS,
  PART_STATE_CHANNELS,
  partCarriesStroke,
  placeholdersIn,
  rootElementsOf,
  STATE_SELECTORS,
  stripBraces,
  textBoxStaticRefusals,
  textProps,
  topRootNames,
  topRoots,
} from './anatomy.js';
import { contractApiNames } from './prop-collision.js';
import { ELEMENT_META } from './elements.js';
import {jointTokenTableErrors} from './joint-tokens.js';
import {componentPlacementTableErrors} from './component-placement.js';
import {selectionErrors} from './selection.js';

// ---------------------------------------------------------------------------
// Contract-level validation (beyond the Zod schema)
// ---------------------------------------------------------------------------

/** Component refs must form a DAG — the emitters render composition by
 *  recursion, so a contract that composes itself (directly or through a
 *  chain of dependencies) is infinite anatomy. The field failure mode is a
 *  'Maximum call stack size exceeded' crash instead of a named refusal
 *  (live repro: a hand-edited ds.button whose anatomy kept a ds.button
 *  instance). Walks the ref graph (component refs + slot defaultContent)
 *  from `startId`, treating `fromId` as already on the path; returns the
 *  cycle spelled out (e.g. [ds.button, ds.button]) or null. Contracts
 *  missing from `byId` end the walk — their absence is its own refusal. */
function findComponentCycle(
  fromId: string,
  startId: string,
  byId: Map<string, Contract>,
): string[] | null {
  const acyclic = new Set<string>(); // fully explored, no cycle reachable
  const visit = (id: string, path: string[]): string[] | null => {
    const at = path.indexOf(id);
    if (at >= 0) return [...path.slice(at), id];
    if (acyclic.has(id)) return null;
    const dep = byId.get(id);
    if (!dep) return null;
    const next = [...path, id];
    for (const w of walkAnatomy(dep)) {
      const targets = [
        ...(w.part.component ? [w.part.component.id] : []),
        ...(w.part.slot?.defaultContent ?? []).map((item) => item.id),
      ];
      for (const t of targets) {
        const cycle = visit(t, next);
        if (cycle) return cycle;
      }
    }
    acyclic.add(id);
    return null;
  };
  return visit(startId, [fromId]);
}

/** The child only needs a definite containing size on tuples where it can
 * render. An absent/missing row never supplies a size for a visible tuple. */
function visibleTableRootFill(contract: Contract, parent: Part, part: Part, dimension: 'width'|'height'): boolean {
  const tables=(parent.literalsByCombination??[]).filter(table=>table.rows.some(row=>row.literals[dimension]!==undefined));
  if(tables.length!==1)return false;
  const competing=[parent.tokens,parent.declared,...Object.values(parent.states??{}),...Object.values(parent.declaredStates??{}),
    ...(parent.statesByProp??[]).flatMap(e=>Object.values(e.map)),...tokensByPropEntries(parent).flatMap(e=>Object.values(e.map)),
    ...(parent.tokensByCombination??[]).flatMap(e=>e.rows.map(r=>r.tokens)),
    ...(parent.literalsByProp??[]).flatMap(e=>Object.values(e.map)),...(parent.stylesWhen??[]).map(e=>e.styles)];
  if(competing.some(map=>map?.[dimension]!==undefined))return false;
  const table=tables[0],visible=reachablePresenceTupleKeys(contract,table.props,part);
  if(!visible?.size||visible.size>4096)return false;
  const rows=new Map(table.rows.map(row=>[JSON.stringify(row.values),row.literals[dimension]]));
  if(rows.size!==table.rows.length)return false;
  return [...visible].every(key=>{
    const value=rows.get(key);
    return typeof value==='string'&&/^\d+(?:\.\d+)?px$/.test(value)&&Number.parseFloat(value)>0;
  });
}

/** A directly positioned containing block can allocate an absolute flex
 * wrapper's cross axis through opposing insets. Conditional geometry needs
 * its own proof; it cannot borrow this invariant relationship. */
function insetAllocatedRootFill(contract: Contract, path: string[], dimension: 'width'|'height'): boolean {
  if(path.length<3)return false;
  const at=(end:number)=>path.slice(1,end).reduce<Part|undefined>((node,key)=>node?.parts?.[key],contract.anatomy[path[0]]);
  const parent=at(path.length-1),owner=at(path.length-2);
  if(!parent||!owner||parent.declared?.position!=='absolute'||owner.component||owner.repeat||
     !['relative','absolute'].includes(owner.declared?.position??'')||parent.absoluteGeometry||parent.absoluteGeometryByCombination)return false;
  const sides=dimension==='width'?['left','right']:['top','bottom'];
  const definite=!!owner.tokens?.[dimension]||(/^\d+(?:\.\d+)?px$/.test(owner.literals?.[dimension]??'')&&Number.parseFloat(owner.literals![dimension])>0);
  if(!definite||!sides.every(side=>!!parent.tokens?.[side]||/^-?\d+(?:\.\d+)?px$/.test(parent.literals?.[side]??'')))return false;
  const related=(key:string)=>key===dimension||sides.includes(key)||key==='position'||key==='inset'||key.startsWith('inset-')||
    ['transform','translate','rotate','scale'].includes(key)||key.startsWith('margin')||key===`min-${dimension}`||key===`max-${dimension}`;
  for(const node of [parent,owner]){
    const conditional=[...Object.values(node.states??{}),...Object.values(node.declaredStates??{}),
      ...(node.statesByProp??[]).flatMap(e=>Object.values(e.map)),...tokensByPropEntries(node).flatMap(e=>Object.values(e.map)),
      ...(node.tokensByCombination??[]).flatMap(e=>e.rows.map(r=>r.tokens)),
      ...(node.literalsByProp??[]).flatMap(e=>Object.values(e.map)),...literalsByCombinationRecords(node),
      ...(node.stylesWhen??[]).map(e=>e.styles)];
    if(conditional.some(map=>Object.keys(map).some(related)))return false;
  }
  return ![parent.tokens,parent.literals,parent.declared].some(map=>Object.keys(map??{}).some(key=>
    related(key)&&key!=='position'&&!sides.includes(key)));
}

/** An authored aspect lock is redundant only for the same fixed stroke
 * viewport. Admit one static declaration, never a token or state-dependent
 * sizing rule. Width, height and shared-basis validation still apply. */
function strokeParentRatioMatches(value:string,viewport:{width:number;height:number}|undefined):boolean {
  const match=value.match(/^(\d+(?:\.\d+)?)(?: \/ (\d+(?:\.\d+)?))?$/);
  if(!match||!viewport)return false;
  const numerator=Number(match[1]),denominator=match[2]===undefined?1:Number(match[2]);
  const ratio=numerator/denominator,expected=viewport.width/viewport.height;
  return [numerator,denominator,viewport.width,viewport.height,ratio,expected].every(n=>Number.isFinite(n)&&n>0)&&ratio===expected;
}

export function validateContract(
  contract: Contract,
  byId: Map<string, Contract>,
  errors: string[],
  iconAssets: Map<string, string>,
  surface?: { drawnVariants: 'react-runtime' | 'figma-domain' },
  tokenValues?: unknown,
) {
  if(walkAnatomy(contract).some(({part})=>part.fillStack||part.fillStackByCombination)){const parsed=ContractSchema.safeParse(contract);if(!parsed.success)errors.push(contract.id+': fill-stack-schema:'+parsed.error.message);}
  if (contract.semantics.button !== undefined) {
    const parsed = ContractSchema.safeParse(contract);
    if (!parsed.success) errors.push(contract.id + ': button-behavior-invalid:' + parsed.error.message);
  }
  for(const {part} of walkAnatomy(contract))if(part.fillStack||part.fillStackByCombination){
   for(const stack of part.fillStack?[part.fillStack]:(part.fillStackByCombination?.rows.map(r=>r.stack)??[]))for(const paint of stack.paints)if(paint.type==='SOLID'&&paint.token&&paint.sourceBinding){
    const error=solidFillPartTokenError({solidFillComposition:{color:{r:paint.color.r,g:paint.color.g,b:paint.color.b},opacity:paint.opacity,blendMode:paint.blendMode},solidFillCompositionToken:paint.token,solidFillCompositionSourceBinding:[paint.sourceBinding]},tokenValues);if(error)errors.push(contract.id+': '+error);
   }
   if(part.component){const child=byId.get(part.component.id),proof=part.fillStackSource;
    if(!child?.anatomy.root||!proof||proof.fileKey!==contract.bindings.figma.anchors.fileKey||proof.fileKey!==child.bindings.figma.anchors.fileKey||proof.setKey!==child.bindings.figma.anchors.componentSetKey||proof.contractRevision!==revisionOf(child))errors.push(contract.id+': fill-stack-reference-owner-unqualified');
   }
  }
  try { solidFillCompositionRules(contract,undefined,undefined,byId,false,tokenValues); } catch (error) { errors.push(`${contract.id}: ${error instanceof Error ? error.message : String(error)}`); }
  try { childPaintOrderPlans(contract,byId); } catch(error) { errors.push(`${contract.id}: ${error instanceof Error?error.message:String(error)}`); }
  errors.push(...jointTokenTableErrors(contract));
  errors.push(...componentPlacementTableErrors(contract));
  errors.push(...selectionErrors(contract, byId));
  for (const prop of contract.props) if (prop.bindings.code.values) {
    const parsed = PropSchema.safeParse(prop);
    if (!parsed.success) errors.push(`${contract.id}: CODE_VALUES_INVALID:${prop.name}: ${parsed.error.message}`);
    if (contract.bindings.code.runtime) errors.push(`${contract.id}: CODE_VALUES_RUNTIME_UNSUPPORTED: retained-runtime typed API mappings require a verified adapter`);
  }
  const enumNames = new Set(enumProps(contract).map((p) => p.name));
  const hasChildrenText = (dep: Contract) =>
    dep.props.some((p) => p.type === 'text' && p.bindings.code.prop === 'children');
  const seen = new Set<string>();
  for (const { name, path: p, part } of walkAnatomy(contract)) {
    if(part.shape?.kind==='line'&&(part.shape.line.fillWidth||part.shape.line.fillHeight)){
      const parent=p.slice(1,-1).reduce<Part|undefined>((node,key)=>node?.parts?.[key],contract.anatomy[p[0]]);
      if(!parent?.layout||parent.layout.direction!==(part.shape.line.fillWidth?'column':'row')||!['flex','inline-flex'].includes(parent.layout.display??'flex')||parent.layoutByProp||parent.layoutByCombination||parent.component||part.layout||part.layoutByProp||part.layoutByCombination||part.absoluteGeometry||part.absoluteGeometryByCombination||part.absolutePlacement||part.placement||part.overlay||part.component||part.slot)
        errors.push(`${contract.id}: part "${name}" ${part.shape.line.fillWidth?'horizontal':'vertical'}-fill-line-parent-unqualified`);
    }

    errors.push(...textByCombinationIssues(contract,part,p.length>1).map(issue=>`${contract.id}: part "${name}" ${issue}`));
    errors.push(...textBaselineIssues(contract,part).map(issue=>`${contract.id}: part "${name}" ${issue}`));
    errors.push(...lineBoxIssues(contract,part,p.length>1).map(issue=>`${contract.id}: part "${name}" ${issue}`));
    errors.push(...textWrapIssues(contract,part).map(issue=>`${contract.id}: part "${name}" ${issue}`));
    errors.push(...outsideStrokeIssues(part).map(issue => `${contract.id}: part "${name}" ${issue}`));
    if (part.strokeAlign === 'OUTSIDE' && (p.length === 1 ? rootElementsOf(contract) : [part.element ?? 'div']).some(element => VOID_ELEMENTS.has(element)))
      errors.push(`${contract.id}: part "${name}" outside-stroke-void-element`);
    try {solidFillPartBindingPlan(part);} catch(error) {errors.push(`${contract.id}: part "${name}" ${String(error)}`);}
    if (seen.has(name)) errors.push(`${contract.id}: duplicate anatomy part name "${name}"`);
    seen.add(name);
    if (part.component) {
      const dep = byId.get(part.component.id);
      if (!dep) {
        errors.push(`${contract.id}: part "${name}" references component "${part.component.id}" which has no contract in scope`);
      }
      const cycle = findComponentCycle(contract.id, part.component.id, byId);
      if (cycle) {
        errors.push(
          `${contract.id}: part "${name}" component ref creates a cycle (${cycle.join(' → ')}) — a contract cannot compose itself`,
        );
      }
      for (const [propName, value] of Object.entries(part.component.props ?? {})) {
        if (dep && !dep.props.some((dp) => dp.name === propName)) {
          errors.push(`${contract.id}: part "${name}" sets unknown ${dep.id} prop "${propName}"`);
        }
        const depProp = dep?.props.find((dp) => dp.name === propName);
        if (depProp && isArrayType(depProp)) {
          errors.push(`${contract.id}: part "${name}" sets ${dep!.id} arrayOf prop "${propName}" — structured values cannot be fixed in anatomy`);
        }
        const parentRef = typeof value === 'string' ? value.match(/^\{([a-z][\w-]*)\}$/) : null;
        if (parentRef) {
          const parentProp = contract.props.find((p) => p.name === parentRef[1]);
          if (!parentProp || (!isEnum(parentProp) && parentProp.type !== 'text' && parentProp.type !== 'boolean')) {
            errors.push(`${contract.id}: part "${name}" maps "{${parentRef[1]}}" but no enum, text or boolean prop "${parentRef[1]}" exists on this contract`);
          } else if (!isEnum(parentProp) && depProp && depProp.type !== parentProp.type) {
            errors.push(`${contract.id}: part "${name}" maps ${parentProp.type} prop "${parentProp.name}" into incompatible ${dep!.id} prop "${propName}" (${JSON.stringify(depProp.type)})`);
          }
        }
      }
      for(const [propName,table] of Object.entries(part.component.textPropsByCombination??{})){
        if(!TextArgumentTableSchema.safeParse(table).success){errors.push(`${contract.id}: part "${name}" component-text-argument-invalid:${propName}`);continue;}
        const axes=absentVariantAxes(contract),domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
        const drawn=reachableVariantTupleKeys(contract,table.props);
        if(p.length===1||part.repeat||domains.some(domain=>!domain)||table.rows.some(row=>row.values.some((value,i)=>!domains[i]?.includes(value)))||
            (drawn!==null?table.rows.length!==drawn.size||table.rows.some(row=>!drawn.has(JSON.stringify(row.values))):table.rows.length!==domains.reduce((n,domain)=>n*(domain?.length??0),1)))errors.push(`${contract.id}: part "${name}" component-text-argument-domain-incomplete:${propName}`);
        const prop=dep?.props.find(p=>p.name===propName);
        if(dep&&prop?.type!=='text')errors.push(`${contract.id}: part "${name}" component-text-argument-child-unqualified:${propName}`);
        if(prop?.required&&table.rows.some(row=>row.value===null))errors.push(`${contract.id}: part "${name}" component-argument-required-child-cannot-be-omitted:${propName}`);
        if([part.component.props,part.component.booleanPropsByCombination,part.component.paintPropsByCombination,part.component.enumPropsByCombination].some(values=>Object.hasOwn(values??{},propName)))errors.push(`${contract.id}: part "${name}" component-argument-conflicting-fixed-value:${propName}`);
        if(prop?.bindings.code.prop==='children'&&part.component.text!==undefined)errors.push(`${contract.id}: part "${name}" component-text-argument-conflicting-content:${propName}`);
      }
      if (part.component.text !== undefined && dep && !hasChildrenText(dep)) {
        errors.push(`${contract.id}: part "${name}" sets text but ${dep.id} has no children text prop`);
      }
      if (part.component.initialProps) {
        if (p.length === 1 || part.repeat)
          errors.push(`${contract.id}: part "${name}" initialProps require a non-repeated nested component`);
        for (const [key, value] of Object.entries(part.component.initialProps)) {
          const child = dep?.props.find(prop => prop.name === key);
          if (!child || !isEnum(child) || !child.bindings.code.initial) {
            errors.push(`${contract.id}: part "${name}" initialProps has no declared child initializer for "${key}"`);
            continue;
          }
          const ref = value.match(/^\{([a-z][\w-]*)\}$/);
          const parent = ref && contract.props.find(prop => prop.name === ref[1]);
          if (ref ? !parent || !isEnum(parent) || parent.type.enum.some(v => !child.type.enum.includes(v)) : !child.type.enum.includes(value))
            errors.push(`${contract.id}: part "${name}" initialProps value for "${key}" is outside the child canonical domain`);
        }
      }
      // docs/23 §D.164 — a forced child state needs the child's opt-in
      // preview input, a state the child declares, and (map form) one parent
      // enum prop whose values key the lookup.
      const preview = part.component.statePreview;
      if (preview !== undefined) {
        if (p.length === 1 || part.repeat)
          errors.push(`${contract.id}: part "${name}" statePreview requires a non-repeated nested component`);
        if (dep && dep.bindings?.code?.statePreviews !== true)
          errors.push(`${contract.id}: part "${name}" statePreview needs ${dep.id} to declare bindings.code.statePreviews — without the input the forced state would be a silent no-op`);
        const states = typeof preview === 'string' ? [preview] : Object.values(preview.map);
        for (const state of new Set(states))
          if (dep && !dep.states.includes(state))
            errors.push(`${contract.id}: part "${name}" statePreview "${state}" is not a state ${dep.id} declares`);
        if (typeof preview !== 'string') {
          const parent = contract.props.find((prop) => prop.name === preview.prop);
          if (!parent || !isEnum(parent))
            errors.push(`${contract.id}: part "${name}" statePreview maps "${preview.prop}" but no enum prop "${preview.prop}" exists on this contract`);
          else for (const value of Object.keys(preview.map))
            if (!parent.type.enum.includes(value))
              errors.push(`${contract.id}: part "${name}" statePreview maps "${preview.prop}" value "${value}", which is not one of its values`);
        }
      }
      if ((part.component.contentSlot !== undefined || part.component.contentSlots !== undefined) && part.parts === undefined)
        errors.push(`${contract.id}: part "${name}" targets a contentSlot without caller parts`);
      for (const slot of part.component.clearedSlots ?? []) if (dep && (!walkAnatomy(dep).some(w => w.part.slot?.name === slot && w.part.slot.renderDefaultAnatomy === true) || part.component.contentSlot === slot || Object.hasOwn(part.component.contentSlots ?? {}, slot)))
        errors.push(`${contract.id}: part "${name}" clears ${slot}, which is not an omitted-caller fallback slot of ${dep.id} or is also given caller content`);
      if (part.parts !== undefined) {
        let groups:ReturnType<typeof callerContentGroups>=[];
        try{groups=callerContentGroups(part);}catch(error){errors.push(`${contract.id}: ${String(error)}`);}
        for(const {slot:contentSlot} of groups){
          // These parts belong to the caller. They enter the declared child
          // ReactNode slot; they are not an override of its private anatomy.
          const slots = dep ? walkAnatomy(dep).filter(w => w.part.slot?.name === contentSlot).map(w => w.part.slot!) : [];
          const perUse = part.component.callerSlotSelections;
          if (dep && defaultSlotFamilyIssue(dep, contentSlot) && !(perUse?.slot === contentSlot && perUse.rows.every(row => slotPlacementsAt(dep, contentSlot, row) === 1)))
            errors.push(`${contract.id}: part "${name}" supplies caller parts but ${dep.id} has no unique ${contentSlot} slot`);
          if (slots.some(slot => slot.acceptsMode === 'restrict' || slot.required || slot.min !== undefined || slot.max !== undefined))
            errors.push(`${contract.id}: part "${name}" supplies caller parts to a constrained ${contentSlot} slot; constraint projection is unsupported`);
          const childrenProp = dep?.props.find(p => p.bindings.code.prop === contentSlot);
          if (part.component.text !== undefined || (childrenProp && (Object.hasOwn(part.component.props ?? {}, childrenProp.name)||Object.hasOwn(part.component.textPropsByCombination??{},childrenProp.name))) ||
              part.repeat || part.slot || part.content || part.text !== undefined || part.icon || part.meter)
            errors.push(`${contract.id}: part "${name}" has conflicting component caller content`);
          if (p.length === 1)
            errors.push(`${contract.id}: part "${name}" is a root component reference; caller parts require a nested instance`);
        }
      }
      // Round 2 iteration 9 — per-instance overrides: registry channels
      // only, and the CHILD must declare each channel overridable on its
      // root (the child's CSS is what consumes the custom property; a host
      // setting a var nobody reads is a silent no-op, refused by name).
      const insideStrokeIssue=instanceInsideStrokeChildIssue(part.component,dep);if(insideStrokeIssue)errors.push(`${contract.id}:${name}:${insideStrokeIssue}`);
      for (const channel of Object.keys(part.component.overrides ?? {})) {
        if (!REF_OVERRIDE_CHANNELS[channel]) {
          errors.push(
            `${contract.id}: part "${name}" component override channel "${channel}" is not registered (REF_OVERRIDE_CHANNELS: ${Object.keys(REF_OVERRIDE_CHANNELS).join(', ')})`,
          );
          continue;
        }
        if (dep && !(dep.anatomy.root?.overridable ?? []).includes(channel)) {
          errors.push(
            `${contract.id}: part "${name}" overrides "${channel}" but ${dep.id} does not declare it overridable — the child's CSS would never consume the custom property (silent no-op refused)`,
          );
        }
      }
      if(part.component.rootFill?.length){
        const dim=part.component.rootFill[0],parent=p.slice(1,-1).reduce<Part|undefined>((node,key)=>node?.parts?.[key],contract.anatomy[p[0]]);
        const direction=dim==='width'?'column':'row';
        if(p.length===1 || !dep || isMultiRoot(dep) || dep.bindings.code.runtime || dep.anatomy.root.component ||
           contractApiNames(dep).some(n=>['style','className'].includes(n)) || !dep.anatomy.root.instanceRootInputs?.includes(dim) ||
           !parent || parent.component || !parent.layout || !['flex','inline-flex'].includes(parent.layout.display??'flex') ||
           (parent.layout.direction??'row')!==direction || parent.layout.wrap || [...Object.values(parent.layoutByProp?.map??{}),...(parent.layoutByCombination?.rows??[]).map(r=>r.layout)].some(l=>(l.direction??parent.layout!.direction??'row')!==direction) ||
           (!parent.tokens?.[dim] && (!/^\d+(?:\.\d+)?px$/.test(parent.literals?.[dim]??'') || Number.parseFloat(parent.literals?.[dim]??'')<=0) && !insetAllocatedRootFill(contract,p,dim) && !visibleTableRootFill(contract,parent,part,dim)) ||
           part.component.rootOverrides?.[dim] || part.component.overrides?.size || part.instanceAffine || part.instanceAffineByProp || part.instanceAffineLayout ||
           part.absolutePlacement || part.absolutePlacementByCombination || part.absoluteGeometry || part.absoluteGeometryByCombination || part.repeat)
          errors.push(`${contract.id}: part "${name}" instance-root-fill-host-unproven`);
        // Cross-axis fill and primary-axis growth affect different dimensions.
        // The component-grow check below independently qualifies that same root.
      }
      const stroke = part.component.rootOverrides;
      if (!!stroke?.['outline-color'] !== !!stroke?.['outline-width'] || !!stroke?.['border-color'] !== !!stroke?.['border-width'] || stroke?.['outline-color'] && stroke?.['border-color'])
        errors.push(`${contract.id}: instance-root-stroke requires both color and width`);
      for (const channel of Object.keys(part.component.rootOverrides ?? {})) {
        if (dep && !dep.anatomy.root?.instanceRootInputs?.includes(channel as never))
          errors.push(`${contract.id}: part "${name}" root override "${channel}" is not declared by ${dep.id}`);
      }
      if (part.component.rootAlignment && (!dep || !dep.anatomy.root?.instanceRootInputs?.length || !['flex','inline-flex'].includes(dep.anatomy.root.layout?.display ?? (dep.anatomy.root.layout ? 'flex' : ''))))
        errors.push(`${contract.id}: part "${name}" rootAlignment needs a child whose single flex root forwards root style (instanceRootInputs)`);
      if (part.component.overrides?.size && ['width','height'].some(channel=>Object.hasOwn(part.component!.rootOverrides??{},channel)))
        errors.push(`${contract.id}: part "${name}" mixes subtree size and root dimension overrides`);
    }
    // Round 2 iteration 9 — `overridable` is root-only consumption
    // vocabulary: registry channels, each backed by the root's own bindings.
    if (part.overridable) {
      if (!(p.length === 1 && p[0] === 'root')) {
        errors.push(`${contract.id}: part "${name}" declares overridable — only the root part consumes per-instance overrides`);
      }
      for (const channel of part.overridable) {
        const spec = REF_OVERRIDE_CHANNELS[channel];
        if (!spec) {
          errors.push(
            `${contract.id}: part "${name}" overridable channel "${channel}" is not registered (REF_OVERRIDE_CHANNELS: ${Object.keys(REF_OVERRIDE_CHANNELS).join(', ')})`,
          );
          continue;
        }
        for (const cssProp of spec.css) {
          if (!part.tokens?.[cssProp]) {
            errors.push(
              `${contract.id}: part "${name}" declares "${channel}" overridable but binds no "${cssProp}" token — nothing to consume the override through`,
            );
          }
        }
      }
    }
    if (part.instanceRootInputs) {
      if(part.instanceRootInputs.some(channel=>channel.startsWith('outline-')||channel==='border-color'||channel==='border-width')) {
        const maps=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...Object.values(part.declaredStates??{}),
          ...(part.statesByProp??[]).flatMap(e=>Object.values(e.map)),...tokensByPropEntries(part).flatMap(e=>Object.values(e.map)),
          ...(part.tokensByCombination??[]).flatMap(e=>e.rows.map(r=>r.tokens)),...(part.literalsByProp??[]).flatMap(e=>Object.values(e.map)),
          ...literalsByCombinationRecords(part),...(part.stylesWhen??[]).map(e=>e.styles)];
        const inside=part.instanceRootInputs.includes('border-color')||part.instanceRootInputs.includes('border-width');
        if(!(inside ? part.instanceRootInputs.includes('border-color')&&part.instanceRootInputs.includes('border-width')&&!part.instanceRootInputs.some(c=>c.startsWith('outline-')) : part.instanceRootInputs.includes('outline-color')&&part.instanceRootInputs.includes('outline-width'))||
           part.shape||part.icon||part.text!==undefined||part.content||part.slot||part.repeat||part.meter||
           maps.some(map=>map&&Object.keys(map).some(k=>k.startsWith('outline')||k.startsWith('border')&&!k.includes('radius'))))
          errors.push(`${contract.id}: instance-root-stroke requires an unstroked container root and paired inputs`);
      }

      if(part.instanceRootInputs.includes('background-color')) {
        const holders=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),
          ...(part.statesByProp??[]).flatMap(e=>Object.values(e.map)),
          ...tokensByPropEntries(part).flatMap(e=>Object.values(e.map)),
          ...(part.tokensByCombination??[]).flatMap(e=>e.rows.map(r=>r.tokens)),
          ...(part.literalsByProp??[]).flatMap(e=>Object.values(e.map)),
          ...literalsByCombinationRecords(part),...(part.stylesWhen??[]).map(e=>e.styles)];
        if(part.shape||part.icon||part.text!==undefined||part.content||part.slot||part.repeat||part.meter||
           part.solidFillComposition||part.solidFillCompositionByCombination||
           holders.some(h=>h&&Object.keys(h).some(k=>k==='background'||k==='background-image'||k==='mix-blend-mode')))
          errors.push(`${contract.id}: instanceRootInputs background-color requires a single solid container paint`);
      }
      if (p.length !== 1 || p[0] !== 'root' || Object.keys(contract.anatomy).length !== 1 || part.component)
        errors.push(`${contract.id}: instanceRootInputs require one native root`);
      if (new Set(part.instanceRootInputs).size !== part.instanceRootInputs.length)
        errors.push(`${contract.id}: duplicate instanceRootInputs`);
      if (contract.props.some(prop => prop.bindings.code.prop === 'style'))
        errors.push(`${contract.id}: instanceRootInputs conflict with the code style prop`);
      if (contract.bindings.code.runtime)
        errors.push(`${contract.id}: instanceRootInputs require generated root style forwarding`);
      if (part.instanceRootInputs.some(channel => channel.startsWith('padding-')) && !['flex','inline-flex'].includes(part.layout?.display ?? ''))
        errors.push(`${contract.id}: instanceRootInputs padding requires an auto-layout root`);
    }
    if (part.slot?.renderDefaultAnatomy) {
      if (part.slot.renderDefault || part.slot.defaultContent !== undefined)
        errors.push(`${contract.id}: SLOT_DIRECT_DEFAULT_MODE_CONFLICT:${part.slot.name}`);
      if (!part.parts || !Object.keys(part.parts).length)
        errors.push(`${contract.id}: SLOT_DIRECT_DEFAULT_ANATOMY_EMPTY:${part.slot.name}`);
    }
    if (part.slot?.renderDefault && !part.slot.defaultContent?.length)
      errors.push(`${contract.id}: SLOT_RUNTIME_DEFAULT_EMPTY:${part.slot.name}: an explicit runtime default needs declared content`);
    if (part.slot?.renderDefault && part.parts) {
      const parts=Object.values(part.parts), items=part.slot.defaultContent ?? [];
      if (parts.length !== items.length || parts.some((p,i)=>!p.component || p.component.id !== items[i]?.id ||
          JSON.stringify(p.component.props ?? {}) !== JSON.stringify(items[i]?.props ?? {}) || p.component.text !== items[i]?.text))
        errors.push(`${contract.id}: SLOT_RUNTIME_DEFAULT_ANATOMY_MISMATCH:${part.slot.name}: fallback anatomy must match the declared content identity, props and text`);
    }
    for (const item of part.slot?.defaultContent ?? []) {
      const dep = byId.get(item.id);
      if (!dep) {
        errors.push(`${contract.id}: slot "${part.slot!.name}" defaultContent references "${item.id}" which has no contract in scope`);
      }
      const cycle = findComponentCycle(contract.id, item.id, byId);
      if (cycle) {
        errors.push(
          `${contract.id}: slot "${part.slot!.name}" defaultContent "${item.id}" creates a cycle (${cycle.join(' → ')}) — a contract cannot compose itself`,
        );
      }
      if (item.text !== undefined && dep && !hasChildrenText(dep)) {
        errors.push(
          `${contract.id}: slot "${part.slot!.name}" defaultContent sets text but ${dep.id} has no children text prop`,
        );
      }
    }
    // SLOT CARDINALITY AND THE RESTRICT TIER — declared by the schema since v?,
    // refereed by nothing until now.
    //
    // MEASURED over every committed contract (48 slots): `acceptsMode` is
    // declared 38 times, `accepts` 19, `defaultContent` 12, `required` 3 — and
    // `min`, `max` and `acceptsMode: 'restrict'` are declared ZERO times. So
    // this closes a promise, not a live bug: contracts/contract.schema.json
    // accepts `min`, `max` and `restrict`, and an author who wrote one got
    // SILENCE — no carry, no refusal. That is the failure this repo is built
    // to refuse, sitting in the schema itself.
    //
    // The fixtures are therefore synthetic (core/slot-constraints-check.ts);
    // there is nothing in the corpus to point at, and saying so is part of the
    // measurement.
    if (part.slot) {
      const s = part.slot;
      const n = (s.defaultContent ?? []).length;
      if (s.bindings?.figma?.textTemplate && (part !== contract.anatomy.root || s.name !== 'children' ||
          !part.layout || !['flex', 'inline-flex'].includes(part.layout.display ?? '') || n ||
          s.accepts?.length || s.acceptsMode === 'restrict' || s.min !== undefined || s.max !== undefined || s.required)) {
        errors.push('FIGMA_SLOT_TEXT_TEMPLATE_SHAPE_UNSUPPORTED: requires an unconstrained empty flex root children slot');
      }
      if (s.min !== undefined && s.max !== undefined && s.min > s.max) {
        errors.push(`${contract.id}: slot "${s.name}" declares min ${s.min} > max ${s.max} — no content can satisfy it`);
      }
      if (s.required === true && s.min !== undefined && s.min < 1) {
        errors.push(`${contract.id}: slot "${s.name}" is required but declares min ${s.min} — a required slot cannot accept emptiness`);
      }
      // defaultContent is what the contract SHIPS in the slot, so it is the one
      // occupancy this file can check statically. A consumer may pass more at
      // runtime; that is the consumer's contract to keep, and no emitter sees it.
      if (s.max !== undefined && n > s.max) {
        errors.push(`${contract.id}: slot "${s.name}" declares max ${s.max} but its defaultContent ships ${n} item(s)`);
      }
      if (s.min !== undefined && n > 0 && n < s.min) {
        errors.push(`${contract.id}: slot "${s.name}" declares min ${s.min} but its defaultContent ships only ${n} item(s)`);
      }
      if (s.acceptsMode === 'restrict') {
        if (!s.accepts || s.accepts.length === 0) {
          errors.push(`${contract.id}: slot "${s.name}" is acceptsMode "restrict" but lists no accepts — restricting to nothing admits nothing`);
        }
        for (const item of s.defaultContent ?? []) {
          if (s.accepts && !s.accepts.includes(item.id)) {
            errors.push(
              `${contract.id}: slot "${s.name}" is acceptsMode "restrict" but its defaultContent ships "${item.id}", which is not in accepts [${(s.accepts ?? []).join(', ')}] — the contract violates its own restriction`,
            );
          }
        }
      }
    }
    const substitutableProps = new Set([...enumProps(contract), ...boolProps(contract)].map((pr) => pr.name));
    if (p.length > 1) {
      // Nested parts (path.length > 1 — NOT a top-level root, single- or
      // multi-root) carry substituted tokens as descendant rules under the
      // root's enum classes.
      //
      // GAP-CLOSING ROUND 10 — THE ARITY WAS THE EMITTER'S, NOT THE MODEL'S.
      // This used to refuse two placeholders on a nested token, and the
      // refusal propagated all the way back into the mint classifier, which
      // declines to even OFFER a nested pair to a caller whose binding placer
      // cannot spell one. The consequence was not a named approximation: the
      // channel vanished. Untitled UI's Social button draws its label WHITE
      // on the brand themes and #404040 on the two light ones — ink =
      // f(social × theme) — so `color` never reached the contract at all and
      // every one of its 108 variants rendered the UA's black on a blue,
      // black or pink ground.
      //
      // Every enum class rides the ROOT element, so a pair is the compound
      // ancestor selector `.social-facebook.theme-color .Text` — the exact
      // shape the ROOT's own two- and three-placeholder tokens already emit
      // (`.type-brand.style-fill.state-hover`) and the shape the S2
      // `tokensByProp` map lift already emits one level down. No new
      // vocabulary; the same rule, one nesting level deeper.
      //
      // RESIDUAL (2026-08-22, the states round): a BOOLEAN placeholder on a
      // nested token used to be refused here as an "unknown enum prop" while
      // the root carried it (substValues/boolFrag) and the web-components
      // emitter carried it on parts too — three surfaces, two answers. The
      // part path now expands booleans exactly like the root (attribute
      // presence on the root element); only a placeholder naming NEITHER an
      // enum nor a boolean prop is refused, by name, for every surface.
      for (const ref of Object.values(part.tokens ?? {})) {
        for (const ph of placeholdersIn(stripBraces(ref))) {
          if (!substitutableProps.has(ph)) {
            errors.push(
              `${contract.id}: part "${name}" token "${ref}" substitutes "{${ph}}", which is not an enum or boolean prop of this contract — no surface has a class or attribute to select on`,
            );
          }
        }
      }
    }
    // STATES REFS (the residual the multi-axis fix left open): a root or part
    // `states` ref may substitute ANY number of enum/boolean props — every CSS
    // surface expands the cartesian exactly like a token ref (react comboCls,
    // html comboSel, web-components rootWithCombo). Before this every surface's
    // `phs.length === 1 && enums.get(…)` branch dropped a two-placeholder or
    // boolean-placeholder state ref WITHOUT A WORD — the hover fact vanished.
    // A placeholder naming no such prop has nothing to select on anywhere and
    // is refused here, once, by name, so html/react-inline (which gate on
    // validateContract alone) refuse exactly as react/web-components do.
    for (const [state, overrides] of Object.entries(part.states ?? {})) {
      for (const [cssProp, ref] of Object.entries(overrides)) {
        for (const ph of placeholdersIn(stripBraces(ref))) {
          if (!substitutableProps.has(ph)) {
            errors.push(
              `${contract.id}: part "${name}" states.${state}.${cssProp} ref "${ref}" substitutes "{${ph}}", which is not an enum or boolean prop of this contract — no surface has a class or attribute to select on`,
            );
          }
        }
      }
    }
    if (part.content) {
      const prop = contract.props.find(
        (pr) => pr.type === 'text' && pr.bindings.code.prop === part.content!.prop,
      );
      if (!prop) {
        errors.push(
          `${contract.id}: part "${name}" binds content to unknown text prop "${part.content.prop}"`,
        );
      }
    }
    if (part.layoutByCombination) {
      const table = part.layoutByCombination;
      const fail = (message: string) => errors.push(`${contract.id}: part "${name}" layoutByCombination ${message}`);
      const growth = table.rows.every(row => row.layout.grow !== undefined);
      const stretch=table.rows.every(row=>row.layout.alignSelf!==undefined);
      if(stretch&&table.rows.some(row=>Object.keys(row.layout).some(key=>key!=='alignSelf')))fail('parent-owned stretch cannot restyle a child');
      if (growth && isMultiRoot(contract)) fail('compound growth requires a single-root owner');
      if (growth && table.rows.some(row => Object.keys(row.layout).some(key => !['grow','growBasis'].includes(key)) || row.layout.growBasis !== undefined && row.layout.grow !== true)) fail('parent-owned growth cannot restyle a child or apply zero basis without growth');
      // Parent-owned growth and stretch are independent of internal flow.
      // Keep overlapping layout overrides forbidden; only this disjoint pair
      // has an unambiguous meaning across CSS, inline React, and native layout.
      const independentItemLayout = !growth && part.layoutByProp &&
        Object.values(part.layoutByProp.map).every(layout =>
          Object.keys(layout).every(key => key === 'grow' || key === 'growBasis' || key === 'alignSelf'));
      if ((!growth && !stretch && part.component) || part.shape || part.layout?.display === 'grid' || (part.layoutByProp && !independentItemLayout))
        fail('requires an owned flex container without shape, grid, instance, or layoutByProp');
      if (!growth && !stretch && (!part.layout || !['flex', 'inline-flex'].includes(part.layout.display ?? 'flex'))) fail('requires a flex base layout');
      if (new Set(table.props).size !== table.props.length) fail('contains duplicate props');
      const domains = table.props.map(key => {
        const prop = contract.props.find(p => p.name === key);
        if (!prop || (!isEnum(prop) && !isVariantBool(prop))) { fail(`unknown or non-finite prop "${key}"`); return []; }
        return isEnum(prop) ? prop.type.enum : ['true', 'false'];
      });
      const seen = new Set<string>();
      for (const row of table.rows) {
        if (row.values.length !== domains.length || row.values.some((v, i) => !domains[i]?.includes(v))) fail('invalid row values');
        const key = JSON.stringify(row.values);
        if (seen.has(key)) fail('duplicate tuple');
        seen.add(key);
      }
      const visibleDomains = growth || stretch ? absoluteGeometryVisibleDomains(table.props, domains, part.visibleWhen) : domains;
      if ((growth || stretch) && table.rows.some(row => row.values.some((value, i) => !visibleDomains[i]?.includes(value)))) fail('row outside visible domain');
      const count = visibleDomains.reduce((n, values) => n * values.length, 1);
      const sparseGrowth = (growth || stretch) && (contract.bindings.figma.drawnVariants !== undefined ||
        (contract.bindings.figma.absentVariants?.length ?? 0) > 0);
      const gatedLayout = !!(part.presenceByCombination || part.visibleWhen);
      const drawn = growth || stretch
        ? sparseGrowth ? reachablePresenceTupleKeys(contract,table.props,part) : null
        : gatedLayout ? reachablePresenceTupleKeys(contract,table.props,part)
          : reachableVariantTupleKeys(contract,table.props);
      if (drawn !== null) {
        if(drawn.size>4096 || seen.size!==drawn.size || [...seen].some(key=>!drawn.has(key)))
          fail(growth ? 'requires complete finite coverage of the reachable presence domain' : gatedLayout ? 'requires exact coverage of the drawn presence domain' : 'requires exact coverage of the reachable variant domain');
      } else if (count > 4096 || seen.size !== count) fail('requires complete finite coverage of at most 4096 tuples');
    }
    // v7 layoutByProp: the driving prop must be a declared enum and every
    // map key one of its values; component parts lay themselves out via
    // their own contract, so an override there would be silently dead.
    // An optional boolean with an omitted VARIANT plane drives it exactly as
    // it drives tokensByProp: the omitted plane is the base layout and the
    // false/true planes are the map (a checked state that re-aligns a part).
    if (part.layoutByProp) {
      const lbp = part.layoutByProp;
      const lbpProp = contract.props.find((pr) => pr.name === lbp.prop);
      if (!lbpProp) {
        errors.push(`${contract.id}: part "${name}" layoutByProp references unknown prop "${lbp.prop}"`);
      } else if (!isEnum(lbpProp) && !(isVariantBool(lbpProp) && lbpProp.bindings.figma.unsetValue !== undefined)) {
        errors.push(`${contract.id}: part "${name}" layoutByProp prop "${lbp.prop}" must be an enum or an optional boolean with an omitted VARIANT plane`);
      } else {
        for (const k of Object.keys(lbp.map)) {
          if (!(isEnum(lbpProp) ? lbpProp.type.enum : ['false', 'true']).includes(k)) {
            errors.push(`${contract.id}: part "${name}" layoutByProp map key "${k}" is not a value of prop "${lbp.prop}"`);
          }
        }
      }
      if (part.component && Object.values(lbp.map).some(value => Object.keys(value).some(key => !['grow', 'growBasis'].includes(key)))) {
        errors.push(`${contract.id}: part "${name}" is a component instance — layoutByProp cannot restyle it (the child contract owns its layout)`);
      }
    }
    if (part.layout?.growBasis !== undefined && part.layout.grow !== true)
      errors.push(`${contract.id}: part "${name}" layout.growBasis requires grow: true`);
    // Profile convention single-row-grid-as-row: a lowered grid rides only a row override of a part with no base layout.
    for (const [value, override] of Object.entries(part.layoutByProp?.map ?? {}))
      if (override.gridAsRow && (override.direction !== 'row' || !['flex', 'inline-flex'].includes(override.display ?? '') || part.layout))
        errors.push(`${contract.id}: part "${name}" layoutByProp.${value}.gridAsRow requires a row display override on a part with no base layout`);
    for (const [value, override] of Object.entries(part.layoutByProp?.map ?? {})) {
      if (override.growBasis !== undefined && (override.grow ?? part.layout?.grow) !== true)
        errors.push(`${contract.id}: part "${name}" layoutByProp.${value}.growBasis requires grow: true`);
    }
    const selfAligns = [part.layout?.alignSelf, ...Object.values(part.layoutByProp?.map ?? {}).map(value => value.alignSelf), ...(part.layoutByCombination?.rows ?? []).map(row => row.layout.alignSelf)];
    // align-self center (profile convention align-self-center-in-stretched-box) needs only an in-flow child of a flex parent.
    if (selfAligns.includes('center')) {
      const parent = p.length > 1 ? p.slice(1, -1).reduce<Part | undefined>((node, key) => node?.parts?.[key], contract.anatomy[p[0]]) : undefined;
      if (!parent || !['flex', 'inline-flex'].includes(parent.layout?.display ?? '') || part.component || part.slot || part.overlay ||
          part.absoluteGeometry || part.absoluteGeometryByCombination || part.absolutePlacement || part.absolutePlacementByCombination || part.placement)
        errors.push(`${contract.id}: part "${name}" align-self-center-unqualified — requires an in-flow child of a flex parent`);
    }
    if (selfAligns.some(value => value && value !== 'center')) {
      const parent = p.length > 1
        ? p.slice(1, -1).reduce<Part | undefined>((node, key) => node?.parts?.[key], contract.anatomy[p[0]])
        : undefined;
      const styles = [part.tokens, part.literals, part.declared,
        ...Object.values(part.states ?? {}), ...Object.values(part.declaredStates ?? {}),
        ...tokensByPropEntries(part).flatMap(entry => Object.values(entry.map)),
        ...(part.tokensByCombination ?? []).flatMap(table => table.rows.map(row => row.tokens)),
        ...(part.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...literalsByCombinationRecords(part), ...(part.stylesWhen ?? []).map(entry => entry.styles)];
      // A relative host without offsets remains an in-flow flex item and can
      // establish the containing block for its painted background.
      const hasOffset = styles.some(style => style && Object.keys(style).some(key =>
        ['top', 'right', 'bottom', 'left', 'inset'].includes(key) || key.startsWith('inset-')));
      const competingPosition = styles.some(style => style && ('align-self' in style ||
        ('position' in style && !(style === part.declared && style.position === 'relative' && !hasOffset))));
      if (!parent || parent.component || parent.slot || parent.layout?.wrap || (!parent.layout || !['flex', 'inline-flex'].includes(parent.layout.display ?? 'flex')) ||
          Object.values(parent.layoutByProp?.map ?? {}).some(value => value.display && !['flex', 'inline-flex'].includes(value.display)) ||
          part.component || (part.slot && part.element !== 'div') || part.shape || part.text !== undefined || part.content || part.icon || part.meter ||
          part.overlay || part.absoluteGeometry || part.absoluteGeometryByCombination || part.absolutePlacement ||
          part.absolutePlacementByCombination || part.placement || competingPosition)
        errors.push(`${contract.id}: part "${name}" cross-axis-stretch-owner-unqualified — requires an in-flow structural flex item`);
    }
    const zeroGrowth = part.layout?.growBasis === 'zero' || Object.values(part.layoutByProp?.map ?? {}).some(value => value.growBasis === 'zero') || part.layoutByCombination?.rows.some(row => row.layout.growBasis === 'zero');
    if (zeroGrowth || hasComponentGrow(part) || Object.values(part.layoutByProp?.map ?? {}).some(value => value.grow !== undefined) || part.layoutByCombination?.rows.some(row => row.layout.grow !== undefined)) {
      const receiver = part.component ? byId.get(part.component.id)?.anatomy.root : part;
      const holders = receiver ? [receiver.tokens, receiver.literals, receiver.declared,
        ...Object.values(receiver.states ?? {}), ...Object.values(receiver.declaredStates ?? {}),
        ...tokensByPropEntries(receiver).flatMap(entry => Object.values(entry.map)),
        ...(receiver.tokensByCombination ?? []).flatMap(table => table.rows.map(row => row.tokens)),
        ...(receiver.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...(receiver.literalsByCombination ?? []).flatMap(table => table.rows.filter(row => {
          // Exact literal tuples on nongrowing planes cannot constrain a
          // separate conditional FILL plane. A base grow or unknown tuple
          // still keeps the minimum-size conflict refusal.
          const conditional = receiver === part && !part.layout?.grow && !part.layout?.growBasis
            ? part.layoutByProp : undefined;
          const index = conditional ? table.props.indexOf(conditional.prop) : -1;
          if (index < 0) return true;
          const override = conditional!.map[row.values[index]];
          return override?.grow === true || override?.growBasis === 'zero';
        }).map(row => row.literals)),
        ...(receiver.statesByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...(receiver.stylesWhen ?? []).map(entry => entry.styles)] : [];
      if (p.length === 1 || holders.some(holder => Object.keys(holder ?? {}).some(key => {
        // Structural items retain explicit base physical floors in both emitters.
        // A caller cannot override a child's sizing authority, and conditional
        // floors still require the existing disjoint-plane proof.
        if (isStructural(part) && !part.slot && receiver === part && (holder === part.tokens || holder === part.literals) &&
            (key === 'min-width' || key === 'min-height')) return false;
        return /^(min-(width|height|inline-size|block-size)|flex(-grow|-shrink|-basis)?)$/.test(key);
      })))
        errors.push(`${contract.id}: part "${name}" growth-constraint-unproven — requires a nested item without competing minimum-size or flex declarations`);
    }
    if (part.absoluteGeometry || part.absoluteGeometryByCombination) {
      const parent = p.slice(1, -1).reduce<Part | undefined>((node, key) => node?.parts?.[key], contract.anatomy[p[0]]);
      const holders = [part.tokens, part.literals, part.declared,
        ...Object.values(part.states ?? {}), ...Object.values(part.declaredStates ?? {}),
        ...tokensByPropEntries(part).flatMap(entry => Object.values(entry.map)),
        ...(part.tokensByCombination ?? []).flatMap(table => table.rows.map(row => row.tokens)),
        ...(part.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...literalsByCombinationRecords(part),
        ...(part.statesByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...(part.stylesWhen ?? []).map(entry => entry.styles)];
      const owned = /^(position$|box-sizing$|inset($|-)|left$|right$|top$|bottom$|(min-|max-)?(width|height|inline-size|block-size)$|margin($|-)|translate($|-)|rotate$|scale$|transform($|-))/;
      if (holders.some(holder => Object.entries(holder ?? {}).some(([key,value]) => owned.test(key) &&
          !(key === 'transform' && part.shape?.kind === 'ellipse' &&
            part.stylesWhen?.some(entry => entry.styles === holder) && typeof value === 'string' &&
            /^rotate\(-?\d+(?:\.\d+)?deg\)$/.test(value)))))
        errors.push(`${contract.id}: part "${name}" absolute-geometry-competing-channel — captured placement owns its edges and dimensions`);
      const parentTransforms = [parent?.tokens, parent?.literals, parent?.declared,
        ...Object.values(parent?.states ?? {}), ...Object.values(parent?.declaredStates ?? {}),
        ...tokensByPropEntries(parent ?? {}).flatMap(entry => Object.values(entry.map)),
        ...(parent?.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...literalsByCombinationRecords(parent ?? {}),
        ...(parent?.stylesWhen ?? []).map(entry => entry.styles)]
        .some(holder => Object.keys(holder ?? {}).some(key => /^(transform($|-)|translate($|-)|rotate$|scale$|perspective($|-))/.test(key)));
      const geometryChild = part.component ? byId.get(part.component.id) : undefined;
      const componentGeometryQualified = !!geometryChild && !isMultiRoot(geometryChild) && !geometryChild.bindings.code.runtime &&
        !contractApiNames(geometryChild).some(name=>['style','className'].includes(name)) &&
        geometryChild.anatomy.root.instanceRootInputs?.includes('width') && geometryChild.anatomy.root.instanceRootInputs.includes('height') &&
        !part.component?.overrides?.size && !['width','height'].some(key=>Object.hasOwn(part.component?.rootOverrides??{},key));
      if (p.length === 1 || !parent || parent.component || parentTransforms || (part.component && !componentGeometryQualified) || part.repeat || part.placement || part.overlay ||
          part.absolutePlacement || part.absolutePlacementByCombination || part.layout?.grow || part.layoutByProp ||
          !(parent.absoluteGeometry || parent.absoluteGeometryByCombination || ['relative','absolute'].includes(parent.declared?.position ?? '')) ||
          (part.slot && !part.element))
        errors.push(`${contract.id}: part "${name}" absolute-geometry-host-unproven — requires an ordinary hosted child and a positioned direct parent`);
    }
    if(part.instanceAffineLayout){
      const dep=part.component&&byId.get(part.component.id),root=dep?.anatomy.root;
      const composition=dep&&affineInstanceComposition(dep,part);
      const parent=p.slice(1,-1).reduce<Part|undefined>((node,key)=>node?.parts?.[key],contract.anatomy[p[0]]);
      const layouts=[part.layout,...Object.values(part.layoutByProp?.map??{}),...(part.layoutByCombination?.rows??[]).map(r=>r.layout)];
      const flowOnly=layouts.every(l=>Object.keys(l??{}).every(k=>['grow','growBasis','alignSelf'].includes(k)));
      for(const row of part.instanceAffineLayout.rows){
        const subst=Object.fromEntries(part.instanceAffineLayout.props.map((prop,i)=>[prop,row.values[i]])),flow=resolveLayout(part,subst),parentFlow=parent&&resolveLayout(parent,subst);
        const horizontal=(parentFlow?.direction??'row').startsWith('row');
        if((row.fill.width||row.fill.height)&&(!flow?.grow||(horizontal?!row.fill.width||row.fill.height:!row.fill.height||row.fill.width)))errors.push(`${contract.id}: part "${name}" instance-affine-layout-fill-unproven`);
        if(!row.fill.width&&!row.fill.height&&flow?.grow)errors.push(`${contract.id}: part "${name}" instance-affine-layout-growth-conflict`);
      }
      if(p.length===1||!dep||!root||isMultiRoot(dep)||dep.bindings.code.runtime||contractApiNames(dep).some(n=>['style','className'].includes(n))||
        !root.instanceRootInputs?.includes('width')||!root.instanceRootInputs.includes('height')||!parent||parent.component||!parent.layout||!['flex','inline-flex'].includes(parent.layout.display??'flex')||
        part.tokensByProp||part.tokensByCombination||part.literalsByProp||part.literalsByCombination||!flowOnly||part.repeat||part.parts||part.placement||part.overlay||part.absolutePlacement||part.absolutePlacementByCombination||part.tokens||part.literals||part.declared||part.states||part.declaredStates||part.stylesWhen||part.shape||part.slot||part.icon||Object.keys(part.component?.overrides??{}).length&&!composition)
        errors.push(`${contract.id}: part "${name}" instance-affine-layout-host-unproven`);
    }
    if (part.instanceAffine && !part.component) {
      const size=part.instanceAffine.localSize;
      const parent=p.slice(1,-1).reduce<Part|undefined>((node,key)=>node?.parts?.[key],contract.anatomy[p[0]]);
      const dimensions=['width','height','inline-size','block-size','min-width','min-height','max-width','max-height','transform','rotate','scale','position','left','top','right','bottom','flex','flex-grow','flex-basis','align-self'];
      const competing=(h:Record<string,unknown>|undefined)=>Object.keys(h??{}).some(k=>dimensions.includes(k)||/^(min-|max-)?(inline-size|block-size)$|^margin|^padding|^border-(width|top-width|right-width|bottom-width|left-width)$/.test(k));
      const fixed=(['width','height'] as const).every(axis=>part.literals?.[axis]===`${size[axis]}px`);
      const restLiterals=Object.fromEntries(Object.entries(part.literals??{}).filter(([key])=>!['width','height'].includes(key)));
      const fill=part.instanceAffineFill;
      const horizontal=(parent?.layout?.direction??'row').startsWith('row');
      const mainFill=fill&&(horizontal?fill.width:fill.height),crossFill=fill&&(horizontal?fill.height:fill.width);
      if(fill&&((part.layout?.grow===true)!==!!mainFill||(part.layout?.alignSelf==='stretch')!==!!crossFill))
        errors.push(`${contract.id}: part "${name}" owned-affine-fill-flow-unproven`);
      // The shared FILL wrapper carries the flow class on both layers. Until
      // paint is separated from that class, only neutral owned roots qualify;
      // descendants keep their ordinary paint and opacity without duplication.
      const neutralFillKeys=new Set(['element','description','layout','parts','tokens','literals','declared','states','declaredStates','visibleWhen','presenceByCombination','instanceAffine','instanceAffineFill']);
      if(fill&&(Object.keys(part).some(key=>!neutralFillKeys.has(key))||
        [part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...Object.values(part.declaredStates??{})]
        .some(record=>Object.entries(record??{}).some(([key,value])=>!['width','height','flex-shrink'].includes(key)&&!(key==='position'&&value==='relative')))))
        errors.push(`${contract.id}: part "${name}" owned-affine-fill-paint-unqualified`);
      if(p.length===1 || !parent?.layout || !['flex','inline-flex'].includes(parent.layout.display??'flex') || parent.component ||
          !fixed || (part.element && !['div','span'].includes(part.element)) || (part.element==='span' && !part.layout) || competing(part.tokens) || competing(restLiterals) || competing(Object.fromEntries(Object.entries(part.declared??{}).filter(([k,v])=>k!=='position'||v!=='relative'))) ||
          part.tokensByProp || part.tokensByCombination || part.literalsByProp || part.literalsByCombination || part.stylesWhen ||
          Object.values(part.states??{}).some(competing) || Object.values(part.declaredStates??{}).some(competing) ||
          part.instanceAffineByProp || part.instanceAffineLayout || part.layoutByProp || part.layoutByCombination || (!fill&&(part.layout?.grow || part.layout?.alignSelf)) ||
          part.slot || part.icon || part.text!==undefined || part.content || part.shape || part.mask || part.repeat || part.meter ||
          part.absoluteGeometry || part.absolutePlacement || part.absolutePlacementByCombination || part.placement || part.overlay)
        errors.push(`${contract.id}: part "${name}" owned-affine-host-unproven — needs a fixed local frame in ordinary flow with no competing geometry`);
    }
    if ((part.instanceAffine || part.instanceAffineByProp) && part.component) {
      const dep = part.component && byId.get(part.component.id);
      const parent = p.slice(1,-1).reduce<Part|undefined>((node,key)=>node?.parts?.[key],contract.anatomy[p[0]]);
      const root = dep?.anatomy.root;
      const size = (part.instanceAffine ?? Object.values(part.instanceAffineByProp!.map)[0]).localSize;
      const intrinsic=dep && instanceIntrinsicSizePlan(dep,part),composition=dep&&affineInstanceComposition(dep,part);
      // Establish child dimensions without overriding its own geometry.
      const fixed = (['width','height'] as const).every(axis=>root?.tokens?.[axis]
        ? /^\{[^{}]+\}$/.test(root.tokens[axis]!) && root.literals?.[axis]===undefined
        : root?.literals?.[axis]===`${size[axis]}px`);
      const varying = root && (Object.keys(root.tokens??{}).some(key=>!['width','height','color','background-color','opacity'].includes(key)) || root.tokensByProp || root.tokensByCombination || root.literalsByProp || root.literalsByCombination || root.stylesWhen || root.states || root.declaredStates || Object.entries(root.declared??{}).some(([key,value])=>key!=='position'||value!=='relative') || root.component || root.layoutByProp || root.layoutByCombination ||
        Object.keys(root.literals ?? {}).some(key=>!['width','height','background-color','color','opacity'].includes(key)));
      if (p.length===1 || !dep || !root || isMultiRoot(dep) || dep.bindings.code.runtime || contractApiNames(dep).some(name=>['style','className'].includes(name)) || (!(fixed && !varying) && !intrinsic && !composition) ||
          !parent || parent.component || !parent.layout || !['flex','inline-flex'].includes(parent.layout.display ?? 'flex') ||
          part.repeat || part.parts || part.layout || part.layoutByProp || part.layoutByCombination || part.placement || part.overlay || part.absolutePlacement || part.absolutePlacementByCombination ||
          part.tokens || part.literals || part.declared || part.states || part.declaredStates || part.stylesWhen || part.shape || part.slot || part.icon ||
          Object.keys(part.component?.overrides ?? {}).length && !composition || Object.keys(part.component?.rootOverrides ?? {}).length && !intrinsic && !composition)
        errors.push(`${contract.id}: part "${name}" instance-affine-host-unproven — needs an in-flow ordinary generated child with proven invariant local dimensions and no competing placement`);
    }
    if (part.absolutePlacement || part.absolutePlacementByCombination) {
      const dep = part.component && byId.get(part.component.id);
      const parent = p.slice(1, -1).reduce<Part | undefined>((node, key) => node?.parts?.[key], contract.anatomy[p[0]]);
      const receiver = dep?.anatomy.root;
      const holders = receiver ? [receiver.tokens, receiver.literals, receiver.declared,
        ...Object.values(receiver.states ?? {}), ...Object.values(receiver.declaredStates ?? {}),
        ...tokensByPropEntries(receiver).flatMap(entry => Object.values(entry.map)),
        ...(receiver.tokensByCombination ?? []).flatMap(table => table.rows.map(row => row.tokens)),
        ...(receiver.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...literalsByCombinationRecords(receiver),
        ...(receiver.statesByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...(receiver.stylesWhen ?? []).map(entry => entry.styles)] : [];
      const parentOverrides = parent ? [parent.tokens, parent.literals, ...Object.values(parent.declaredStates ?? {}),
        ...tokensByPropEntries(parent).flatMap(entry => Object.values(entry.map)),
        ...(parent.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
        ...literalsByCombinationRecords(parent),
        ...(parent.stylesWhen ?? []).map(entry => entry.styles)] : [];
      const parentConflicts = parentOverrides.some(holder => Object.keys(holder ?? {}).some(key =>
        ['position', 'display', 'transform', 'translate', 'rotate', 'scale', 'perspective'].includes(key))) ||
        Object.values(parent?.layoutByProp?.map ?? {}).some(layout => String(layout.display) === 'grid');
      const conflicts = holders.some(holder => Object.entries(holder ?? {}).some(([key, value]) =>
        /^(inset($|-)|left$|right$|top$|bottom$|margin($|-)|translate($|-)|rotate$|scale$|transform($|-))/.test(key) ||
        key === 'position' && (holder !== receiver?.declared || !['static', 'relative'].includes(String(value)))));
      if (p.length === 1 || !part.component || !receiver || isMultiRoot(dep!) || receiver.component || dep!.bindings.code.runtime ||
          contractApiNames(dep!).some(name => ['className', 'style'].includes(name)) ||
          !parent || parent.component || parent.layout?.display === 'grid' || !['relative', 'absolute'].includes(parent.declared?.position ?? '') ||
          part.repeat || part.parts || part.placement || part.overlay || part.layout || part.layoutByProp || part.layoutByCombination ||
          Object.keys(part.component?.overrides ?? {}).length || conflicts ||
          [part.tokens, part.literals, part.declared, part.states, part.declaredStates].some(holder => Object.keys(holder ?? {}).length) ||
          part.tokensByProp || part.tokensByCombination || part.literalsByProp || part.literalsByCombination || part.statesByProp || part.stylesWhen ||
          part.shape || part.slot || part.icon || part.content || part.attrs || parentConflicts)
        errors.push(`${contract.id}: part "${name}" component-absolute-placement-unproven — requires a positioned direct parent and an ordinary generated child without competing geometry or a placement wrapper`);
    }
    if (hasComponentGrow(part)) {
      const dep = byId.get(part.component!.id);
      const paths = Object.values(dep?.anatomy.root?.parts ?? {});
      // Inline React can carry these captured vector overrides on the same
      // ordinary root as parent-owned growth. Other override owners still refuse.
      const scalableGrowth = paths.length > 0 && paths.every(child =>
        child.shape?.kind === 'path' && child.shape.parentViewport || child.shape?.kind === 'stroked-path' && child.shape.strokePath) &&
        Object.keys(part.component!.overrides ?? {}).every(channel => channel === 'size' ||
          channel === 'color' && paths.length === 1 && (paths[0].literals?.['background-color'] === 'currentColor' || paths[0].literals?.['border-color'] === 'currentColor') ||
          channel === 'stroke-width' && paths.length === 1 && paths[0].literals?.['border-width'] === 'inherit');
      const parent = p.slice(1, -1).reduce<Part | undefined>((node, key) => node?.parts?.[key], contract.anatomy[p[0]]);
      if (part.layout && Object.keys(part.layout).some(key => !['grow', 'growBasis'].includes(key)))
        errors.push(`${contract.id}: part "${name}" instance layout may only carry parent-owned grow`);
      if (p.length === 1 || !dep?.anatomy.root || isMultiRoot(dep) || dep.anatomy.root.component || dep.bindings.code.runtime ||
          contractApiNames(dep).some(name => ['className', 'style'].includes(name)) || parent?.layout?.display === 'grid' ||
          (Object.keys(part.component!.overrides ?? {}).length > 0 && (!scalableGrowth || isMultiRoot(contract) || part.states || part.statesByProp?.length)))
        errors.push(`${contract.id}: part "${name}" component-grow-host-unproven — requires an ordinary generated single root without caller style bindings or a placement wrapper`);
    }
    // tokensByProp: the driving prop must be an enum or Boolean VARIANT, every map
    // key one of its values, and every mapped ref plain (per-value maps ARE
    // the substitution — a placeholder inside one is double substitution);
    // component parts style themselves via their own contract.
    // v14: MULTIPLE entries (ordered). Refusal rules: two entries may not
    // share BOTH a prop and a channel (a conflicting channel+prop pair is
    // ambiguous — refused by name); entries on DIFFERENT props may overlap
    // channels (later entry wins — the documented cascade order).
    const tbpEntries = tokensByPropEntries(part);
    for (const tbp of tbpEntries) {
      const tbpProp = contract.props.find((pr) => pr.name === tbp.prop);
      if (!tbpProp) {
        errors.push(`${contract.id}: part "${name}" tokensByProp references unknown prop "${tbp.prop}"`);
      } else if (!isEnum(tbpProp) && !isVariantBool(tbpProp)) {
        errors.push(`${contract.id}: part "${name}" tokensByProp prop "${tbp.prop}" must be an enum or a boolean VARIANT prop`);
      } else {
        for (const [k, overrides] of Object.entries(tbp.map)) {
          if (!(isEnum(tbpProp) ? tbpProp.type.enum : ['false', 'true']).includes(k)) {
            errors.push(`${contract.id}: part "${name}" tokensByProp map key "${k}" is not a value of prop "${tbp.prop}"`);
          }
          for (const ref of Object.values(overrides)) {
            // S2 capability lift (computed-capture floor): a per-value map
            // ref may carry AT MOST ONE placeholder naming a DIFFERENT
            // declared enum prop — the CSS emitters expand it as a compound
            // enum-class rule (.variant-primary.tone-critical). Field case:
            // a pair binding whose second axis is a defaultless enum (Button
            // tone) — the unset plane rides the base/other-axis map, the set
            // planes need the remaining axis substituted per value. More
            // than one placeholder, an unknown prop, or the entry's own prop
            // (double substitution) refuse by name, as before.
            const phs = placeholdersIn(stripBraces(ref));
            if (phs.length > 1) {
              errors.push(
                `${contract.id}: part "${name}" tokensByProp ref "${ref}" carries ${phs.length} placeholders — per-value maps hold at most one`,
              );
            } else if (phs.length === 1 && phs[0] === tbp.prop) {
              errors.push(
                `${contract.id}: part "${name}" tokensByProp ref "${ref}" substitutes the entry's own prop "${tbp.prop}" — the per-value map IS that substitution`,
              );
            } else if (phs.length === 1 && !enumProps(contract).some((pr) => pr.name === phs[0])) {
              errors.push(
                `${contract.id}: part "${name}" tokensByProp ref "${ref}" substitutes unknown enum prop "${phs[0]}"`,
              );
            }
          }
        }
      }
      if (part.component) {
        errors.push(`${contract.id}: part "${name}" is a component instance — tokensByProp cannot restyle it (the child contract owns its styling)`);
      }
    }
    // v14 conflict rule across tokensByProp entries AND literalsByProp
    // entries: the same (prop, channel) pair claimed twice is refused by
    // name — within one field or across the token/literal fields.
    {
      const claimed = new Map<string, string>(); // "prop|channel" → field label
      const claim = (prop: string, channel: string, label: string) => {
        const key = `${prop}|${channel}`;
        const prior = claimed.get(key);
        if (prior) {
          errors.push(
            `${contract.id}: part "${name}" carries channel "${channel}" for prop "${prop}" in two entries (${prior} and ${label}) — a conflicting channel+prop pair is refused by name`,
          );
        } else {
          claimed.set(key, label);
        }
      };
      tbpEntries.forEach((entry, i) => {
        const channels = new Set(Object.values(entry.map).flatMap((o) => Object.keys(o)));
        for (const ch of channels) claim(entry.prop, ch, `tokensByProp[${i}]`);
      });
      (part.literalsByProp ?? []).forEach((entry, i) => {
        const channels = new Set(Object.values(entry.map).flatMap((o) => Object.keys(o)));
        for (const ch of channels) claim(entry.prop, ch, `literalsByProp[${i}]`);
      });
    }
    // SILENT-LOSS ROUND (task #33, fix 4) — TOKEN CHANNELS ARE A REGISTRY.
    // `tokens` was typed `z.record(z.string(), TokenRefSchema)` and this
    // function whitelisted `declared` and `literals` but NOT `tokens`, so any
    // string was a legal channel and the CSS emitters wrote it out verbatim.
    // Live consequence: MUI's Switch carries `tokens["translate-y"]` (a
    // SYNTHETIC channel minted by decomposeTranslate) and the stylesheet said
    // `translate-y: var(…)` — a property no browser understands. Same class
    // as the `-state-checked` bug. Now every channel names what each surface
    // does with it (TOKEN_CHANNELS) or is refused BY NAME.
    const checkTokenChannel = (cssProp: string, where: string) => {
      if (TOKEN_CHANNELS[cssProp]) return;
      errors.push(
        `${contract.id}: part "${name}" ${where} sets "${cssProp}" which is not a token channel (TOKEN_CHANNELS registry — no emitter renders it; register the channel with its canvas verdict and its CSS spelling, or move the fact to declared/literals)`,
      );
    };
    for (const cssProp of Object.keys(part.tokens ?? {})) checkTokenChannel(cssProp, 'tokens');
    tokensByPropEntries(part).forEach((entry, i) => {
      for (const overrides of Object.values(entry.map ?? {})) {
        for (const ch of Object.keys(overrides)) checkTokenChannel(ch, `tokensByProp[${i}]`);
      }
    });
    for (const [i, table] of (part.tokensByCombination ?? []).entries()) {
      for (const row of table.rows) for (const ch of Object.keys(row.tokens)) checkTokenChannel(ch, `tokensByCombination[${i}]`);
    }
    // Root `states` had NO channel gate at all (nested-part states are gated
    // by the narrower PART_STATE_CHANNELS below) — the same hole, one level
    // up. It uses the token vocabulary, so it is refereed by the same
    // registry.
    if (p.length === 1) {
      for (const [state, m] of Object.entries(part.states ?? {})) {
        for (const ch of Object.keys(m ?? {})) checkTokenChannel(ch, `states.${state}`);
      }
    }
    // v14 literals: bounded channels only; literalsByProp props must be
    // declared enums with valid value keys; a channel carried by BOTH
    // base `tokens` and base `literals` is ambiguous — refused by name.
    for (const [cssProp] of Object.entries(part.literals ?? {})) {
      if (!LITERAL_CHANNELS.has(cssProp)) {
        errors.push(
          `${contract.id}: part "${name}" literals sets "${cssProp}" which is not a literal channel (${[...LITERAL_CHANNELS].join(', ')})`,
        );
      }
      if (part.tokens && cssProp in part.tokens) {
        errors.push(
          `${contract.id}: part "${name}" carries channel "${cssProp}" as BOTH a token binding (${part.tokens[cssProp]}) and a literal ("${part.literals![cssProp]}") — ambiguous, refused by name: keep ONE of tokens.${cssProp} / literals.${cssProp} (which wins is the contract author's choice; the emitter will not pick)`,
        );
      }
    }
    for (const entry of part.literalsByProp ?? []) {
      const lbpProp = contract.props.find((pr) => pr.name === entry.prop);
      if (!lbpProp) {
        errors.push(`${contract.id}: part "${name}" literalsByProp references unknown prop "${entry.prop}"`);
      } else if (!isEnum(lbpProp) && !isVariantBool(lbpProp)) {
        errors.push(
          `${contract.id}: part "${name}" literalsByProp prop "${entry.prop}" must be an enum prop or VARIANT-bound boolean`,
        );
      } else {
        const allowed = isEnum(lbpProp) ? lbpProp.type.enum : ['true', 'false'];
        for (const [k, overrides] of Object.entries(entry.map)) {
          if (!allowed.includes(k)) {
            errors.push(`${contract.id}: part "${name}" literalsByProp map key "${k}" is not a value of prop "${entry.prop}"`);
          }
          for (const ch of Object.keys(overrides)) {
            if (!LITERAL_CHANNELS.has(ch)) {
              errors.push(
                `${contract.id}: part "${name}" literalsByProp sets "${ch}" which is not a literal channel (${[...LITERAL_CHANNELS].join(', ')})`,
              );
            }
          }
        }
      }
      if (part.component) {
        errors.push(`${contract.id}: part "${name}" is a component instance — literalsByProp cannot restyle it (the child contract owns its styling)`);
      }
    }
    if (part.literals && part.component) {
      errors.push(`${contract.id}: part "${name}" is a component instance — literals cannot restyle it (the child contract owns its styling)`);
    }
    // Beta spike: literalsByCombination — sparse per-combination literals.
    // Every prop an enum or VARIANT-bound boolean, every row a unique tuple of
    // its values, every channel a literal channel inside its grammar, a
    // channel in at most ONE table (two tables could both match a variant at
    // equal specificity), and never a channel a token binds on the same part
    // (the code cascade and the canvas's tokens-first rule would disagree).
    if (part.literalsByCombination?.length) {
      if (part.component) {
        errors.push(`${contract.id}: part "${name}" is a component instance — literalsByCombination cannot restyle it (the child contract owns its styling)`);
      }
      const tokenChannels = new Set([
        ...Object.keys(part.tokens ?? {}),
        ...tokensByPropEntries(part).flatMap((e) => Object.values(e.map).flatMap((o) => Object.keys(o))),
        ...(part.tokensByCombination ?? []).flatMap((t) => t.rows.flatMap((r) => Object.keys(r.tokens))),
      ]);
      const tableOf = new Map<string, number>();
      part.literalsByCombination.forEach((table, i) => {
        const at = `literalsByCombination[${i}]`;
        if (new Set(table.props).size !== table.props.length) {
          errors.push(`${contract.id}: part "${name}" ${at} lists a prop twice (${table.props.join(', ')})`);
        }
        const domains = table.props.map((propName) => {
          const pr = contract.props.find((x) => x.name === propName);
          if (!pr) {
            errors.push(`${contract.id}: part "${name}" ${at} references unknown prop "${propName}"`);
            return undefined;
          }
          if (!isEnum(pr) && !isVariantBool(pr)) {
            errors.push(`${contract.id}: part "${name}" ${at} prop "${propName}" must be an enum prop or VARIANT-bound boolean`);
            return undefined;
          }
          return isEnum(pr) ? pr.type.enum : ['true', 'false'];
        });
        const tuples = new Set<string>();
        for (const row of table.rows) {
          if (row.values.length !== table.props.length) {
            errors.push(`${contract.id}: part "${name}" ${at} row ${JSON.stringify(row.values)} has ${row.values.length} value(s) for ${table.props.length} prop(s)`);
            continue;
          }
          row.values.forEach((v, j) => {
            const domain = domains[j];
            if (domain && !domain.includes(v)) {
              errors.push(`${contract.id}: part "${name}" ${at} row value "${v}" is not a value of prop "${table.props[j]}"`);
            }
          });
          const tuple = JSON.stringify(row.values);
          if (tuples.has(tuple)) errors.push(`${contract.id}: part "${name}" ${at} carries the tuple ${tuple} twice`);
          tuples.add(tuple);
          for (const [ch, value] of Object.entries(row.literals)) {
            if (!LITERAL_COMBINATION_CHANNELS.has(ch)) {
              errors.push(`${contract.id}: part "${name}" ${at} sets "${ch}" which is not a literal channel (${[...LITERAL_COMBINATION_CHANNELS].join(', ')})`);
            } else if (!literalValueOk(ch, value)) {
              errors.push(`${contract.id}: part "${name}" ${at} "${ch}" value ${JSON.stringify(value)} is outside the literal grammar`);
            }
            if (tokenChannels.has(ch)) {
              errors.push(`${contract.id}: part "${name}" carries channel "${ch}" in ${at} AND as a token binding on the same part — ambiguous (the code cascade and the canvas would pick differently), refused by name`);
            }
            const prior = tableOf.get(ch);
            if (prior !== undefined && prior !== i) {
              errors.push(`${contract.id}: part "${name}" carries channel "${ch}" in two literalsByCombination tables ([${prior}] and [${i}]) — a variant could match both at equal specificity, refused by name`);
            }
            tableOf.set(ch, i);
          }
        }
      });
    }
    // v15 declared facts (S4): registry channels only, each value inside the
    // channel's bounded grammar; a channel carried by BOTH declared and
    // tokens/literals is ambiguous — refused by name. Component instances
    // cannot restyle their child contract. A slot with an explicit host element
    // styles that wrapper, as both React emitters already do; an unqualified
    // insertion point still cannot claim the consumer's styling. declaredStates:
    // known state names, declared in the contract's `states`, same registry.
    const checkDeclaredEntry = (cssProp: string, value: string, where: string) => {
      const spec = DECLARED_CHANNELS[cssProp];
      if (!spec) {
        errors.push(
          `${contract.id}: part "${name}" ${where} sets "${cssProp}" which is not a declared channel (DECLARED_CHANNELS registry — token/literal vocabulary channels belong in tokens/literals)`,
        );
        return;
      }
      if (!spec.value.test(value)) {
        errors.push(
          `${contract.id}: part "${name}" ${where} "${cssProp}" value ${JSON.stringify(value)} is outside the channel's bounded grammar (${spec.value})`,
        );
      }
    };
    const rootContentBox = name === 'root' && part === contract.anatomy.root && part.slot?.name === 'children';
    const slotHostBox = Boolean(part.slot && part.element);
    if ((part.declared || part.declaredStates) && (part.component || (part.slot && !rootContentBox && !slotHostBox))) {
      errors.push(
        `${contract.id}: part "${name}" is a ${part.component ? 'component instance' : 'slot'} — declared facts cannot restyle it (the child contract / consumer owns its styling)`,
      );
    }
    // v16 (task #37): sizing evidence describes ONE channel. A part that
    // does not carry max-width has nothing for the flag to qualify, so a
    // stray flag is a contract error, not a no-op.
    if (
      part.hugsBelowMaxWidth !== undefined &&
      !(part.tokens && 'max-width' in part.tokens) &&
      !(part.declared && 'max-width' in part.declared) &&
      !(part.literals && 'max-width' in part.literals)
    ) {
      errors.push(
        `${contract.id}: part "${name}" carries hugsBelowMaxWidth but no "max-width" channel — the flag qualifies that channel and qualifies nothing here`,
      );
    }
    // dump v1.35: `strokesIncludedInLayout: false` qualifies a STROKE — the
    // same discipline as the flag above: with no stroke channel it qualifies
    // nothing, and a stray flag is a contract error, not a no-op. And what the
    // ring cannot spell is refused BY NAME rather than dropped: the code
    // surfaces redraw the border as ONE-colour solid inset shadow layers
    // (anatomy.ts lowerStrokeRings), which has no per-side colour and no
    // dashed/dotted style.
    if (part.strokesIncludedInLayout === false) {
      if (!partCarriesStroke(part)) {
        errors.push(
          `${contract.id}: part "${name}" carries strokesIncludedInLayout: false but no stroke channel (border-width / border-color / border-<side>-width / outline-*) — the flag qualifies a stroke and qualifies nothing here`,
        );
      }
      if (drawsStrokeRing(part)) {
        const holders: Array<Record<string, unknown> | undefined> = [
          part.tokens, part.literals, part.declared,
          ...Object.values(part.states ?? {}), ...Object.values(part.declaredStates ?? {}),
          ...tokensByPropEntries(part).flatMap((e) => Object.values(e.map)),
          ...(part.literalsByProp ?? []).flatMap((e) => Object.values(e.map)),
          ...literalsByCombinationRecords(part),
          ...(part.statesByProp ?? []).flatMap((e) => Object.values(e.map)),
          ...(part.stylesWhen ?? []).map((sw) => sw.styles),
        ];
        const unspellable = [...new Set(holders.flatMap((h) => Object.keys(h ?? {})))]
          .filter((c) => /^border-(top|right|bottom|left)-color$/.test(c) || /^border(-(top|right|bottom|left))?-style$/.test(c))
          .sort();
        if (unspellable.length > 0) {
          errors.push(
            `${contract.id}: part "${name}" carries strokesIncludedInLayout: false together with ${unspellable.join(', ')} — a stroke outside layout is drawn as a one-colour solid inset ring on the code surfaces, which has no per-side colour and no border style; remove the flag or the channel`,
          );
        }
      }
    }
    // dump v1.36: `textAutoResize: WIDTH_AND_HEIGHT` qualifies a TEXT BOX
    // THAT SIZES ITSELF TO ITS TEXT — the hugsBelowMaxWidth discipline: a
    // stray or inert flag is a contract error, not a no-op. Every refusal is
    // decided in one place (anatomy.ts textBoxStaticRefusals, which the
    // proposer also uses to withdraw a flag it cannot honour): a top-level
    // root, a part that owns no text, a box sized / filled / truncated by a
    // channel, tracking that is not a px / em / rem length or that the part
    // inherits, and an inline-level element where inline-size does nothing.
    if (part.textAutoResize !== undefined) {
      for (const reason of textBoxStaticRefusals(contract, part, p)) {
        errors.push(`${contract.id}: part "${name}" carries textAutoResize: WIDTH_AND_HEIGHT and ${reason}`);
      }
    }
    // v18 (mint round): text evidence describes ONE channel and withholds
    // ONE thing — the part's own text. A stray flag is a contract error, not
    // a no-op, on either count.
    if (part.textOutOfBox !== undefined) {
      const carriesIndent =
        (part.tokens && 'text-indent' in part.tokens) ||
        (Array.isArray(part.tokensByProp)
          ? part.tokensByProp
          : part.tokensByProp
            ? [part.tokensByProp]
            : []
        ).some((t) => Object.values(t.map).some((m) => 'text-indent' in m)) ||
        (part.declared && 'text-indent' in part.declared) ||
        (part.literals && 'text-indent' in part.literals);
      if (!carriesIndent) {
        errors.push(
          `${contract.id}: part "${name}" carries textOutOfBox but no "text-indent" channel — the evidence qualifies that channel and qualifies nothing here`,
        );
      }
      if (part.text === undefined && part.content === undefined) {
        errors.push(
          `${contract.id}: part "${name}" carries textOutOfBox but no text of its own — there is no label for the canvas to withhold`,
        );
      }
      const { prop, values } = part.textOutOfBox;
      if ((prop === undefined) !== (values === undefined)) {
        errors.push(
          `${contract.id}: part "${name}" textOutOfBox carries ${prop === undefined ? '"values" without "prop"' : '"prop" without "values"'} — an axis condition needs both, and an empty object means every combo`,
        );
      } else if (prop !== undefined && values !== undefined) {
        const p = contract.props.find((q) => q.name === prop);
        if (!p) {
          errors.push(
            `${contract.id}: part "${name}" textOutOfBox references unknown prop "${prop}"`,
          );
        } else {
          const enumValues =
            typeof p.type === 'object' && Array.isArray((p.type as { enum?: string[] }).enum)
              ? (p.type as { enum: string[] }).enum
              : null;
          for (const v of values) {
            if (!enumValues || !enumValues.includes(v)) {
              errors.push(
                `${contract.id}: part "${name}" textOutOfBox.values contains "${v}", which is not a value of prop "${prop}"`,
              );
            }
          }
        }
      }
    }
    for (const [cssProp, value] of Object.entries(part.declared ?? {})) {
      checkDeclaredEntry(cssProp, value, 'declared');
      if (part.tokens && cssProp in part.tokens) {
        errors.push(
          `${contract.id}: part "${name}" carries channel "${cssProp}" as BOTH a token binding and a declared fact — ambiguous, refused by name`,
        );
      }
      if (part.literals && cssProp in part.literals) {
        errors.push(
          `${contract.id}: part "${name}" carries channel "${cssProp}" as BOTH a literal and a declared fact — ambiguous, refused by name`,
        );
      }
    }
    for (const [state, overrides] of Object.entries(part.declaredStates ?? {})) {
      if (!(state in STATE_SELECTORS)) {
        errors.push(
          `${contract.id}: part "${name}" declaredStates declares unknown state "${state}" — must be one of ${Object.keys(STATE_SELECTORS).join(', ')}`,
        );
        continue;
      }
      if (!contract.states.includes(state as Contract['states'][number])) {
        errors.push(
          `${contract.id}: part "${name}" declaredStates declares "${state}" but the contract's \`states\` does not — declare it or drop the override`,
        );
      }
      for (const [cssProp, value] of Object.entries(overrides)) {
        checkDeclaredEntry(cssProp, value, `declaredStates.${state}`);
      }
    }
    // v13 part-level states (P18 second half): per-state token overrides on
    // a NON-ref part — refusal-ruled, never silent: unknown state names
    // refuse (the STATE_SELECTORS vocabulary AND the contract's declared
    // states), ref/slot parts refuse (the child contract owns its styling;
    // slot content is the consumer's), and channels outside the color-kind
    // whitelist refuse by name. The ROOT's states keep their own path (full
    // vocabulary, validated in generateCss).
    if (part.states && p.length > 1) {
      if (part.component && Object.values(part.states).some(overrides=>Object.keys(overrides).some(channel=>
        (!textStateTarget(byId.get(part.component!.id),channel) && (!Object.hasOwn(REF_OVERRIDE_CHANNELS,channel) || !byId.get(part.component!.id)?.anatomy.root.overridable?.includes(channel)))))) {
        errors.push(`${contract.id}: part "${name}" is a component instance — states cannot restyle it (the child contract owns its styling)`);
      }
      if (part.slot) {
        errors.push(`${contract.id}: part "${name}" is a slot — states cannot restyle its content (the consumer owns it)`);
      }
      for (const [state, overrides] of Object.entries(part.states)) {
        if (!(state in STATE_SELECTORS)) {
          errors.push(`${contract.id}: part "${name}" states declares unknown state "${state}" — must be one of ${Object.keys(STATE_SELECTORS).join(', ')}`);
          continue;
        }
        if (!contract.states.includes(state as Contract['states'][number])) {
          errors.push(`${contract.id}: part "${name}" states declares "${state}" but the contract's \`states\` does not — declare it or drop the override`);
        }
        for (const cssProp of Object.keys(overrides)) {
          if (!PART_STATE_CHANNELS.has(cssProp) && !(part.component && textStateTarget(byId.get(part.component.id),cssProp))) {
            errors.push(
              `${contract.id}: part "${name}" states.${state} sets "${cssProp}" which is not a part-state channel (${[...PART_STATE_CHANNELS].join(', ')} — color-kind only, v13)`,
            );
          }
        }
      }
    }
    // v17 statesByProp — the SAME discipline `states` is held to, because a
    // per-value state binding is a state binding. Unknown/undeclared states
    // refuse, ref/slot parts refuse, non-root parts keep the color-kind
    // whitelist, the prop must be a declared enum and every map key one of its
    // canonical values, and a channel bound for the same state by BOTH
    // `states` and `statesByProp` is AMBIGUOUS — refused by name rather than
    // silently resolved by sheet order (the tokens/literals precedent).
    for (const entry of part.statesByProp ?? []) {
      const where = `statesByProp[${entry.prop}/${entry.state}]`;
      if (part.component && Object.values(entry.map).some(overrides=>Object.keys(overrides).some(channel=>
        (!textStateTarget(byId.get(part.component!.id),channel) && (!Object.hasOwn(REF_OVERRIDE_CHANNELS,channel) || !byId.get(part.component!.id)?.anatomy.root.overridable?.includes(channel)))))) {
        errors.push(`${contract.id}: part "${name}" is a component instance — ${where} cannot restyle it (the child contract owns its styling)`);
      }
      if (part.slot) {
        errors.push(`${contract.id}: part "${name}" is a slot — ${where} cannot restyle its content (the consumer owns it)`);
      }
      if (!(entry.state in STATE_SELECTORS)) {
        errors.push(`${contract.id}: part "${name}" ${where} declares unknown state "${entry.state}" — must be one of ${Object.keys(STATE_SELECTORS).join(', ')}`);
        continue;
      }
      if (!contract.states.includes(entry.state as Contract['states'][number])) {
        errors.push(`${contract.id}: part "${name}" ${where} declares "${entry.state}" but the contract's \`states\` does not — declare it or drop the override`);
      }
      const declared = contract.props?.find((pr) => pr.name === entry.prop);
      const values = (declared?.type as { enum?: string[] } | undefined)?.enum;
      if (!values) {
        errors.push(`${contract.id}: part "${name}" ${where} keys on "${entry.prop}" which is not a declared enum prop`);
      } else {
        for (const key of Object.keys(entry.map)) {
          if (!values.includes(key)) {
            errors.push(`${contract.id}: part "${name}" ${where} maps "${key}" which is not one of "${entry.prop}"'s values (${values.join(', ')})`);
          }
        }
      }
      for (const overrides of Object.values(entry.map)) {
        for (const cssProp of Object.keys(overrides)) {
          if (p.length > 1 && !PART_STATE_CHANNELS.has(cssProp) && !(part.component && textStateTarget(byId.get(part.component.id),cssProp))) {
            errors.push(
              `${contract.id}: part "${name}" ${where} sets "${cssProp}" which is not a part-state channel (${[...PART_STATE_CHANNELS].join(', ')} — color-kind only, v13)`,
            );
          }
          if (p.length === 1) checkTokenChannel(cssProp, where);
          if (part.states?.[entry.state]?.[cssProp] !== undefined) {
            errors.push(
              `${contract.id}: part "${name}" binds "${cssProp}" for state "${entry.state}" in BOTH states and ${where} — ambiguous; keep the per-value map or the single ref, not both`,
            );
          }
        }
      }
    }
    // v7 overlay: out-of-flow parts must stay out of the flow arithmetic —
    // grow/overlap are in-flow sizing semantics, and the root cannot attach
    // to its own edge. Minimal, named refusals.
    if (part.overlay) {
      if (p.length === 1) {
        errors.push(`${contract.id}: the root part cannot be an overlay — overlays attach to the root`);
      }
      if (part.layout?.grow || Object.values(part.layoutByProp?.map ?? {}).some(value => value.grow)) {
        errors.push(`${contract.id}: part "${name}" is an overlay — it cannot also grow (grow is in-flow sizing)`);
      }
      if (part.layout?.overlap) {
        errors.push(`${contract.id}: part "${name}" is an overlay — it cannot also overlap children (in-flow semantics)`);
      }
    }
    // v7 stylesWhen: conditions must be checkable (boolean or enum+equals),
    // and the styles must stay inside the literal whitelist — colors and
    // dimensions belong in `tokens`, and a token ref here is refused by name.
    if (part.stylesWhen && part.component) {
      errors.push(`${contract.id}: part "${name}" is a component instance — stylesWhen cannot restyle it (the child contract owns its styling)`);
    }
    for (const sw of part.stylesWhen ?? []) {
      const swProp = contract.props.find((pr) => pr.name === sw.prop);
      if (!swProp) {
        errors.push(`${contract.id}: part "${name}" stylesWhen references unknown prop "${sw.prop}"`);
      } else if (isEnum(swProp)) {
        if (sw.equals === undefined) {
          errors.push(`${contract.id}: part "${name}" stylesWhen on enum prop "${sw.prop}" requires "equals"`);
        } else if (!swProp.type.enum.includes(sw.equals)) {
          errors.push(`${contract.id}: part "${name}" stylesWhen.equals "${sw.equals}" is not a value of prop "${sw.prop}"`);
        }
      } else if (swProp.type === 'boolean') {
        if (sw.equals !== undefined && sw.equals !== 'true' && sw.equals !== 'false') {
          errors.push(`${contract.id}: part "${name}" stylesWhen on boolean prop "${sw.prop}" equals must be "true" or "false"`);
        }
      } else {
        errors.push(`${contract.id}: part "${name}" stylesWhen prop "${sw.prop}" must be a boolean or enum prop`);
      }
      for (const [cssProp, value] of Object.entries(sw.styles)) {
        if (!STYLES_WHEN_ALLOWED.has(cssProp)) {
          errors.push(`${contract.id}: part "${name}" stylesWhen sets "${cssProp}" which is not in the literal whitelist (${[...STYLES_WHEN_ALLOWED].join(', ')})`);
        }
        if (value.includes('{')) {
          errors.push(`${contract.id}: part "${name}" stylesWhen "${cssProp}" value ${JSON.stringify(value)} looks like a token reference — stylesWhen is literal CSS; token-driven styling belongs in "tokens"`);
        }
      }
    }
    // v9 shape: a parametric leaf decor — anything that would give it
    // children or content contradicts the leaf-ness and is refused by name.
    if (part.shape) {
      for (const [field, present] of Object.entries({
        parts: part.parts, slot: part.slot, component: part.component,
        content: part.content, text: part.text, icon: part.icon, meter: part.meter,
      })) {
        if (present !== undefined) {
          errors.push(`${contract.id}: part "${name}" is a shape (leaf decor) — it cannot also carry "${field}"`);
        }
      }
      const shape = part.shape;
      if (shape.kind === 'stroked-path') {
        const issue = strokedPathGeometryIssue(shape);
        if (issue) errors.push(`${contract.id}: ${name}: ${issue}`);
        if (shape.paths || shape.pathsByProp || shape.rotation || shape.arc || shape.sides || part.animation || part.repeat || part.textAutoResize || part.element || part.attrs || part.layout || part.layoutByProp || part.layoutByCombination ||
            part.overlay || part.placement || part.textByProp || part.hugsBelowMaxWidth || part.textOutOfBox || part.strokesIncludedInLayout !== undefined)
          errors.push(`${contract.id}: ${name}: stroked-path-conflicting-geometry-or-semantics`);
        const maps = [part.tokens, part.literals, part.declared, ...Object.values(part.states ?? {}),
          ...Object.values(part.declaredStates ?? {}),
          ...tokensByPropEntries(part).flatMap(entry => Object.values(entry.map)),
          ...(part.statesByProp ?? []).flatMap(entry => Object.values(entry.map)),
          ...(part.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
          ...literalsByCombinationRecords(part),
          ...(part.stylesWhen ?? []).map(rule => rule.styles)];
        for (const map of maps) for (const [key, value] of Object.entries(map ?? {})) {
          if (!['border-color', 'border-width', 'opacity', 'border-style', 'position', 'display'].includes(key) ||
              key === 'border-style' && value !== 'solid' || key === 'position' && value !== 'absolute' ||
              key === 'display' && !['block', 'none'].includes(value))
            errors.push(`${contract.id}: ${name}: stroked-path-unsupported-channel:${key}`);
          if (key === 'border-width' && !value.startsWith('{') && !strokedPathDimensionOk(value) && !(value === 'inherit' && contract.anatomy.root.overridable?.includes('stroke-width') && contract.anatomy.root.tokens?.['stroke-width'] && p.length === 2 && Object.values(contract.anatomy.root.parts ?? {}).length <= 64 && Object.values(contract.anatomy.root.parts ?? {}).every(p=>p.shape?.kind==='stroked-path')))
            errors.push(`${contract.id}: ${name}: stroked-path-width-unsupported`);
          if (key === 'border-color' && ['inherit', 'currentColor'].includes(value) && !(value === 'currentColor' && contract.anatomy.root.overridable?.includes('color') && contract.anatomy.root.tokens?.color && p.length === 2 && Object.values(contract.anatomy.root.parts ?? {}).length <= 64 && Object.values(contract.anatomy.root.parts ?? {}).every(p=>p.shape?.kind==='stroked-path')))
            errors.push(`${contract.id}: ${name}: stroked-path-inherited-paint-unsupported`);
        }
        if (!['border-color', 'border-width'].every(key => key in (part.tokens ?? {}) || key in (part.literals ?? {})))
          errors.push(`${contract.id}: ${name}: stroked-path-paint-or-width-missing`);
        const parent = walkAnatomy(contract).find(w => w.path.length === p.length - 1 && w.path.every((key, i) => key === p[i]))?.part;
        if (!parent || p.length < 2 || parent.declared?.position !== 'relative' || parent.layout || parent.layoutByProp || parent.layoutByCombination || parent.shape ||
            parent.element || parent.attrs || parent.animation || parent.overlay || parent.placement || parent.repeat || parent.slot || parent.component ||
            parent.content || parent.text !== undefined || parent.textByProp || parent.icon || parent.meter || parent.textAutoResize || parent.hugsBelowMaxWidth || parent.textOutOfBox || parent.strokesIncludedInLayout !== undefined ||
            Object.values(parent.parts ?? {}).some(child => child.shape?.kind !== 'stroked-path') ||
            !['width', 'height'].every(key => key in (parent.tokens ?? {}) || key in (parent.literals ?? {})))
          errors.push(`${contract.id}: ${name}: stroked-path-parent-basis-unsupported`);
        if (parent) {
          const baseMaps = [parent.tokens, parent.literals, parent.declared];
          const dynamicMaps = [...Object.values(parent.states ?? {}), ...Object.values(parent.declaredStates ?? {}),
            ...tokensByPropEntries(parent).flatMap(entry => Object.values(entry.map)),
            ...(parent.statesByProp ?? []).flatMap(entry => Object.values(entry.map)),
            ...(parent.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)),
            ...literalsByCombinationRecords(parent),
            ...(parent.stylesWhen ?? []).map(rule => rule.styles)];
          for (const map of [...baseMaps, ...dynamicMaps]) {
            if (map && ('overflow-x' in map || 'overflow-y' in map) && map['overflow-x'] !== map['overflow-y'])
              errors.push(`${contract.id}: ${name}: stroked-path-parent-clip-axes-unqualified`);
          }
          const combinationRatios=(parent.tokensByCombination??[]).flatMap(table=>table.rows.map(row=>row.tokens)).filter(map=>map&&Object.hasOwn(map,'aspect-ratio'));
          if(combinationRatios.length)errors.push(`${contract.id}: ${name}: stroked-path-parent-channel-unsupported:aspect-ratio`);
          const aspectDeclarations=[...baseMaps,...dynamicMaps,...combinationRatios].filter(map=>map&&Object.hasOwn(map,'aspect-ratio'));
          for (const map of [...baseMaps, ...dynamicMaps]) for (const [key, value] of Object.entries(map ?? {})) {
            const staticMatchingRatio=key==='aspect-ratio'&&aspectDeclarations.length===1&&
              (map===parent.literals||map===parent.declared)&&strokeParentRatioMatches(value,shape.strokePath?.viewport);
            if ((!['width', 'height', 'opacity', 'position', 'display', 'overflow', 'overflow-x', 'overflow-y', 'color', 'stroke-width'].includes(key)&&!staticMatchingRatio) ||
                ['overflow', 'overflow-x', 'overflow-y'].includes(key) && !['visible', 'hidden'].includes(value) ||
                key === 'position' && value !== 'relative' || key === 'display' && !['block', 'none'].includes(value) ||
                map && dynamicMaps.includes(map) && ['width', 'height'].includes(key))
              errors.push(`${contract.id}: ${name}: stroked-path-parent-channel-unsupported:${key}`);
            if (['width', 'height'].includes(key) && !value.startsWith('{') && !strokedPathDimensionOk(value))
              errors.push(`${contract.id}: ${name}: stroked-path-parent-dimension-unsupported:${key}`);
          }
          if (shape.strokePath && Object.values(parent.parts ?? {}).some(child => child.shape?.kind === 'stroked-path' &&
              (child.shape.strokePath?.viewport.width !== shape.strokePath!.viewport.width || child.shape.strokePath?.viewport.height !== shape.strokePath!.viewport.height)))
            errors.push(`${contract.id}: ${name}: stroked-path-parent-basis-conflict`);
        }
      } else if (shape.strokePath) errors.push(`${contract.id}: ${name}: stroked-path-on-other-shape`);
      if (shape.kind === 'path') {
        if (shape.parentViewport) {
          const basis = shape.parentViewport;
          const parent = walkAnatomy(contract).find(w => w.path.length === p.length - 1 && w.path.every((key, i) => key === p[i]))?.part;
          // Root opacity/extent inputs and a separately qualified background
          // paint retain the path's proportional parent coordinate basis.
          const allowedParent = new Set(['tokens', 'literals', 'declared', 'parts', 'overridable', 'visibleWhen', 'instanceRootInputs', 'tokensByProp', 'literalsByProp', 'solidFillComposition', 'solidFillCompositionSourceBinding', 'solidFillCompositionToken']);
          const by = shape.pathsByProp;
          const sameBasis = (child: Part) => {
            if (child.shape?.kind !== 'path' || child.shape.parentViewport?.width !== basis.width || child.shape.parentViewport?.height !== basis.height) return false;
            if (!by) return !child.shape.pathsByProp;
            return child.shape.pathsByProp?.prop === by.prop && Object.entries(by.map).every(([value, geometry]) => {
              const other = child.shape!.pathsByProp!.map[value]?.parentViewport, own = geometry.parentViewport;
              return own && other && own.width === other.width && own.height === other.height;
            });
          };
          const parentVariants = [...tokensByPropEntries(parent ?? {}), ...(parent?.literalsByProp ?? [])];
          if (!parent || parent.declared?.position !== 'relative' || Object.keys(parent).some(key => !allowedParent.has(key)) ||
              parent.instanceRootInputs?.some(channel=>!['opacity','width','height'].includes(channel)) ||
              !['width', 'height'].every(key => key in (parent.tokens ?? {}) || key in (parent.literals ?? {}) ||
                parentVariants.some(entry => entry.prop === by?.prop && Object.values(entry.map).every(map => key in map))) ||
              parentVariants.some(entry => !by || entry.prop !== by.prop || Object.values(entry.map).some(map => Object.keys(map).some(key => !['width','height'].includes(key)))) ||
              Object.values(parent.parts ?? {}).some(child => !sameBasis(child)))
            errors.push(`${contract.id}: ${name}: filled-path-parent-basis-unsupported`);
          for (const map of [parent?.tokens, parent?.literals, parent?.declared]) for (const [key, value] of Object.entries(map ?? {})) {
            // Explicit zero padding leaves the captured parent coordinate plane unchanged.
            if(map===parent?.literals && /^padding-(top|right|bottom|left)$/.test(key) && /^(?:0|0px)$/.test(value))continue;
            if (key === 'aspect-ratio') {
              const ratio = /^([0-9]+(?:\.[0-9]+)?)\s*\/\s*([0-9]+(?:\.[0-9]+)?)$/.exec(value);
              const bases = [basis, ...Object.values(by?.map ?? {}).map(geometry => geometry.parentViewport)];
              if (!ratio || Number(ratio[1]) <= 0 || Number(ratio[2]) <= 0 || bases.some(box =>
                !box || Math.abs(Number(ratio[1]) / Number(ratio[2]) - box.width / box.height) > 1e-6))
                errors.push(`${contract.id}: ${name}: filled-path-parent-channel-unsupported:${key}`);
              continue;
            }
            // The parent's solid fill paints behind the path without changing its coordinate plane.
            if (!['width', 'height', 'color', 'background-color', 'position', 'display', 'overflow', 'overflow-x', 'overflow-y'].includes(key) ||
                ['overflow', 'overflow-x', 'overflow-y'].includes(key) && !['hidden', 'clip', 'visible'].includes(value) ||
                key === 'position' && value !== 'relative' ||
                key === 'display' && value !== 'block' || ['width', 'height'].includes(key) && !value.startsWith('{') && !strokedPathDimensionOk(value))
              errors.push(`${contract.id}: ${name}: filled-path-parent-channel-unsupported:${key}`);
          }
          const maps = [part.tokens, part.literals, part.declared, ...Object.values(part.states ?? {}),
            ...Object.values(part.declaredStates ?? {}), ...tokensByPropEntries(part).flatMap(entry => Object.values(entry.map)),
            ...(part.statesByProp ?? []).flatMap(entry => Object.values(entry.map)),
            ...(part.literalsByProp ?? []).flatMap(entry => Object.values(entry.map)), ...literalsByCombinationRecords(part),
            ...(part.stylesWhen ?? []).map(rule => rule.styles)];
          if (shape.rotation || part.layout || part.layoutByProp || part.layoutByCombination || part.absolutePlacement ||
              maps.some(map => Object.entries(map ?? {}).some(([key, value]) =>
                !['background-color', 'opacity', 'position', 'display'].includes(key) || key === 'position' && value !== 'absolute' ||
                key === 'display' && !['block', 'none'].includes(value))))
            errors.push(`${contract.id}: ${name}: filled-path-scale-channel-unsupported`);
        }
        if (!shape.paths?.length) errors.push(`${contract.id}: ${name}: filled-path-missing-geometry`);
        const paintMaps = [part.tokens, part.literals, part.declared,
          ...Object.values(part.states ?? {}),
          ...tokensByPropEntries(part).flatMap((entry) => Object.values(entry.map)),
          ...(part.statesByProp ?? []).flatMap((entry) => Object.values(entry.map)),
          ...(part.stylesWhen ?? []).map((rule) => rule.styles),
          ...(part.literalsByProp ?? []).flatMap((entry) => Object.values(entry.map)),
          ...literalsByCombinationRecords(part)];
        if (paintMaps.some((map) => Object.keys(map ?? {}).some((key) => /^(border|box-shadow|background-image|clip-path|mask)/.test(key))))
          errors.push(`${contract.id}: ${name}: filled-path-unsupported-paint-or-mask`);
        const geometries = [shape, ...Object.values(shape.pathsByProp?.map ?? {})];
        if (geometries.some(geometry => !!geometry.parentViewport !== !!shape.parentViewport))
          errors.push(`${contract.id}: ${name}: filled-path-variant-viewport-incomplete`);
        for (const geometry of geometries) for (const path of geometry.paths ?? []) {
          const issue = filledPathIssue(path.data);
          if (issue) errors.push(`${contract.id}: ${name}: ${issue}`);
        }
        const by = shape.pathsByProp;
        if (by) {
          const prop = contract.props.find((p) => p.name === by.prop);
          const values = prop?.type === 'boolean' ? ['false', 'true']
            : prop && typeof prop.type === 'object' && 'enum' in prop.type ? prop.type.enum : undefined;
          if (!values)
            errors.push(`${contract.id}: ${name}: filled-path-axis-must-be-enum-or-boolean`);
          else if (Object.keys(by.map).length !== values.length || values.some((value) => !Object.hasOwn(by.map, value)))
            errors.push(`${contract.id}: ${name}: filled-path-axis-coverage`);
        }
      } else if (shape.paths || shape.pathsByProp || shape.parentViewport) errors.push(`${contract.id}: ${name}: filled-path-on-non-path-shape`);
      if (part.shape.sides !== undefined && part.shape.kind !== 'polygon') {
        errors.push(`${contract.id}: part "${name}" shape kind "${part.shape.kind}" cannot declare sides — side count is polygon vocabulary`);
      }
      if(shape.arcByCombination) {
        const table=shape.arcByCombination, seen=new Set<string>();
        const domains=table.props.map(name=>{
          const prop=contract.props.find(p=>p.name===name);
          return prop?.type==='boolean'?['false','true']:prop&&typeof prop.type==='object'&&'enum' in prop.type?prop.type.enum:undefined;
        });
        const maps=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...Object.values(part.declaredStates??{}),...(part.stylesWhen??[]).map(r=>r.styles),
          ...tokensByPropEntries(part).flatMap(r=>Object.values(r.map)),...(part.statesByProp??[]).flatMap(r=>Object.values(r.map)),
          ...(part.literalsByProp??[]).flatMap(r=>Object.values(r.map)),...literalsByCombinationRecords(part)];
        const stroked = !!shape.arc?.cap;
        if(shape.kind!=='ellipse'||!shape.arc||(!stroked && (shape.arc.innerRadius<=0||shape.arc.innerRadius>=1))||part.mask||part.parts||part.text||part.content||part.slot||part.component||
          table.rows.some(row=>Boolean(row.arc.cap)!==stroked)||
          maps.some(m=>Object.keys(m??{}).some(k=>(stroked?/^(mask|clip-path)/:/^(border|mask|clip-path)/).test(k))))
          errors.push(`${contract.id}: ${name}: filled-ellipse-composition-unqualified`);
        if(new Set(table.props).size!==table.props.length||domains.some(d=>!d))errors.push(`${contract.id}: ${name}: filled-ellipse-axis-invalid`);
        for(const row of table.rows){
          const key=JSON.stringify(row.values);
          if(row.values.length!==table.props.length||row.values.some((v,i)=>!domains[i]?.includes(v))||seen.has(key))
            errors.push(`${contract.id}: ${name}: filled-ellipse-tuple-invalid`);
          seen.add(key);
        }
        if(domains.every(Boolean)&&seen.size!==domains.reduce((n,d)=>n*d!.length,1))errors.push(`${contract.id}: ${name}: filled-ellipse-coverage-incomplete`);
      }
      if(part.shape.arc?.cap) {
        const arc=part.shape.arc;
        const maps=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...(part.stylesWhen??[]).map(r=>r.styles),...(part.literalsByProp??[]).flatMap(r=>Object.values(r.map))];
        if(part===contract.anatomy.root || part.shape.kind!=='ellipse' || arc.innerRadius!==1 || arc.end<=arc.start || arc.end-arc.start>=Math.PI*2 ||
          part.parts || part.slot || part.component || part.content || part.text || part.animation || part.mask || part.strokesIncludedInLayout===false ||
          !maps.some(m=>m?.['border-width']) || !maps.some(m=>m?.['border-color']) ||
          maps.some(m=>Object.keys(m??{}).some(k=>/^(background|padding|box-shadow|filter|mask|clip-path|outline|border-(top|bottom|left|right)|animation)/.test(k))))
          errors.push(`${contract.id}: ${name}: ellipse-arc-cap-composition-unqualified`);
      }
      if (part.shape.arc?.align && !part.shape.arc.cap) errors.push(`${contract.id}: ${name}: ellipse-stroke-align-needs-cap`);
      if (part.shape.arc !== undefined && part.shape.kind !== 'ellipse') {
        errors.push(`${contract.id}: part "${name}" shape kind "${part.shape.kind}" cannot declare arc — sweep is ellipse vocabulary`);
      }
    }
    // v12 repeat (P9): the item template must be mechanically renderable on
    // every surface — a component-ref template, an arrayOf prop to map, and
    // fields that map BY NAME onto the child contract's props with matching
    // scalar types. Everything else refuses by name.
    if (part.repeat) {
      if (!part.component) {
        errors.push(`${contract.id}: part "${name}" declares repeat but no component — the item template is a component ref (v12; text/frame templates have no vocabulary)`);
      }
      for (const [field, present] of Object.entries({
        slot: part.slot, content: part.content, text: part.text,
        meter: part.meter, icon: part.icon, shape: part.shape, parts: part.parts,
      })) {
        if (present !== undefined) {
          errors.push(`${contract.id}: part "${name}" is a repeat template — it cannot also carry "${field}"`);
        }
      }
      const rp = contract.props.find((pr) => pr.name === part.repeat!.itemsProp);
      if (!rp) {
        errors.push(`${contract.id}: part "${name}" repeat references unknown prop "${part.repeat.itemsProp}"`);
      } else if (!isArrayType(rp)) {
        errors.push(`${contract.id}: part "${name}" repeat prop "${part.repeat.itemsProp}" must be an arrayOf prop`);
      } else {
        const dep = part.component ? byId.get(part.component.id) : undefined;
        const keyField = part.repeat.keyField;
        if (keyField !== undefined) {
          if (rp.type.arrayOf[keyField] !== 'text') {
            errors.push(`${contract.id}: part "${name}" repeat-key-field-invalid: "${keyField}" must name a text field of "${rp.name}"`);
          }
          const keys = new Set<string>();
          for (const [i, rec] of part.repeat.sample.entries()) {
            const key = rec[keyField];
            if (!Object.prototype.hasOwnProperty.call(rec, keyField) || typeof key !== 'string' || key.length === 0) {
              errors.push(`${contract.id}: part "${name}" repeat-key-invalid: sample[${i}].${keyField} must be a nonempty string`);
            } else if (keys.has(key)) {
              errors.push(`${contract.id}: part "${name}" repeat-key-duplicate: sample[${i}].${keyField}`);
            } else keys.add(key);
          }
        }
        for (const [field, ftype] of Object.entries(rp.type.arrayOf)) {
          if (field === keyField) continue;
          if (part.component?.props && field in part.component.props) {
            errors.push(`${contract.id}: part "${name}" repeat field "${field}" collides with a fixed component prop — a field is per-item, a fixed prop is constant`);
          }
          if (!dep) continue; // missing child contract already refused above
          const depProp = dep.props.find((dp) => dp.name === field);
          if (!depProp) {
            errors.push(`${contract.id}: part "${name}" repeat field "${field}" names no ${dep.id} prop`);
          } else if (typeof ftype === 'object'
            ? !isEnum(depProp) || !ftype.enum.every(value => (depProp.type as { enum: string[] }).enum.includes(value))
            : depProp.type !== ftype) {
            errors.push(
              `${contract.id}: part "${name}" repeat field "${field}" (${typeof ftype === 'object' ? JSON.stringify(ftype) : ftype}) does not match ${dep.id} prop "${field}" (${typeof depProp.type === 'object' ? JSON.stringify(depProp.type) : depProp.type}) — repeat fields must match the child scalar type or name a subset of its enum`,
            );
          }
        }
        for (const [i, rec] of part.repeat.sample.entries()) {
          for (const [key, value] of Object.entries(rec)) {
            const ftype = rp.type.arrayOf[key];
            if (ftype === undefined) {
              errors.push(`${contract.id}: part "${name}" repeat sample[${i}] key "${key}" is not a field of "${part.repeat.itemsProp}"`);
            } else if (typeof ftype === 'object' && (typeof value !== 'string' || !ftype.enum.includes(value))) {
              errors.push(`${contract.id}: part "${name}" repeat sample[${i}].${key} is outside its declared enum`);
            } else if ((ftype === 'boolean') !== (typeof value === 'boolean') || (ftype === 'number') !== (typeof value === 'number')) {
              errors.push(`${contract.id}: part "${name}" repeat sample[${i}].${key} is a ${typeof value} but the field is ${ftype}`);
            }
          }
        }
      }
    }
    if (part.visibleWhen) {
      const vwProp = contract.props.find((pr) => pr.name === part.visibleWhen!.prop);
      if (!vwProp) {
        errors.push(`${contract.id}: part "${name}" visibleWhen references unknown prop "${part.visibleWhen.prop}"`);
      } else if (typeof part.visibleWhen.equals === 'boolean') {
        if (vwProp.type !== 'boolean') errors.push(`${contract.id}: part "${name}" boolean visibility equality requires a boolean prop`);
      } else if (part.visibleWhen.equals !== undefined) {
        // Single value or value-subset array — every named value must be a
        // member of the prop's enum.
        const eqs = Array.isArray(part.visibleWhen.equals) ? part.visibleWhen.equals : [part.visibleWhen.equals];
        const enumValues = typeof vwProp.type === 'object' && 'enum' in vwProp.type ? vwProp.type.enum : [];
        for (const eq of eqs) {
          if (!enumValues.includes(eq)) {
            errors.push(`${contract.id}: part "${name}" visibleWhen.equals "${eq}" is not a value of prop "${part.visibleWhen.prop}"`);
          }
        }
      }
    }
    if (part.textByProp) {
      const tbProp = contract.props.find((pr) => pr.name === part.textByProp!.prop);
      if (part.text === undefined) {
        errors.push(`${contract.id}: part "${name}" textByProp requires a base \`text\``);
      }
      if (!tbProp) {
        errors.push(`${contract.id}: part "${name}" textByProp references unknown prop "${part.textByProp.prop}"`);
      } else {
        // Native text changes are compiled into variants. A Figma BOOLEAN
        // property controls visibility, not a literal text node's characters.
        if (tbProp.type === 'boolean' && tbProp.bindings.figma.kind !== 'VARIANT') {
          errors.push(`${contract.id}: part "${name}" Boolean textByProp requires a VARIANT-bound prop`);
        }
        const tbEnum = tbProp.type === 'boolean' ? ['false', 'true'] :
          typeof tbProp.type === 'object' && 'enum' in tbProp.type ? tbProp.type.enum : [];
        for (const key of Object.keys(part.textByProp.map)) {
          if (!tbEnum.includes(key)) {
            errors.push(`${contract.id}: part "${name}" textByProp map key "${key}" is not a value of prop "${part.textByProp.prop}"`);
          }
        }
      }
    }
    if (part.icon) {
      const ref = part.icon.asset.match(/^\{([a-z][\w-]*)\}$/);
      const assets = ref
        ? (() => {
            const p = contract.props.find((pr) => pr.name === ref[1]);
            return p && typeof p.type === 'object' && 'enum' in p.type ? p.type.enum : [];
          })()
        : [part.icon.asset];
      for (const asset of assets) {
        if (!iconAssets.has(asset)) {
          errors.push(`${contract.id}: part "${name}" needs icon asset "assets/icons/${asset}.svg" which does not exist`);
        }
      }
    }
    for (const value of Object.values(part.attrs ?? {})) {
      const ref = value.match(/^\{([a-z][\w-]*)\}$/);
      if (ref && !contract.props.some((pr) => pr.name === ref[1])) {
        errors.push(`${contract.id}: part "${name}" attrs references unknown prop "${ref[1]}"`);
      }
    }
  }
  // Multi-root: an anatomy is ≥1 top-level root. A single-root contract's one
  // entry is named "root"; a captured composite (Modal = {dialog, backdrop})
  // carries several. Each root's subtree is validated by the SAME rules above
  // (this walk already visits every root via walkAnatomy). Only an EMPTY
  // anatomy is refused. (A single-root `{root}` still validates exactly as
  // before: it has one top-level entry, so this passes identically.)
  if (topRoots(contract).length === 0) {
    errors.push(`${contract.id}: anatomy must have at least one top-level (root) part`);
  }

  // Identity + consistency gates (added after an adversarial refusal sweep
  // found these invalid states passing silently — C2 means NAMED refusal).
  if (!/^[A-Z][A-Za-z0-9]*$/.test(contract.name)) {
    errors.push(`${contract.id}: contract name "${contract.name}" must be PascalCase — it becomes the exported component and its file names`);
  }
  const seenPropNames = new Set<string>();
  const seenFigmaProps = new Set<string>();
  // Duplicate CODE bindings are the classic git-auto-merge artifact: two
  // branches each add a prop, the JSON merges cleanly, Zod accepts it, and
  // the generator would emit a duplicate interface member + duplicate
  // destructuring binding — syntactically broken output with exit 0
  // (red-team finding). Slot names and event props share the same code
  // namespace, so the uniqueness gate covers all three.
  const seenCodeNames = new Set<string>(
    walkAnatomy(contract).filter((w) => w.part.slot).map((w) => w.part.slot!.name),
  );
  for (const p of contract.props) {
    if (seenPropNames.has(p.name)) {
      errors.push(`${contract.id}: duplicate prop name "${p.name}"`);
    }
    seenPropNames.add(p.name);
    const codeName = p.bindings.code.prop;
    if (codeName !== 'children' && seenCodeNames.has(codeName)) {
      errors.push(`${contract.id}: duplicate code binding "${codeName}" — two props/slots/events share one code name (check for a bad merge)`);
    }
    seenCodeNames.add(codeName);
    if (!/^[a-z][A-Za-z0-9]*$/.test(p.bindings.code.prop)) {
      errors.push(`${contract.id}: prop "${p.name}" code binding "${p.bindings.code.prop}" is not a legal camelCase identifier`);
    }
    const figProp = p.bindings.figma.property;
    if (figProp !== undefined) {
      if (seenFigmaProps.has(figProp)) {
        errors.push(`${contract.id}: two props bind the same design property "${figProp}" — the canvas cannot host both`);
      }
      seenFigmaProps.add(figProp);
    }
    // type/default consistency
    if (p.default !== undefined) {
      if (isEnum(p) && (typeof p.default !== 'string' || !p.type.enum.includes(p.default))) {
        errors.push(`${contract.id}: prop "${p.name}" default ${JSON.stringify(p.default)} is not one of its enum values [${p.type.enum.join(', ')}]`);
      }
      if (p.type === 'boolean' && typeof p.default !== 'boolean') {
        errors.push(`${contract.id}: boolean prop "${p.name}" default must be a boolean (got ${JSON.stringify(p.default)})`);
      }
      if (p.type === 'number' && typeof p.default !== 'number') {
        errors.push(`${contract.id}: number prop "${p.name}" default must be a number (got ${JSON.stringify(p.default)})`);
      }
      if (p.type === 'text' && typeof p.default !== 'string') {
        errors.push(`${contract.id}: text prop "${p.name}" default must be a string (got ${JSON.stringify(p.default)})`);
      }
    }
    // v7 arrayOf: structured props are code-only — the pairing with figma
    // kind "NONE" is enforced BOTH ways so a scalar prop can never silently
    // vanish from the canvas and a structured prop can never pretend to
    // manifest there.
    if (isArrayType(p)) {
      if (p.bindings.figma.kind !== 'NONE') {
        errors.push(`${contract.id}: arrayOf prop "${p.name}" must bind figma kind "NONE" — structured props are code-only by declared fidelity limit`);
      }
      if (p.default !== undefined) {
        errors.push(`${contract.id}: arrayOf prop "${p.name}" cannot declare a default — it renders as an optional array in code`);
      }
      if (Object.keys(p.type.arrayOf).length === 0) {
        errors.push(`${contract.id}: arrayOf prop "${p.name}" must declare at least one field`);
      }
    } else if (p.bindings.figma.kind === 'NONE' && walkAnatomy(contract).some(w=>w.part.textAppearanceOverride?.prop===p.name || w.part.imageOverride?.prop===p.name || w.part.textColorOverrideProp===p.name || w.part.shapeFillOverrideProp===p.name || w.part.vectorStrokeOverride?.prop===p.name || p.type === 'boolean' && w.part.visibilityOverrideProp===p.name) || p.bindings.figma.kind === 'NONE' && scalarTextSizeInput(contract,p.name)) {
      // Explicit child-owned node control; no shared native component property.
    } else if (p.bindings.figma.kind === 'NONE' && p.type !== 'text') {
      errors.push(`${contract.id}: prop "${p.name}" binds figma kind "NONE" but is neither an arrayOf prop nor a text prop — every other scalar prop has a canvas manifestation`);
    } else if (p.bindings.figma.kind === 'NONE' && typeof p.default !== 'string') {
      // ROUND 3 — the SECOND legitimate canvas-less scalar, found in the
      // field: a text prop promoted from a raw per-instance CHARACTER
      // override (Untitled UI's Tooltip and Avatar expose no TEXT component
      // property, yet hosts retype their labels). The canvas carries such a
      // label as an instance override, which the contract vocabulary does
      // not model — so the prop is code-only BY DECLARATION, and the canvas
      // emitter ledgers every host value it therefore cannot wire. The one
      // hard requirement is a default: it is what the canvas actually draws,
      // and without it the canvas would render the component NAME.
      errors.push(`${contract.id}: text prop "${p.name}" binds figma kind "NONE" (code-only) but declares no string default — the default IS what the canvas draws for it`);
    }
    // Required text props need a default: it is the canvas TEXT property's
    // default value AND the sample every generated story/matrix cell uses.
    if (p.type === 'text' && p.required && typeof p.default !== 'string') {
      errors.push(`${contract.id}: required text prop "${p.name}" must declare a string default (canvas default + story sample) — add "default": "<sample text>" to the "${p.name}" prop in the seed contract`);
    }
    // The figma values map, when present, must cover the enum exactly.
    if (isEnum(p) && p.bindings.figma.values) {
      const mapKeys = Object.keys(p.bindings.figma.values);
      for (const v of p.type.enum) {
        if (!mapKeys.includes(v)) {
          errors.push(`${contract.id}: prop "${p.name}" figma values map is missing enum value "${v}"`);
        }
      }
      for (const k of mapKeys) {
        if (!p.type.enum.includes(k)) {
          errors.push(`${contract.id}: prop "${p.name}" figma values map has key "${k}" which is not an enum value`);
        }
      }
    }
  }
  // Token refs must be well-formed {path} or {path.{prop}.path} shapes —
  // a malformed ref must be refused by NAME, not crash downstream.
  const TOKEN_REF = /^\{[^{}]*(\{[a-z][\w-]*\}[^{}]*)*\}$/;
  for (const { name, part } of walkAnatomy(contract)) {
    for (const [cssProp, ref] of Object.entries(part.tokens ?? {})) {
      if (!TOKEN_REF.test(ref) || ref === '{}') {
        errors.push(`${contract.id}: part "${name}" token "${cssProp}" ref ${JSON.stringify(ref)} is malformed — expected "{token.path}" with optional "{prop}" placeholders`);
      }
    }
  }

  // v6 events: the declared interaction surface must be mechanically checkable.
  const partByName = new Map(walkAnatomy(contract).map((w) => [w.name, w.part]));
  const seenEventProps = new Set<string>();
  for (const ev of contract.events ?? []) {
    const codeProp = ev.bindings.code.prop;
    if (seenEventProps.has(codeProp)) {
      errors.push(`${contract.id}: duplicate event code prop "${codeProp}"`);
    }
    seenEventProps.add(codeProp);
    if (contract.props.some((p) => p.bindings.code.prop === codeProp) || walkAnatomy(contract).some((w) => w.part.slot?.name === codeProp)) {
      errors.push(`${contract.id}: event "${ev.name}" code prop "${codeProp}" collides with a data prop or slot`);
    }
    const trigger = partByName.get(ev.trigger);
    if (!trigger) {
      errors.push(`${contract.id}: event "${ev.name}" trigger references unknown part "${ev.trigger}"`);
    } else if (!topRootNames(contract).has(ev.trigger) && trigger.element !== 'button' && !isNativeCheckablePart(trigger)) {
      // Interactivity must be honest: a clickable part is a <button> — or a
      // native checkable input (input[type=checkbox|radio]) — so keyboard
      // activation comes from the platform, not a bolted-on handler.
      errors.push(
        `${contract.id}: event "${ev.name}" trigger part "${ev.trigger}" must have element "button" or be a native checkable input (input[type=checkbox|radio]) (got "${trigger.element ?? 'div'}")`,
      );
    }
    if (ev.toggles) {
      const prop = contract.props.find((p) => p.name === ev.toggles!.prop);
      if (!prop) {
        errors.push(`${contract.id}: event "${ev.name}" toggles unknown prop "${ev.toggles.prop}"`);
      } else if (!(typeof prop.type === 'object' && 'enum' in prop.type)) {
        errors.push(`${contract.id}: event "${ev.name}" toggles non-enum prop "${ev.toggles.prop}"`);
      } else {
        for (const v of ev.toggles.between) {
          if (!prop.type.enum.includes(v)) {
            errors.push(
              `${contract.id}: event "${ev.name}" toggles between "${v}" which is not a value of "${ev.toggles.prop}"`,
            );
          }
        }
      }
    }
  }

  // bindings.figma.statePreviews (v8; spelled figmaStatePreviews until v17):
  // canvas-only state previews must be honest —
  // a preview variant that renders identically to Default is kit noise, so
  // the opt-in is refused by name unless every declared state carries root
  // token overrides; and the multiplied axis must be unambiguous.
  // A fixture built by hand (the check scripts do this to exercise one
  // refusal) may carry no `bindings` block at all; the v16 spelling lived at
  // the top level and tolerated absence. Read optionally so the refusal the
  // caller is testing for is the one reported, never a TypeError.
  if (contract.bindings?.figma?.statePreviews) {
    if (contract.bindings.figma.representation === 'native') {
      errors.push(
        `${contract.id}: bindings.figma.statePreviews requires a generated Figma component — bindings.figma.representation "native" declares there is none`,
      );
    }
    if (contract.states.length === 0) {
      errors.push(
        `${contract.id}: bindings.figma.statePreviews is set but the contract declares no interaction states — nothing to preview`,
      );
    }
    for (const state of contract.states) {
      // A state override may sit on ANY top-level root (single-root: the sole
      // "root"; multi-root: e.g. dialog/backdrop) …
      const rootCarries = topRoots(contract).some(
        ([, rp]) => Object.keys(rp.states?.[state] ?? {}).length > 0,
      );
      // v13: … or a state carried ONLY by part-level overrides (path.length >
      // 1) still previews — the compile applies part states inside the
      // State-axis variants.
      const partCarries = walkAnatomy(contract).some(
        (w) => w.path.length > 1 && Object.keys(w.part.states?.[state] ?? {}).length > 0,
      );
      // v17: … or ONLY by per-enum-value bindings. A state whose every channel
      // is a function of a variant axis carries in `statesByProp` and nowhere
      // else, and it very much does not render identically to Default — that
      // is Eventz's Button hover exactly. Reading only `states` here would
      // call the newly-carried plane "kit noise" and refuse the contract.
      const byPropCarries = walkAnatomy(contract).some((w) =>
        (w.part.statesByProp ?? []).some((e) => e.state === state && Object.keys(e.map).length > 0),
      );
      const presenceCarries=walkAnatomy(contract).some(({part})=>part.presenceByState?.rows.some(row=>row.state===state&&part.presenceByState!.rows.some(rest=>rest.state==='default'&&JSON.stringify(rest.values)===JSON.stringify(row.values)&&rest.present!==row.present)));
      if (!rootCarries && !partCarries && !byPropCarries && !presenceCarries) {
        errors.push(
          `${contract.id}: bindings.figma.statePreviews — state "${state}" declares no token overrides on anatomy.root.states (or any part's states), so its preview variant would render identically to Default`,
        );
      }
    }
    const substProps = statePreviewSubstProps(contract);
    if (substProps.length > 1) {
      errors.push(
        `${contract.id}: bindings.figma.statePreviews — state overrides substitute ${substProps.length} enum props (${substProps.join(', ')}); previews multiply exactly ONE primary axis`,
      );
    }
    if (contract.props.some((p) => p.bindings.figma.property === STATE_PREVIEW_PROPERTY)) {
      errors.push(
        `${contract.id}: bindings.figma.statePreviews reserves the design property "${STATE_PREVIEW_PROPERTY}" for the preview axis, but a prop already binds it`,
      );
    }
  }

  // bindings.code.statePreviews (docs/23 §D.164): the code twin of the canvas
  // opt-in. The input renders one declared pseudo-class state on the root, so
  // it needs a single root, a previewable declared state, and a free name.
  if (contract.bindings?.code?.statePreviews) {
    if (isMultiRoot(contract))
      errors.push(`${contract.id}: bindings.code.statePreviews needs a single-root contract — a multi-root component has no one element to carry the preview`);
    if (!contract.states.some((state) => (CODE_STATE_PREVIEWS as readonly string[]).includes(state)))
      errors.push(`${contract.id}: bindings.code.statePreviews is set but the contract declares none of ${CODE_STATE_PREVIEWS.join(', ')} — nothing to preview`);
    if (contractApiNames(contract).includes('statePreview'))
      errors.push(`${contract.id}: bindings.code.statePreviews reserves the code prop "statePreview" for the preview input, but the contract already uses that name`);
  }

  // bindings.figma.absentVariants: the declared undrawn combinations. Every
  // refusal is named by the shared reader (schema: absentVariantIssues) so
  // the writer and the proposer hold the list to the same rules.
  for (const issue of absentVariantIssues(contract)) errors.push(`${contract.id}: ${issue}`);
  for (const issue of drawnVariantIssues(contract)) errors.push(`${contract.id}: ${issue}`);
  // The positive declaration has different code semantics from absences.
  // Keep every existing surface closed until it enforces that domain; merely
  // parsing the new schema cannot license rendering undrawn combinations.
  if (contract.bindings?.figma?.drawnVariants !== undefined &&
      ((surface?.drawnVariants !== 'react-runtime' && surface?.drawnVariants !== 'figma-domain') || contract.bindings.code.runtime !== undefined)) {
    errors.push(`${contract.id}: drawn-variants-surfaces-unqualified: positive tuple domains require runtime and canvas enforcement before emission`);
  }

  // v7 elementByProp: the dynamic-tag lookup must be total and honest —
  // the prop must be a declared enum, the map must cover every value, and
  // every mapped element must be in the generator's element vocabulary
  // (an unknown element would emit JSX that silently isn't HTML).
  const ebp = contract.semantics.elementByProp;
  if (ebp) {
    const prop = contract.props.find((p) => p.name === ebp.prop);
    if (!prop) {
      errors.push(`${contract.id}: semantics.elementByProp references unknown prop "${ebp.prop}"`);
    } else if (!isEnum(prop)) {
      errors.push(`${contract.id}: semantics.elementByProp prop "${ebp.prop}" must be an enum prop`);
    } else {
      for (const v of prop.type.enum) {
        if (!(v in ebp.map)) {
          errors.push(`${contract.id}: semantics.elementByProp map is missing enum value "${v}"`);
        }
      }
      for (const [k, el] of Object.entries(ebp.map)) {
        if (!prop.type.enum.includes(k)) {
          errors.push(`${contract.id}: semantics.elementByProp map key "${k}" is not a value of prop "${ebp.prop}"`);
        }
        if (!(el in ELEMENT_META)) {
          errors.push(`${contract.id}: semantics.elementByProp maps "${k}" to unknown element "${el}" — must be one of the element vocabulary`);
        }
      }
    }
  }

  // VOID-ELEMENT MOUNT GUARD (Eventz field case — the emit-side half of the
  // #48 wrong-element-mount class): HTML void elements cannot have children,
  // and React refuses them at MOUNT, at RUNTIME — so a contract that mounts
  // anatomy children inside a void element ships code that renders NOTHING
  // and no build step ever says why (Eventz Atoms/Checkbox + Atoms/Input:
  // element "input" over drawn children, 10 fidelity rows painted nothing).
  // Refused BY NAME here, on every surface (react/html/react-inline/
  // figma-script all validate through this function). A void element with NO
  // mounted children stays legal — ds.divider's <hr> exactly.
  {
    /** What the emitters would mount INSIDE this part's element, or null. */
    const mountedChildren = (part: Part): string | null => {
      const n = Object.keys(part.parts ?? {}).length;
      if (n > 0) return `${n} child part(s)`;
      if (part.slot) return `a slot ("${part.slot.name}")`;
      if (part.content) return `bound text content (prop "${part.content.prop}")`;
      if (part.text !== undefined) return 'static text';
      if (part.icon) return 'an icon glyph';
      return null;
    };
    const refuseVoid = (site: string, el: string, what: string) => {
      errors.push(
        `${contract.id}: ${site} mounts ${what}, but children cannot mount inside void element <${el}> — React refuses it at runtime and the component renders NOTHING. Re-root the part (host the children on a container element — div/span/label per context — and mount the <${el}> control as a child part) or wrap the control`,
      );
    };
    const refuseTextareaChildren = (site: string, part: Part) => {
      if (Object.keys(part.parts ?? {}).length || part.slot || part.icon)
        errors.push(`${contract.id}: ${site} cannot mount element children inside <textarea>; preserve labels and helper content in a container and author the native control separately`);
    };
    if (!isMultiRoot(contract)) {
      // Single-root: the root part's children (or the `{children}`
      // passthrough a children-bound text prop ALWAYS fills) mount inside
      // semantics.element and every elementByProp value.
      const rootPart = contract.anatomy.root;
      const what =
        rootPart === undefined
          ? null
          : (mountedChildren(rootPart) ??
            (textProps(contract).some((p) => p.bindings.code.prop === 'children')
              ? 'the children-bound text prop'
              : null));
      if (what) {
        for (const el of new Set(rootElementsOf(contract))) {
          if (VOID_ELEMENTS.has(el)) refuseVoid(`anatomy.root (semantics.element "${el}")`, el, what);
          if (el === 'textarea' && rootPart) refuseTextareaChildren('anatomy.root', rootPart);
        }
      }
    }
    // Every part carrying an explicit void element (multi-root top roots
    // included — they render as part.element ?? 'div').
    for (const { name, part, path: p } of walkAnatomy(contract)) {
      if (!isMultiRoot(contract) && p.length === 1 && name === 'root') continue; // handled above
      const el = part.element;
      if (el === 'textarea') refuseTextareaChildren(`part "${name}"`, part);
      if (!el || !VOID_ELEMENTS.has(el)) continue;
      const what = mountedChildren(part);
      if (what) refuseVoid(`part "${name}" (element "${el}")`, el, what);
    }
  }

  // v11 SEMANTIC LINT: a role claim that RE-CREATES a native control (see
  // NATIVE_ROLE_HOSTS) refuses BY NAME on a non-native element — unless the
  // contract declares the exception, whose one-sentence reason renders on
  // the spec sheet. This gate exists because a shipped catalog contract
  // (ds.checkbox v1.1.0) emitted <button role="checkbox"> where a native
  // <input type="checkbox"> belongs; the mistake must be impossible to
  // reintroduce silently. Every surface enforces it: react/html/react-inline
  // /figma-script all call validateContract, as do the census and the
  // playground referee.
  {
    /** True when the claim is a violation the exception would cover. */
    const violates = (role: string | undefined, element: string): boolean => {
      if (!role) return false;
      const entry = NATIVE_ROLE_HOSTS[role];
      return Boolean(entry && !entry.hosts.includes(element));
    };
    const declared = (exception: string | undefined) =>
      typeof exception === 'string' && exception.trim().length > 0;
    const refuse = (role: string, element: string, site: string, field: string) => {
      const entry = NATIVE_ROLE_HOSTS[role]!;
      errors.push(
        `${contract.id}: ${site} claims role "${role}" on element "${element}" — native ${entry.native} exists; use it or declare the exception (${field}: "<one-sentence reason>")`,
      );
    };

    // Root-level claims: semantics.role, roleByProp values, and the root
    // part's attrs.role — all covered by semantics.roleException.
    const rootEl = contract.semantics.element;
    const rootClaims: Array<{ role: string; site: string }> = [];
    if (violates(contract.semantics.role, rootEl)) {
      rootClaims.push({ role: contract.semantics.role!, site: 'semantics.role' });
    }
    for (const [k, role] of Object.entries(contract.semantics.roleByProp?.map ?? {})) {
      if (violates(role, rootEl)) rootClaims.push({ role, site: `semantics.roleByProp["${k}"]` });
    }
    // attrs.role on EACH top-level root (single-root: the sole "root", site
    // "anatomy.root attrs.role" — byte-identical; multi-root: one claim per
    // root, site "anatomy.<name> attrs.role").
    for (const [rname, rpart] of topRoots(contract)) {
      const rAttrsRole = rpart.attrs?.role;
      if (violates(rAttrsRole, rootEl)) {
        rootClaims.push({ role: rAttrsRole!, site: `anatomy.${rname} attrs.role` });
      }
    }
    if (!declared(contract.semantics.roleException)) {
      for (const c of rootClaims) refuse(c.role, rootEl, c.site, 'semantics.roleException');
    } else if (rootClaims.length === 0) {
      errors.push(
        `${contract.id}: semantics.roleException is declared but no root-level role claim needs it — exceptions never ride along silently`,
      );
    }

    // Part-level claims: attrs.role on non-root parts, covered by the
    // part's own roleException. Element default mirrors the emitters:
    // span for content/text leaves, div otherwise.
    for (const { name, part, path: p } of walkAnatomy(contract)) {
      if (p.length === 1) continue; // top-level roots handled above
      const el = part.element ?? (part.content || part.text !== undefined ? 'span' : 'div');
      const partRole = part.attrs?.role;
      const isViolation = violates(partRole, el);
      if (isViolation && !declared(part.roleException)) {
        refuse(partRole!, el, `part "${name}"`, `roleException`);
      } else if (!isViolation && declared(part.roleException)) {
        errors.push(
          `${contract.id}: part "${name}" declares roleException but claims no role that needs it — exceptions never ride along silently`,
        );
      }
    }
  }

  // ONE root role claim. `anatomy.root.attrs.role` and `semantics.role` are
  // the same fact spelled twice; every code emitter (react / react-inline /
  // web-components / html) renders the attrs spelling and skips the
  // semantics default when both are present — so an EQUAL pair emits once,
  // and a DIFFERING pair is refused here by name rather than letting an
  // emitter pick one silently. A static attrs.role against a dynamic
  // roleByProp can never agree, so that pair is always refused.
  {
    const attrsRole = contract.anatomy.root?.attrs?.role;
    if (attrsRole !== undefined) {
      if (contract.semantics.roleByProp) {
        errors.push(
          `${contract.id}: anatomy.root.attrs.role "${attrsRole}" conflicts with semantics.roleByProp (a static role cannot agree with a per-prop role) — keep one`,
        );
      } else if (contract.semantics.role !== undefined && contract.semantics.role !== attrsRole) {
        errors.push(
          `${contract.id}: anatomy.root.attrs.role "${attrsRole}" conflicts with semantics.role "${contract.semantics.role}" — the root has one role; keep one spelling`,
        );
      }
    }
  }
}
