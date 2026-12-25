import { useEffect, useState } from 'react';
import type { LabDraftInput, LabEvaluation } from '../../types/lab';
import {
  analyzeCanvasCmykInk,
  type CmykInkReport,
  type StickerPrintTheme,
} from '../../utils/labelInkPalette';
import {
  LAB_LABEL_SPECS,
  downloadLabLabelPng,
  renderLabLabelCanvas,
  type LabLabelFormat,
  type LabLabelLang,
} from '../../utils/labLabelPng';
import { StickerInkPanel } from '../StickerInkPanel';

interface LabLabelStudioModalProps {
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  onClose: () => void;
}

export function LabLabelStudioModal({ draft, evaluation, onClose }: LabLabelStudioModalProps) {
  const [format, setFormat] = useState<LabLabelFormat>(
    evaluation.productFormat === 'powder_blend' ? 'powder_pouch' : 'block_250',
  );
  const [lang, setLang] = useState<LabLabelLang>('es');
  const [theme, setTheme] = useState<StickerPrintTheme>('brand');
  const [batchCode, setBatchCode] = useState<string>(draft.almacenBatchId || '');
  const [netWeightG, setNetWeightG] = useState<number>(
    evaluation.productFormat === 'powder_blend' ? 150 : 250,
  );
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [inkReport, setInkReport] = useState<CmykInkReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (format === 'block_250') setNetWeightG(250);
    else if (format === 'powder_pouch') setNetWeightG(150);
    else setNetWeightG(50);
  }, [format]);

  useEffect(() => {
    let cancelled = false;
    void renderLabLabelCanvas(draft, evaluation, {
      format,
      lang,
      theme,
      batchCode,
      netWeightG,
    })
      .then((canvas) => {
        if (cancelled) return;
        setPreviewUrl(canvas.toDataURL('image/png'));
        setInkReport(analyzeCanvasCmykInk(canvas, theme));
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewUrl('');
          setInkReport(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [draft, evaluation, format, lang, theme, batchCode, netWeightG]);

  const handleDownload = async () => {
    setBusy(true);
    setMsg('');
    try {
      await downloadLabLabelPng(draft, evaluation, {
        format,
        lang,
        theme,
        batchCode,
        netWeightG,
      });
      setMsg(`✓ Скачан PNG (${LAB_LABEL_SPECS[format].mmLabel})`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Ошибка рендера этикетки');
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = () => {
    if (!previewUrl) return;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    const mmSize =
      format === 'block_250'
        ? '100mm 100mm'
        : format === 'powder_pouch'
          ? '100mm 70mm'
          : '70mm 50mm';
    const [wMm, hMm] = mmSize.split(' ');
    win.document.write(
      `<!doctype html><html><head><title>Печать этикетки</title><style>
        @page { size: ${mmSize}; margin: 0; }
        body { margin: 0; display: flex; align-items: center; justify-content: center; background: #fff; }
        img { width: ${wMm}; height: ${hMm}; object-fit: contain; }
      </style></head><body><img src="${previewUrl}" onload="window.print()" /></body></html>`,
    );
    win.document.close();
  };

  return (
    <div className="lab3-modal-backdrop" role="dialog" aria-modal="true" aria-label="Студия этикеток 300 DPI">
      <div className="lab3-modal-card lab3-label-modal">
        <div className="lab3-modal-head">
          <div>
            <div className="lab-card-eyebrow mono">СТУДИЯ ЭТИКЕТОК 300 DPI · ECO-CMYK</div>
            <h2 className="lab-card-h2">Печать и экспорт наклейки</h2>
          </div>
          <button type="button" className="lab3-btn-ghost mono" onClick={onClose}>
            ✕ Закрыть
          </button>
        </div>

        {evaluation.hasPrivateLabOnly && format !== 'rd_sample' && (
          <div className="lab-compliance-block" style={{ marginBottom: 12 }}>
            <div className="lab-compliance-head mono">⚠ ЗАЩИТА ПРИВАТНЫХ R&amp;D</div>
            <p style={{ margin: 0 }}>
              Приватные компоненты скрыты в потребительском составе. Для внутренней маркировки используйте формат <strong>R&amp;D Пробник</strong>.
            </p>
          </div>
        )}

        <div className="lab3-label-grid">
          <div className="lab3-label-controls">
            <div className="lab-field">
              <label className="lab-label mono">Формат тары</label>
              <div className="lab3-pill-group">
                {(Object.keys(LAB_LABEL_SPECS) as LabLabelFormat[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`lab3-pill mono ${format === f ? 'is-active' : ''}`}
                    onClick={() => setFormat(f)}
                  >
                    {LAB_LABEL_SPECS[f].titleRu}
                  </button>
                ))}
              </div>
              <span className="lab-hint mono">{LAB_LABEL_SPECS[format].mmLabel}</span>
            </div>

            <div className="lab-two-col">
              <div className="lab-field">
                <label className="lab-label mono">Язык этикетки</label>
                <div className="lab3-pill-group">
                  {(['es', 'en', 'ru'] as LabLabelLang[]).map((l) => (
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
              </div>
              <div className="lab-field">
                <label className="lab-label mono">Тема печати</label>
                <div className="lab3-pill-group">
                  <button
                    type="button"
                    className={`lab3-pill mono ${theme === 'brand' ? 'is-active' : ''}`}
                    onClick={() => setTheme('brand')}
                  >
                    Eco-CMYK
                  </button>
                  <button
                    type="button"
                    className={`lab3-pill mono ${theme === 'thermal' ? 'is-active' : ''}`}
                    onClick={() => setTheme('thermal')}
                  >
                    Термо Ч/Б
                  </button>
                </div>
              </div>
            </div>

            <div className="lab-two-col">
              <div className="lab-field">
                <label className="lab-label mono">Код партии / лота</label>
                <input
                  type="text"
                  className="lab-input mono"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="PG-2026-..."
                />
              </div>
              <div className="lab-field">
                <label className="lab-label mono">Масса нетто (г)</label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  className="lab-input mono"
                  value={netWeightG}
                  onChange={(e) => setNetWeightG(Math.max(10, Number(e.target.value) || 100))}
                />
              </div>
            </div>

            {inkReport && (
              <div style={{ marginTop: 8 }}>
                <StickerInkPanel inkReport={inkReport} theme={theme} lang="es" />
              </div>
            )}

            <div className="lab3-row-actions" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="lab-btn-primary mono"
                disabled={busy || !previewUrl}
                onClick={() => void handleDownload()}
              >
                {busy ? 'Рендер...' : '⬇ Скачать PNG 300 DPI'}
              </button>
              <button
                type="button"
                className="lab-btn-secondary mono"
                disabled={!previewUrl}
                onClick={handlePrint}
              >
                🖨️ Печать / PDF
              </button>
            </div>
            {msg && <p className="mono" style={{ fontSize: '0.78rem', color: 'var(--lab-emerald)', marginTop: 8 }}>{msg}</p>}
          </div>

          <div className="lab3-label-preview">
            {previewUrl ? (
              <img src={previewUrl} alt="Предпросмотр этикетки 300 DPI" className="lab3-label-img" />
            ) : (
              <div className="lab-hint mono">Подготовка предпросмотра...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
