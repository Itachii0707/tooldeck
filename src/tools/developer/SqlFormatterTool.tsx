import { useEffect, useState } from 'react';
import { Database, Eraser, Minimize2, Sparkles, Wand2 } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { formatSql, minifySql } from '../../lib/sql-format';

const SAMPLE_SQL = `select u.id, u.email, u.created_at, count(o.id) as order_count, coalesce(sum(o.total_cents), 0) as revenue_cents from users u left join orders o on o.user_id = u.id and o.status = 'paid' where u.deleted_at is null and u.plan in ('pro', 'team') group by u.id, u.email, u.created_at having count(o.id) >= 1 order by revenue_cents desc limit 50;`;

export default function SqlFormatterTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool, consumeTextForTool } = usePendingPayload();
  const [input, setInput] = useState(SAMPLE_SQL);
  const [indent, setIndent] = useState<2 | 4>(2);
  const [uppercaseKeywords, setUppercaseKeywords] = useState(true);
  const [mode, setMode] = useState<'format' | 'minify'>('format');

  useEffect(() => {
    const text = consumeTextForTool('sql-formatter');
    if (text) {
      setInput(text);
      return;
    }
    const file = consumeFileForTool('sql-formatter');
    if (file) {
      file.text().then((raw) => setInput(raw)).catch(() => undefined);
    }
  }, [consumeFileForTool, consumeTextForTool]);

  const output =
    mode === 'minify'
      ? minifySql(input)
      : formatSql(input, { indent, uppercaseKeywords });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[var(--edge)] bg-[var(--paper-2)] p-3">
        <button
          type="button"
          onClick={() => setMode('format')}
          className={`td-btn ${mode === 'format' ? 'td-btn-primary' : ''}`}
        >
          <Wand2 className="size-3.5" />
          <span>{t.common.format}</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('minify')}
          className={`td-btn ${mode === 'minify' ? 'td-btn-primary' : ''}`}
        >
          <Minimize2 className="size-3.5" />
          <span>{t.common.minify}</span>
        </button>

        <select
          value={indent}
          onChange={(e) => setIndent(Number(e.target.value) as 2 | 4)}
          disabled={mode === 'minify'}
          className="td-select w-32"
        >
          <option value={2}>2 {pick('空格缩进', 'Spaces')}</option>
          <option value={4}>4 {pick('空格缩进', 'Spaces')}</option>
        </select>

        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-semibold">
          <input
            type="checkbox"
            checked={uppercaseKeywords}
            onChange={(e) => setUppercaseKeywords(e.target.checked)}
            disabled={mode === 'minify'}
          />
          <span>{pick('关键字大写', 'Uppercase keywords')}</span>
        </label>

        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={() => setInput(SAMPLE_SQL)} className="td-btn">
            <Sparkles className="size-3.5" />
            <span>{t.common.sample}</span>
          </button>
          <button type="button" onClick={() => setInput('')} className="td-btn">
            <Eraser className="size-3.5" />
            <span>{t.common.clear}</span>
          </button>
          <CopyButton text={output} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <span className="td-label flex items-center gap-1.5">
            <Database className="size-3.5" />
            SQL {t.common.input}
          </span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={15}
            spellCheck={false}
            className="td-textarea min-h-[320px]"
            placeholder="SELECT * FROM table_name WHERE ..."
          />
        </div>

        <div className="space-y-1.5">
          <span className="td-label">{t.common.output}</span>
          <textarea
            value={output}
            readOnly
            rows={15}
            spellCheck={false}
            className="td-textarea min-h-[320px] bg-[var(--paper-2)]"
          />
        </div>
      </div>
    </div>
  );
}
