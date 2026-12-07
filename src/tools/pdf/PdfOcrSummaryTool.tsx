import { useEffect, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Languages, ScanText, Sparkles } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';
import { summarizeTextOffline } from '../../lib/office-codec';
import {
  closePdfDocument,
  extractPdfPageTextSpans,
  openPdfDocument,
  renderPdfPageToCanvas,
  type PdfDocumentProxy,
} from '../../lib/pdf-client';

const OCR_LANGUAGES = [
  { code: 'eng', label: 'English (eng)' },
  { code: 'hin', label: 'Hindi / Devanagari (hin)' },
  { code: 'chi_sim', label: 'Chinese Simplified (chi_sim)' },
  { code: 'jpn', label: 'Japanese (jpn)' },
  { code: 'kor', label: 'Korean (kor)' },
  { code: 'spa', label: 'Spanish (spa)' },
  { code: 'fra', label: 'French (fra)' },
  { code: 'deu', label: 'German (deu)' },
  { code: 'ara', label: 'Arabic (ara)' },
  { code: 'por', label: 'Portuguese (por)' },
];

export default function PdfOcrSummaryTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const isOcr = toolId === 'pdf-ocr';

  const [file, setFile] = useState<File | null>(null);
  const [ocrLang, setOcrLang] = useState('eng');
  const [ocrText, setOcrText] = useState('');
  const [searchablePdfBlob, setSearchablePdfBlob] = useState<Blob | null>(null);
  const [progress, setProgress] = useState('');

  // AI Summary / Translate state
  const [rawText, setRawText] = useState('');
  const [summaryPoints, setSummaryPoints] = useState<string[]>([]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [targetLang, setTargetLang] = useState('es');
  const [aiStatus, setAiStatus] = useState('');
  const [translatedText, setTranslatedText] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const runOcr = async (targetFile = file) => {
    if (!targetFile) return;
    setBusy(true);
    setError('');
    setOcrText('');
    setSearchablePdfBlob(null);
    let pdf: PdfDocumentProxy | null = null;
    try {
      const { createWorker } = await import('tesseract.js');
      setProgress(pick(`正在加载 ${ocrLang} OCR 识别模型（首次将缓存在浏览器本地）…`, `Loading Tesseract WASM worker & ${ocrLang} traineddata…`));
      const worker = await createWorker(ocrLang);

      const pageTexts: string[] = [];
      const outDoc = await PDFDocument.create();
      const font = await outDoc.embedFont(StandardFonts.Helvetica);

      if (targetFile.type.startsWith('image/')) {
        const bmp = await createImageBitmap(targetFile);
        const canvas = document.createElement('canvas');
        canvas.width = bmp.width;
        canvas.height = bmp.height;
        canvas.getContext('2d')!.drawImage(bmp, 0, 0);
        bmp.close();

        const res = await worker.recognize(canvas);
        pageTexts.push(res.data.text.trim());
        const jpgBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.9));
        const img = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
        const page = outDoc.addPage([canvas.width, canvas.height]);
        page.drawText(res.data.text.replace(/[^\x20-\x7E]/g, ' ').slice(0, 12000), {
          x: 12,
          y: canvas.height - 24,
          size: 8,
          font,
          color: rgb(1, 1, 1),
          opacity: 0.01,
        });
        page.drawImage(img, { x: 0, y: 0, width: canvas.width, height: canvas.height });
      } else {
        pdf = await openPdfDocument(await targetFile.arrayBuffer());
        for (let i = 1; i <= pdf.numPages; i++) {
          setProgress(pick(`OCR 识别第 ${i} / ${pdf.numPages} 页…`, `Running OCR on page ${i} of ${pdf.numPages}…`));
          const pageProxy = await pdf.getPage(i);
          const vp1 = pageProxy.getViewport({ scale: 1 });
          const { canvas } = await renderPdfPageToCanvas(pdf, i, 2);
          const res = await worker.recognize(canvas);
          pageTexts.push(`--- Page ${i} ---\n${res.data.text.trim()}`);

          const jpgBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.88));
          const img = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
          const outPage = outDoc.addPage([vp1.width, vp1.height]);
          outPage.drawText(res.data.text.replace(/[^\x20-\x7E]/g, ' ').slice(0, 12000), {
            x: 12,
            y: vp1.height - 20,
            size: 7,
            font,
            color: rgb(1, 1, 1),
            opacity: 0.01,
          });
          outPage.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        }
      }

      await worker.terminate();
      const outBytes = await outDoc.save();
      setOcrText(pageTexts.join('\n\n'));
      setSearchablePdfBlob(new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }));
      setProgress('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setProgress('');
    } finally {
      await closePdfDocument(pdf);
      setBusy(false);
    }
  };

  const analyzeForSummary = async (incoming: File) => {
    setFile(incoming);
    setBusy(true);
    setError('');
    setTranslatedText('');
    let pdf: PdfDocumentProxy | null = null;
    try {
      pdf = await openPdfDocument(await incoming.arrayBuffer());
      const parts: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const { spans } = await extractPdfPageTextSpans(pdf, i);
        parts.push(spans.map((s) => s.text).join(' '));
      }
      const fullText = parts.join('\n\n').trim();
      if (!fullText) {
        throw new Error(pick('该 PDF 无可提取文本，可能是纯扫描件（请使用 OCR PDF 工具识别文字）。', 'No selectable text layer found. Run OCR PDF first for scanned documents.'));
      }
      setRawText(fullText);
      const { summary, topKeywords, wordCount: wc } = summarizeTextOffline(fullText, 6);
      setSummaryPoints(summary);
      setKeywords(topKeywords);
      setWordCount(wc);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      await closePdfDocument(pdf);
      setBusy(false);
    }
  };

  const runChromeLocalTranslate = async () => {
    if (!rawText) return;
    setAiStatus('');
    const TranslatorApi = (
      window as unknown as {
        Translator?: {
          create: (opts: { sourceLanguage: string; targetLanguage: string }) => Promise<{
            translate: (txt: string) => Promise<string>;
          }>;
        };
      }
    ).Translator;

    if (!TranslatorApi) {
      setAiStatus(
        pick(
          '当前浏览器未启用 Chrome Built-in On-Device Translator API（Chrome 138+ 可开启本地离线神经翻译）。上方离线摘要与关键词已就绪，零数据上传。',
          'Browser on-device Translator API is unavailable here (available natively in Chrome 138+ AI builds). Your offline key-point summary above runs 100% locally with zero API calls.',
        ),
      );
      return;
    }

    try {
      setBusy(true);
      const translator = await TranslatorApi.create({ sourceLanguage: 'en', targetLanguage: targetLang });
      const translated = await translator.translate(summaryPoints.join('\n\n') || rawText.slice(0, 2500));
      setTranslatedText(translated);
      setAiStatus('Translated on-device cleanly with Chrome built-in AI.');
    } catch (e) {
      setAiStatus(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const f = consumeFileForTool(isOcr ? 'pdf-ocr' : 'pdf-ai-summary');
    if (f) {
      if (isOcr) {
        setFile(f);
        void runOcr(f);
      } else {
        void analyzeForSummary(f);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOcr]);

  if (isOcr) {
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="td-label mb-1 block">{pick('OCR 识别语言', 'Document Script / Language')}</label>
            <select value={ocrLang} onChange={(e) => setOcrLang(e.target.value)} className="td-select">
              {OCR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            {file && (
              <button type="button" onClick={() => void runOcr(file)} disabled={busy} className="td-btn td-btn-primary">
                <ScanText className="size-4" />
                <span>{busy ? t.common.processing : pick('开始本地 OCR 识别', 'Run Local WASM OCR')}</span>
              </button>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
          {pick(
            '文档像素完全保留在您的浏览器内存中进行 Tesseract WASM 识别；仅按需首次拉取选定语言的开源字库并缓存到本地。',
            'Document pages stay 100% inside local browser WASM memory; only public language traineddata packs download once into browser cache when run.',
          )}
        </div>

        <FileDropZone
          accept="application/pdf,.pdf,image/*"
          onFiles={(files) => {
            if (files[0]) {
              setFile(files[0]);
              void runOcr(files[0]);
            }
          }}
          hint={pick('拖入扫描版 PDF 或照片，提取文本并生成可搜索 PDF', 'Drop a scanned PDF or image to extract text & export Searchable PDF')}
        />

        {progress && <div className="td-card-flat p-3 font-mono text-xs text-[var(--muted)]">{progress}</div>}
        {error && <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">{error}</div>}

        {ocrText && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="td-label">Extracted OCR Text</span>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={ocrText} />
                {searchablePdfBlob && (
                  <button
                    type="button"
                    onClick={() => downloadBlob(searchablePdfBlob, `${file?.name.replace(/\.[^.]+$/, '') ?? 'doc'}-searchable.pdf`)}
                    className="td-btn td-btn-primary"
                  >
                    <Download className="size-4" />
                    <span>Download Searchable PDF</span>
                  </button>
                )}
              </div>
            </div>
            <textarea rows={12} value={ocrText} onChange={(e) => setOcrText(e.target.value)} className="td-textarea font-mono text-xs" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
        {pick(
          '100% 离线 TF-IDF 关键句摘要与主题词提取（无需 API Key）；如浏览器内置端侧 AI 可直接本地翻译摘要。',
          'Runs 100% offline extractive key-sentence summarization & keyword extraction in browser memory (zero API keys). Uses Chrome on-device Translator API when available.',
        )}
      </div>

      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={(files) => files[0] && void analyzeForSummary(files[0])}
        hint={pick('拖入任意含文本 PDF 提取核心要点与高频主题词', 'Drop any text PDF to extract key summary bullets, keywords & reading stats')}
      />

      {error && <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">{error}</div>}

      {summaryPoints.length > 0 && (
        <div className="space-y-4">
          <div className="td-card-flat space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Sparkles className="size-4 text-[var(--brand)]" />
                <span>Key Takeaways ({wordCount.toLocaleString()} words analyzed)</span>
              </div>
              <CopyButton text={summaryPoints.map((s) => `• ${s}`).join('\n')} />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {keywords.map((kw) => (
                <span key={kw} className="rounded-full border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[11px] font-medium">
                  #{kw}
                </span>
              ))}
            </div>

            <ul className="space-y-2 border-t border-[var(--edge)] pt-3 text-sm leading-relaxed text-[var(--ink)]">
              {summaryPoints.map((point, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--brand)]">{i + 1}.</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="td-card-flat flex flex-wrap items-center justify-between gap-3 p-3.5">
            <div className="flex items-center gap-2">
              <Languages className="size-4 text-[var(--muted)]" />
              <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="td-select w-40 py-1 text-xs">
                <option value="es">Spanish (es)</option>
                <option value="fr">French (fr)</option>
                <option value="de">German (de)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="zh">Chinese (zh)</option>
                <option value="ja">Japanese (ja)</option>
              </select>
            </div>
            <button type="button" onClick={runChromeLocalTranslate} disabled={busy} className="td-btn">
              <span>{pick('端侧翻译要点', 'Translate Summary On-Device')}</span>
            </button>
            {aiStatus && <div className="w-full text-xs text-[var(--muted)]">{aiStatus}</div>}
            {translatedText && <textarea rows={6} value={translatedText} readOnly className="td-textarea w-full text-xs" />}
          </div>
        </div>
      )}
    </div>
  );
}
