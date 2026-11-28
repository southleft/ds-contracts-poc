import { contractApiNames } from '../packages/core/src/prop-collision.js';
import { isNativeCheckablePart, walkAnatomy, pascal, type Contract, type ContractEvent } from '../scripts/contract-schema.js';
import { codeValueLiteral, codeValueUnion } from './code-values.js';

function payloadProp(contract: Contract, event: ContractEvent) {
  if (event.bindings.code.argument !== 'next-value') return undefined;
  const prop = contract.props.find(p => p.name === event.toggles?.prop);
  const values = prop && typeof prop.type === 'object' && 'enum' in prop.type ? prop.type.enum : undefined;
  if (!event.toggles || !prop || !values ||
      event.toggles.between[0] === event.toggles.between[1] ||
      event.toggles.between.some(value => !values.includes(value)))
    throw Error(`REACT_EVENT_NEXT_VALUE_INVALID:${event.name}`);
  return prop;
}

/** The contract's internal axis keys never leak into a typed public callback. */
export function reactEventCallbackType(contract: Contract, event: ContractEvent): string {
  const prop = payloadProp(contract, event);
  return prop ? `(value: ${codeValueUnion(prop)}) => void` : '() => void';
}

export function reactEventCallbackCall(contract: Contract, event: ContractEvent): string {
  const prop = payloadProp(contract, event);
  if (!prop) return `${event.bindings.code.prop}?.();`;
  const [off, on] = event.toggles!.between;
  return `${event.bindings.code.prop}?.(${prop.bindings.code.prop} === ${JSON.stringify(on)} ? ${codeValueLiteral(prop, off)} : ${codeValueLiteral(prop, on)});`;
}

/** Native activation clears indeterminate even when React skips a render.
 * Restore the controlled value before notifying a parent, which may replace it. */
export function reactNativeChangeHandler(contract: Contract, event: ContractEvent): {input: string; restore: string} {
  const empty = {input: '', restore: ''};
  const control = walkAnatomy(contract).find(w => w.path.length > 1 && w.name === event.trigger)?.part;
  const prop = contract.props.find(p => p.name === event.toggles?.prop);
  if (!control || !isNativeCheckablePart(control) || !event.toggles || !prop || typeof prop.type !== 'object' || !('enum' in prop.type)) return empty;
  const others = prop.type.enum.filter(value => !event.toggles!.between.includes(value));
  if (!others.length) return empty;
  const code = prop.bindings.code.prop;
  const names = new Set([...contractApiNames(contract), ...contract.props.flatMap(p => {
    const name = p.bindings.code.prop; return [name + 'Prop', name + 'Uncontrolled', 'set' + pascal(name) + 'Uncontrolled'];
  })]);
  let input = 'nativeEvent';
  while (names.has(input)) input += 'Event';
  return {input: input + ': { currentTarget: HTMLInputElement }',
    restore: 'if (' + code + 'Prop != null) ' + input + '.currentTarget.indeterminate = ' + others.map(value => code + ' === ' + JSON.stringify(value)).join(' || ') + ';'};
}
