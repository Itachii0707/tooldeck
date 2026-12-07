export interface SqlFormatOptions {
  indent?: number;
  uppercaseKeywords?: boolean;
}

const MAJOR_CLAUSES = [
  'INSERT INTO',
  'DELETE FROM',
  'LEFT OUTER JOIN',
  'RIGHT OUTER JOIN',
  'FULL OUTER JOIN',
  'INNER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'CROSS JOIN',
  'GROUP BY',
  'ORDER BY',
  'UNION ALL',
  'SELECT',
  'FROM',
  'WHERE',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'VALUES',
  'UPDATE',
  'SET',
  'UNION',
  'WITH',
  'JOIN',
  'ON',
];

const KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'ON',
  'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'GROUP', 'BY',
  'ORDER', 'ASC', 'DESC', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'ALL', 'DISTINCT',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE', 'IF',
  'EXISTS', 'DROP', 'ALTER', 'ADD', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'BETWEEN', 'LIKE', 'ILIKE', 'WITH', 'COUNT',
  'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'CAST', 'TRUE', 'FALSE', 'RETURNING',
]);

interface Token {
  type: 'string' | 'comment' | 'word' | 'punct' | 'ws';
  value: string;
}

function tokenizeSql(sql: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < sql.length && /\s/.test(sql[j])) j += 1;
      tokens.push({ type: 'ws', value: sql.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === '\\') {
          j += 2;
          continue;
        }
        if (sql[j] === quote) {
          if (sql[j + 1] === quote) {
            j += 2;
            continue;
          }
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', value: sql.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '-' && sql[i + 1] === '-') {
      let j = i + 2;
      while (j < sql.length && sql[j] !== '\n') j += 1;
      tokens.push({ type: 'comment', value: sql.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      const j = end === -1 ? sql.length : end + 2;
      tokens.push({ type: 'comment', value: sql.slice(i, j) });
      i = j;
      continue;
    }
    if (/[a-zA-Z0-9_$.]/.test(ch)) {
      let j = i + 1;
      while (j < sql.length && /[a-zA-Z0-9_$.]/.test(sql[j])) j += 1;
      tokens.push({ type: 'word', value: sql.slice(i, j) });
      i = j;
      continue;
    }
    tokens.push({ type: 'punct', value: ch });
    i += 1;
  }
  return tokens;
}

export function formatSql(sql: string, opts: SqlFormatOptions = {}): string {
  const indentSize = opts.indent ?? 2;
  const uppercase = opts.uppercaseKeywords ?? true;
  const tokens = tokenizeSql(sql).filter((t) => t.type !== 'ws');
  if (tokens.length === 0) return '';

  const normalized = tokens.map((tok) => {
    if (tok.type === 'word') {
      const upper = tok.value.toUpperCase();
      if (KEYWORDS.has(upper)) {
        return { ...tok, value: uppercase ? upper : tok.value.toLowerCase() };
      }
    }
    return tok;
  });

  const out: string[] = [];
  let depth = 0;
  let inSelectList = false;

  const pad = (extra = 0) => ' '.repeat((depth + extra) * indentSize);

  for (let i = 0; i < normalized.length; i += 1) {
    const cur = normalized[i];
    const prev = normalized[i - 1];
    const next = normalized[i + 1];
    const next2 = normalized[i + 2];

    const twoWords =
      cur.type === 'word' && next?.type === 'word'
        ? `${cur.value.toUpperCase()} ${next.value.toUpperCase()}`
        : '';
    const threeWords =
      cur.type === 'word' && next?.type === 'word' && next2?.type === 'word'
        ? `${cur.value.toUpperCase()} ${next.value.toUpperCase()} ${next2.value.toUpperCase()}`
        : '';

    const matchedThree = MAJOR_CLAUSES.includes(threeWords);
    const matchedTwo = !matchedThree && MAJOR_CLAUSES.includes(twoWords);
    const matchedOne = !matchedThree && !matchedTwo && cur.type === 'word' && MAJOR_CLAUSES.includes(cur.value.toUpperCase());

    if (matchedThree || matchedTwo || matchedOne) {
      const span = matchedThree ? 3 : matchedTwo ? 2 : 1;
      const phrase = normalized
        .slice(i, i + span)
        .map((t) => t.value)
        .join(' ');
      const upperPhrase = phrase.toUpperCase();
      inSelectList = upperPhrase === 'SELECT';

      if (out.length > 0 && !out[out.length - 1].endsWith('\n')) {
        out.push('\n' + pad());
      } else if (out.length > 0 && out[out.length - 1].endsWith('\n')) {
        out.push(pad());
      }
      out.push(phrase);
      if (upperPhrase === 'SELECT' || upperPhrase === 'SET') {
        out.push('\n' + pad(1));
      } else {
        out.push(' ');
      }
      i += span - 1;
      continue;
    }

    if (cur.type === 'word' && (cur.value.toUpperCase() === 'AND' || cur.value.toUpperCase() === 'OR')) {
      out.push('\n' + pad(1) + cur.value + ' ');
      continue;
    }

    if (cur.type === 'punct' && cur.value === ',') {
      if (inSelectList && depth === 0) {
        out.push(',\n' + pad(1));
      } else {
        out.push(', ');
      }
      continue;
    }

    if (cur.type === 'punct' && cur.value === '(') {
      depth += 1;
      out.push('(');
      continue;
    }

    if (cur.type === 'punct' && cur.value === ')') {
      depth = Math.max(0, depth - 1);
      if (out[out.length - 1]?.endsWith(' ')) out[out.length - 1] = out[out.length - 1].slice(0, -1);
      out.push(')');
      continue;
    }

    if (cur.type === 'punct' && cur.value === ';') {
      if (out[out.length - 1]?.endsWith(' ')) out[out.length - 1] = out[out.length - 1].slice(0, -1);
      out.push(';\n\n');
      inSelectList = false;
      continue;
    }

    if (cur.type === 'comment') {
      out.push((out.length > 0 ? '\n' + pad() : '') + cur.value + '\n' + pad());
      continue;
    }

    const noLeadingSpace =
      !prev ||
      (prev.type === 'punct' && (prev.value === '(' || prev.value === '.')) ||
      out[out.length - 1]?.endsWith(' ') ||
      out[out.length - 1]?.endsWith('\n') ||
      out[out.length - 1]?.endsWith('(');

    const noTrailingSpace =
      next?.type === 'punct' && (next.value === ',' || next.value === ')' || next.value === ';');

    out.push(`${noLeadingSpace ? '' : ' '}${cur.value}${noTrailingSpace ? '' : ' '}`);
  }

  return out
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function minifySql(sql: string): string {
  const tokens = tokenizeSql(sql).filter((t) => t.type !== 'comment' && t.type !== 'ws');
  const parts: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const cur = tokens[i];
    const prev = tokens[i - 1];
    const needSpace =
      prev &&
      cur.type !== 'punct' &&
      prev.type !== 'punct';
    parts.push(`${needSpace ? ' ' : ''}${cur.value}`);
  }
  return parts.join('').trim();
}
