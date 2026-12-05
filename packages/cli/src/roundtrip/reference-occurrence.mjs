// Exact committed export identity and literal inputs; this does not infer component ownership.
export function observeOccurrences(container, declarations, exportsByMember, query, onOwned = () => {}) {
  const fail = message => { throw Error('component-occurrence-' + message); };
  const keys = Object.keys(container).filter(key => key.startsWith('__reactContainer$'));
  if (keys.length !== 1) fail('root-unavailable');
  const current = container[keys[0]]?.stateNode?.current;
  if (!current) fail('committed-root-unavailable');
  const fibers = [], seen = new Set();
  const walk = first => { for (let f = first; f; f = f.sibling) {
    if (seen.has(f) || seen.size >= 20000) fail('tree-unbounded');
    seen.add(f); fibers.push(f); walk(f.child);
  } };
  walk(current.child);
  const tops = first => {
    const elements = [];
    const visit = (node, insideHost = false) => { for (let f = node; f; f = f.sibling) {
      if (f.tag === 4) fail('portal-unsupported');
      const host = typeof f.type === 'string' || f.tag === 6;
      if (host && !insideHost) elements.push(f.stateNode);
      visit(f.child, insideHost || host);
    } };
    visit(first); return elements;
  };
  const results = Object.create(null), used = new Set(), owned = new Set();
  for (const [part, declaration] of Object.entries(declarations)) {
    const Component = exportsByMember.get(declaration.member);
    if (typeof Component !== 'function' && !(Component && typeof Component === 'object' && [Symbol.for('react.forward_ref'), Symbol.for('react.memo')].includes(Component.$$typeof))) fail('unsupported-export');
    const nodes = [...query(declaration.selector)];
    if (nodes.length !== 1 || !container.contains(nodes[0])) fail('selector-ambiguous');
    const matches = fibers.filter(f => (f.type === Component || f.elementType === Component) && tops(f.child).includes(nodes[0]));
    if (matches.length !== 1 || used.has(matches[0])) fail('identity-ambiguous');
    const fiber = matches[0], elements = tops(fiber.child);
    if (elements.length !== 1 || elements[0] !== nodes[0]) fail('root-not-single-element');
    const observed = fiber.memoizedProps, expected = declaration.inputs;
    if(declaration.callerContext){let selected=current.child;for(const [depth,index]of declaration.callerContext.path.entries()){if(depth)selected=selected?.child;for(let i=0;i<index;i++)selected=selected?.sibling;}if(selected!==fiber)fail('caller-path-differ');}
    else if (!observed || Object.keys(observed).length !== Object.keys(expected).length ||
        Object.entries(observed).some(([key, value]) => !Object.hasOwn(expected, key) ||
          !['string', 'boolean'].includes(typeof value) || expected[key] !== value)) fail('props-differ');
    if ([...owned].some(node => node === nodes[0] || node.contains?.(nodes[0]) || nodes[0].contains?.(node))) fail('overlapping-dom-ownership');
    used.add(fiber); owned.add(nodes[0]); onOwned(part,fiber,nodes[0]); results[part] = { member: declaration.member, ...(declaration.callerContext?{callerContext:declaration.callerContext}:{inputs:{...observed}}) };
  }
  return results;
}
