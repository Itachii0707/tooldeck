/**
 * Infer clean TypeScript interface/type definitions from a JSON string.
 */
export interface JsonToTsOptions {
  rootName?: string;
  useTypeAlias?: boolean;
  exportAll?: boolean;
  optionalNullables?: boolean;
}

function toPascalCase(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  if (!cleaned) return 'Root';
  return /^[0-9]/.test(cleaned) ? `Item${cleaned}` : cleaned;
}

function singularize(name: string): string {
  if (name.endsWith('ies') && name.length > 3) return `${name.slice(0, -3)}y`;
  if (name.endsWith('ses') && name.length > 3) return name.slice(0, -2);
  if (name.endsWith('s') && !name.endsWith('ss') && name.length > 2) return name.slice(0, -1);
  return `${name}Item`;
}

function formatKey(key: string): string {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
}

export function jsonToTypeScript(jsonText: string, opts: JsonToTsOptions = {}): string {
  const rootName = toPascalCase(opts.rootName?.trim() || 'Root');
  const exportPrefix = opts.exportAll === false ? '' : 'export ';
  const useTypeAlias = Boolean(opts.useTypeAlias);
  const optionalNullables = Boolean(opts.optionalNullables);

  const parsed: unknown = JSON.parse(jsonText);
  const declarations: string[] = [];
  const emittedNames = new Set<string>();

  function reserveName(candidate: string): string {
    let name = toPascalCase(candidate);
    if (!emittedNames.has(name)) {
      emittedNames.add(name);
      return name;
    }
    let idx = 2;
    while (emittedNames.has(`${name}${idx}`)) idx += 1;
    const unique = `${name}${idx}`;
    emittedNames.add(unique);
    return unique;
  }

  function inferType(value: unknown, hint: string): string {
    if (value === null) return 'null';
    if (typeof value === 'string') return 'string';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';

    if (Array.isArray(value)) {
      if (value.length === 0) return 'unknown[]';

      const allObjects = value.every(
        (item) => typeof item === 'object' && item !== null && !Array.isArray(item),
      );
      if (allObjects) {
        const mergedName = emitMergedObject(
          value as Record<string, unknown>[],
          singularize(hint),
        );
        return `${mergedName}[]`;
      }

      const memberTypes = Array.from(
        new Set(value.map((item) => inferType(item, singularize(hint)))),
      );
      if (memberTypes.length === 1) {
        const single = memberTypes[0];
        return single.includes(' | ') ? `(${single})[]` : `${single}[]`;
      }
      return `(${memberTypes.join(' | ')})[]`;
    }

    if (typeof value === 'object') {
      return emitMergedObject([value as Record<string, unknown>], hint);
    }

    return 'unknown';
  }

  function emitMergedObject(objects: Record<string, unknown>[], hint: string): string {
    const typeName = reserveName(hint);
    const keyMap = new Map<string, { types: Set<string>; count: number }>();

    for (const obj of objects) {
      for (const [k, v] of Object.entries(obj)) {
        const existing = keyMap.get(k) ?? { types: new Set<string>(), count: 0 };
        existing.count += 1;
        existing.types.add(inferType(v, toPascalCase(k)));
        keyMap.set(k, existing);
      }
    }

    const lines: string[] = [];
    for (const [k, info] of keyMap.entries()) {
      const types = Array.from(info.types);
      const isMissingInSome = info.count < objects.length;
      const hasNull = types.includes('null');
      const isOptional = isMissingInSome || (optionalNullables && hasNull);
      const typeExpr = types.join(' | ') || 'unknown';
      lines.push(`  ${formatKey(k)}${isOptional ? '?' : ''}: ${typeExpr};`);
    }

    if (useTypeAlias) {
      declarations.push(
        `${exportPrefix}type ${typeName} = {\n${lines.join('\n')}\n};`,
      );
    } else {
      declarations.push(
        `${exportPrefix}interface ${typeName} {\n${lines.join('\n')}\n}`,
      );
    }

    return typeName;
  }

  if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
    emitMergedObject([parsed as Record<string, unknown>], rootName);
  } else {
    const inferred = inferType(parsed, rootName);
    declarations.push(`${exportPrefix}type ${rootName} = ${inferred};`);
  }

  return declarations.reverse().join('\n\n');
}
