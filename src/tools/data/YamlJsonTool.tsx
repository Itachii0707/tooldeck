import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { jsonToYaml, yamlToJson } from '../../lib/codecs';
import { useI18n } from '../../i18n';

const SAMPLE_YAML = `app:
  name: ToolDeck
  version: 1.0
  localOnly: true
languages:
  - en
  - zh-CN
theme:
  paper: "#fafafa"
  accent: "#1d4ed8"`;

export default function YamlJsonTool() {
  const { t } = useI18n();
  const { consumeFileForTool, consumeTextForTool } = usePendingPayload();
  const [mode, setMode] = useState<'yaml2json' | 'json2yaml'>('yaml2json');
  const [input, setInput] = useState(SAMPLE_YAML);

  useEffect(() => {
    const text = consumeTextForTool('yaml-json-converter');
    if (text) {
      if (text.trim().startsWith('{') || text.trim().startsWith('[')) setMode('json2yaml');
      setInput(text);
      return;
    }
    const file = consumeFileForTool('yaml-json-converter');
    if (file) {
      if (file.name.toLowerCase().endsWith('.json')) setMode('json2yaml');
      file.text().then((raw) => setInput(raw)).catch(() => undefined);
    }
  }, [consumeFileForTool, consumeTextForTool]);

  const result = useMemo(() => {
    if (!input.trim()) return { ok: true as const, output: '' };
    try {
      if (mode === 'yaml2json') {
        const obj = yamlToJson(input);
        return { ok: true as const, output: JSON.stringify(obj, null, 2) };
      }
      const parsed = JSON.parse(input);
      return { ok: true as const, output: jsonToYaml(parsed) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, mode]);

  const swap = () => {
    if (result.ok) {
      setInput(result.output);
      setMode((m) => (m === 'yaml2json' ? 'json2yaml' : 'yaml2json'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('yaml2json')}
          className={`td-btn text-xs ${mode === 'yaml2json' ? 'td-btn-primary' : ''}`}
        >
          YAML → JSON
        </button>
        <button
          type="button"
          onClick={() => setMode('json2yaml')}
          className={`td-btn text-xs ${mode === 'json2yaml' ? 'td-btn-primary' : ''}`}
        >
          JSON → YAML
        </button>
        <button type="button" onClick={swap} className="td-btn text-xs">
          <ArrowLeftRight className="size-3.5" />
          <span>{t.common.swap}</span>
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="td-label">{mode === 'yaml2json' ? 'YAML' : 'JSON'}</label>
          <textarea rows={13} value={input} onChange={(e) => setInput(e.target.value)} className="td-textarea" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="td-label">{mode === 'yaml2json' ? 'JSON' : 'YAML'}</label>
            <CopyButton text={result.ok ? result.output : ''} className="px-2.5 py-1 text-xs" />
          </div>
          {result.ok ? (
            <textarea rows={13} readOnly value={result.output} className="td-textarea" />
          ) : (
            <div className="rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-3 font-mono text-xs text-[var(--danger)]">
              {result.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
