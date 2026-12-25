import { useMemo, useState } from 'react';
import type { LabDraftInput, LabEvaluation, LabKnowledgeEntry } from '../../types/lab';
import {
  PRESENTATION_MODES,
  buildPresentationHtml,
  buildPresentationMarkdown,
  type PresentationLang,
  type PresentationMode,
} from '../../utils/labPresentationExport';
import { copyOrderText } from '../../utils/whatsapp';

interface LabPresentationStudioProps {
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  knowledge: LabKnowledgeEntry[];
}

export function LabPresentationStudio({
  draft,
  evaluation,
  knowledge,
}: LabPresentationStudioProps) {
  const [mode, setMode] = useState<PresentationMode>('b2b_chef');
  const [lang, setLang] = useState<PresentationLang>('ru');
  const [copied, setCopied] = useState(false);

  const markdown = useMemo(
    () => buildPresentationMarkdown({ mode, lang, draft, evaluation, knowledge }),
    [mode, lang, draft, evaluation, knowledge],
  );

  const handleOpenPrint = () => {
    const html = buildPresentationHtml({ mode, lang, draft, evaluation, knowledge });
    const win = window.open('', '_blank', 'width=960,height=800');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.setTimeout(() => win.print(), 350);
  };

  const handleDownloadHtml = () => {
    const html = buildPresentationHtml({ mode, lang, draft, evaluation, knowledge });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (draft.name || 'recipe').toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-').slice(0, 36);
    a.download = `oro-purpura-${mode}-${lang}-${slug}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    const ok = await copyOrderText(markdown);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section className="lab-card">
      <div className="lab-card-eyebrow mono">ПРЕЗЕНТАЦИИ И ДОСЬЕ · 4 РЕЖИМА × 3 ЯЗЫКА</div>
      <h2 className="lab-card-h2">Студия презентаций рецепта</h2>

      <div className="lab3-mode-grid">
        {PRESENTATION_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`lab3-mode-card ${mode === m.id ? 'is-active' : ''}`}
            onClick={() => setMode(m.id)}
          >
            <div className="lab3-mode-title">
              {m.titleRu}
              {!m.publicSafe && <span className="lab3-lock-badge mono">🔒 ВНУТР.</span>}
            </div>
            <div className="lab3-mode-desc">{m.descRu}</div>
          </button>
        ))}
      </div>

      <div className="lab3-toolbar-inline" style={{ marginTop: 12 }}>
        <div className="lab3-pill-group">
          {(['ru', 'es', 'en'] as PresentationLang[]).map((l) => (
            <button
              key={l}
              type="button"
              className={`lab3-pill mono ${lang === l ? 'is-active' : ''}`}
              onClick={() => setLang(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="lab3-row-actions">
          <button type="button" className="lab-btn-primary mono" onClick={handleOpenPrint}>
            🖨️ Открыть / PDF
          </button>
          <button type="button" className="lab-btn-secondary mono" onClick={handleDownloadHtml}>
            ⬇ HTML
          </button>
          <button type="button" className="lab-btn-secondary mono" onClick={() => void handleCopy()}>
            {copied ? '✓ Скопировано' : '📋 Копировать текст'}
          </button>
        </div>
      </div>

      <pre className="lab3-md-preview">{markdown}</pre>
    </section>
  );
}
