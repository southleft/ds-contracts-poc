export async function readNative(context) {
  const { B, parent, board, collections, vars, components, tokenFor, paints, stable, hex, tokenValue, sourceTokens, instanceColor } = context;
  if (!board) return null;
  const set = components[B.root],
    variants = [];
  const single = parent.appearance?.axes?.length === 0 && parent.appearance.variants.length === 1;
  if (set.type !== (single ? 'COMPONENT' : 'COMPONENT_SET')) throw Error('native component shape changed');
  const roots = single ? [set] : set.children;
  const authored = context.authored;
  // Figma's convenience sizing getter reports FIXED for hidden fill children.
  const sizing = (n, axis) => !n.visible &&
    (n.parent?.layoutMode === axis && n.layoutGrow === 1 ||
      ['HORIZONTAL','VERTICAL'].includes(n.parent?.layoutMode) && n.parent.layoutMode !== axis && n.layoutAlign === 'STRETCH')
    ? 'fill' : (axis === 'HORIZONTAL' ? n.layoutSizingHorizontal : n.layoutSizingVertical).toLowerCase();
  const displayName = key => key.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '');
  const exact = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
  const semantics = JSON.parse(set.getSharedPluginData('ds_contracts', 'semantics') || '{}');
  if (authored || semantics && ['checkable','nativeButton','nativeOutline','nativeTextInput','nativeDisclosure'].some(k => Object.hasOwn(semantics, k))) {
    if (!authored || exact(semantics) !== exact(authored.semantics) || exact(JSON.parse(set.getSharedPluginData('ds_contracts', 'propNames') || '{}')) !== exact(authored.propNames))
      throw Error('authored behavior metadata changed');
    const definitions = Object.fromEntries(Object.entries(set.componentPropertyDefinitions).map(([key, d]) => [displayName(key), {
      type: d.type, defaultValue: d.defaultValue, ...(d.type === 'VARIANT' ? { variantOptions: [...d.variantOptions].sort() } : {}),
    }]));
    if (Object.keys(set.componentPropertyDefinitions).length !== Object.keys(definitions).length || exact(definitions) !== exact(authored.propertyDefinitions)) throw Error('authored behavior properties changed');
    if (exact(JSON.parse(set.getSharedPluginData('ds_contracts', 'statePreviewAxis') || 'null')) !== exact(authored.statePreviewAxis ?? null)) throw Error('authored state preview changed');
    for (const root of authored.semantics.checkable ? roots : []) {
      let host = root;
      for (const name of authored.semantics.checkable.path.slice(1, -1)) {
        const matches = host.children.filter(n => n.name === name);
        if (matches.length !== 1 || matches[0].type !== 'FRAME' || !matches[0].visible) throw Error('authored behavior host changed');
        host = matches[0];
      }
      if (host.children.some(n => n.name === authored.semantics.checkable.path.at(-1))) throw Error('authored behavior input name occupied');
    }
  }
  for (const root of roots) {
    const axes = JSON.parse(root.getSharedPluginData("ds_contracts_roundtrip_v1", "axes"));
    if (
      stable(single ? root.variantProperties ?? {} : root.variantProperties) !==
      stable(Object.fromEntries(Object.entries(axes).map(([k, v]) => [k, String(v)])))
    )
      throw Error("native variant properties changed");
    const outline = authored?.semantics.nativeOutline ? context.outline('read', root, null, context) : null;
    for (const child of root.findAll()) {
      if (child === outline?.node) continue;
      if (child.getSharedPluginData("ds_contracts_roundtrip_v1", "part")) continue;
      let p = child,
        owned = false;
      while (p && p !== root) {
        if (
          p.type === "INSTANCE" &&
          parent.instances[p.parent.getSharedPluginData("ds_contracts_roundtrip_v1", "part")]
        ) {
          owned = true;
          break;
        }
        p = p.parent;
      }
      if (!owned) throw Error("unmapped native child: " + child.name);
    }
    const parts = {},
      instances = {};
    for (const n of [root, ...root.findAll((n) => n.getSharedPluginData("ds_contracts_roundtrip_v1", "part") !== "")]) {
      const part = n.getSharedPluginData("ds_contracts_roundtrip_v1", "part");
      if (!part) throw Error("unmapped native part");
      if (
        n.rotation ||
        n.fills.length > 1 ||
        n.fills.some((p) => p.type !== "SOLID" || (p.opacity ?? 1) !== 1) ||
        n.strokes.length > 1 ||
        n.strokes.some((p) => p.type !== "SOLID" || (p.opacity ?? 1) !== 1) ||
        n.effects.length ||
        n.layoutPositioning === "ABSOLUTE"
      )
        throw Error("unsupported native effects or positioning: " + part);
      if (
        n.type !== "TEXT" &&
        (!["HORIZONTAL", "VERTICAL"].includes(n.layoutMode) ||
          n.layoutWrap === "WRAP" ||
          !["MIN", "CENTER"].includes(n.primaryAxisAlignItems) ||
          !["MIN", "CENTER"].includes(n.counterAxisAlignItems))
      )
        throw Error("unsupported native layout: " + part);
      const styles = {
          visible: n.visible,
          opacity: n.opacity,
          width: n.width,
          height: n.height,
          "width-sizing": sizing(n, 'HORIZONTAL'),
          "height-sizing": sizing(n, 'VERTICAL'),
        },
        tokens = {};
      if (n.type === "TEXT") {
        if (authored) {
          const name = parent.appearance.parts[part]?.binds?.text;
          const key = Object.keys(set.componentPropertyDefinitions).find(k => displayName(k) === name);
          if (name && (!key || n.componentPropertyReferences?.characters !== key)) throw Error('authored text binding changed: ' + part);
        }
        Object.assign(styles, {
          text: n.characters,
          "font-family": n.fontName.family,
          "font-style": n.fontName.style,
          "font-weight": n.fontWeight,
          "font-size": n.fontSize,
          "line-height": n.lineHeight.value,
          "letter-spacing": n.letterSpacing.value,
          color: hex(paints(n)[0].color),
          "text-align": n.textAlignHorizontal.toLowerCase(),
          "text-case": {
            ORIGINAL: "original",
            UPPER: "upper",
            LOWER: "lower",
            TITLE: "title",
          }[n.textCase],
          "text-decoration": n.textDecoration.toLowerCase(),
          positioning: "flow",
          "width-sizing": sizing(n, 'HORIZONTAL'),
          "height-sizing": sizing(n, 'VERTICAL'),
        });
        tokens.color = tokenFor(paints(n)[0].boundVariables?.color);
        const size = n.boundVariables?.fontSize;
        if (size !== undefined) {
          const aliases = Array.isArray(size) ? size : [size],
            id = aliases.length === 1 && aliases[0]?.type === "VARIABLE_ALIAS" ? tokenFor(aliases[0]) : null;
          if (!id || B.system.tokens[id]?.type !== "dimension") throw Error("unsupported native font-size binding");
          tokens["font-size"] = id;
        }
      } else
        Object.assign(styles, {
          layout: n.layoutMode === "HORIZONTAL" ? "row" : "column",
          gap: n.itemSpacing,
          padding: [n.paddingTop, n.paddingRight, n.paddingBottom, n.paddingLeft],
          radius: n.cornerRadius,
          fill: paints(n).length ? hex(paints(n)[0].color) : null,
          clip: n.clipsContent,
          "align-main": n.primaryAxisAlignItems === "CENTER" ? "center" : "start",
          "align-cross": n.counterAxisAlignItems === "CENTER" ? "center" : "start",
          shadow: [],
          stroke: n.strokes.length ? hex(n.strokes[0].color) : null,
          "stroke-width": n.strokes.length ? n.strokeWeight : null,
          "stroke-align": n.strokes.length ? n.strokeAlign.toLowerCase() : null,
          "stroke-in-layout": n.strokesIncludedInLayout,
        });
      if (n.type !== "TEXT") {
        tokens.fill = tokenFor(paints(n)[0]?.boundVariables?.color);
        tokens.stroke = tokenFor(n.strokes[0]?.boundVariables?.color);
        const gap = n.boundVariables?.itemSpacing;
        if (gap !== undefined) {
          const id = !Array.isArray(gap) && gap?.type === "VARIABLE_ALIAS" ? tokenFor(gap) : null;
          if (!id || B.system.tokens[id]?.type !== "dimension") throw Error("unsupported native gap binding");
          tokens.gap = id;
        }
      }
      if (part === 'root' && outline) { Object.assign(styles, outline.styles); Object.assign(tokens, outline.tokens); }
      parts[part] = {
        id: n.id,
        styles,
        tokens: Object.fromEntries(Object.entries(tokens).filter(([, v]) => v)),
      };
      if (parent.instances[part]) {
        if (n.children.length !== 1 || n.children[0].type !== "INSTANCE")
          throw Error("missing component instance: " + part);
        const i = n.children[0],
          main = await i.getMainComponentAsync(),
          vectors = i.findAll((n) => n.type === "VECTOR");
        if (parent.instances[part].componentByAxis && main.id !== components[context.componentFor(parent.instances[part], axes)].id) throw Error("native dependency selection changed: " + part);
        if (parent.instances[part].replaceable === false && i.componentPropertyReferences?.mainComponent)
          throw Error("fixed dependency exposed as instance swap: " + part);
        if (parent.instances[part].colorByAxis !== undefined) {
          const normal = n => n.blendMode === undefined || ['NORMAL', 'PASS_THROUGH'].includes(n.blendMode);
          for (let ancestor = n; ancestor; ancestor = ancestor === root ? null : ancestor.parent)
            if (!normal(ancestor)) throw Error('unsupported conditional SVG blending: ' + part);
          for (const node of [i, ...i.findAll(() => true)])
            if (node.opacity !== 1 || node.visible !== true || node.effects?.length || node.isMask || !normal(node) ||
                node.type !== 'VECTOR' && [...(node.fills ?? []), ...(node.strokes ?? [])].some(p => p.visible !== false))
              throw Error('unsupported conditional SVG hierarchy: ' + part);
          for (const vector of vectors) {
            const channel = parent.instances[part].paint ?? 'fills', paint = vector[channel];
            if (vector[channel === 'fills' ? 'strokes' : 'fills']?.length || paint.some(p => p.visible === false || (p.opacity ?? 1) !== 1 || p.blendMode && p.blendMode !== 'NORMAL'))
              throw Error('unsupported conditional SVG paint: ' + part);
          }
        }
        for (const vector of vectors) {
          const paint = vector[parent.instances[part].paint ?? "fills"];
          if (
            paint.length !== 1 ||
            paint[0].type !== "SOLID" ||
            tokenFor(paint[0].boundVariables?.color) !== instanceColor(parent.instances[part], axes)
          )
            throw Error("native dependency binding changed: " + part);
        }
        instances[part] = {
          id: i.id,
          main: main.id,
          component: main.getSharedPluginData("ds_contracts_roundtrip_v1", "contract-id"),
          revision: main.getSharedPluginData("ds_contracts_roundtrip_v1", "contract-revision"),
          width: i.width,
          height: i.height,
          x: i.x,
          y: i.y,
          colorToken: tokenFor(vectors[0][parent.instances[part].paint ?? "fills"][0]?.boundVariables?.color),
          vectors: vectors.map((v) => ({
            paths: v.vectorPaths,
            transform: v.relativeTransform,
            width: v.width,
            height: v.height,
            paint: parent.instances[part].paint ?? "fills",
            color: hex(v[parent.instances[part].paint ?? "fills"][0].color),
            strokeWeight: v.strokeWeight,
          })),
        };
      }
    }
    variants.push({
      key: root.getSharedPluginData("ds_contracts_roundtrip_v1", "variant"),
      axes: JSON.parse(root.getSharedPluginData("ds_contracts_roundtrip_v1", "axes")),
      id: root.id,
      parts,
      instances,
    });
  }
  const tokens = {};
  for (const [id, v] of Object.entries(vars)) {
    const c = collections[B.system.tokens[id].tier],
      value = v.valuesByMode[c.defaultModeId];
    const token = B.system.tokens[id];
    if (v.resolvedType !== (token.type === "dimension" ? "FLOAT" : "COLOR"))
      throw Error("native variable type changed: " + id);
    const literal = () => {
      if (token.type !== "dimension") return hex(value);
      const original = sourceTokens?.[id]?.value ?? token.value;
      return original !== undefined && tokenValue(token.type, original, "native") === value
        ? original : tokenValue(token.type, value, "source");
    };
    tokens[id] = {
      id: v.id,
      collection: c.id,
      mode: c.defaultModeId,
      scopes: v.scopes,
      codeSyntax: v.codeSyntax,
      ...(value.type === "VARIABLE_ALIAS" ? { alias: tokenFor(value) } : { value: literal() }),
    };
  }
  return JSON.parse(
    stable({
      board: board.id,
      parent: { id: set.id, component: B.root },
      components: Object.fromEntries(
        Object.entries(components).map(([id, n]) => [
          id,
          {
            id: n.id,
            revision: n.getSharedPluginData("ds_contracts_roundtrip_v1", "contract-revision"),
          },
        ]),
      ),
      tokens,
      variants,
    }),
  );
}
