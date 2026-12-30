import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Lang } from '../types/inventory';
import {
  analyzeCanvasCmykInk,
  getStickerPalette,
  type CmykInkReport,
} from '../utils/labelInkPalette';
import {
  downloadUsageLabelPng,
  getUsageLabelCopy,
  renderUsageLabelCanvas,
  type UsageLabelTheme,
} from '../utils/usageLabelPng';
import { StickerCrestSvg, StickerInkPanel } from './StickerInkPanel';

interface UsageGuideLabelModalProps {
  whatsappPhone?: string;
  initialLang?: Lang;
  standalone?: boolean;
  onClose?: () => void;
}

export function UsageGuideLabelModal({
  whatsappPhone,
  initialLang = 'es',
  standalone = false,
  onClose,
}: UsageGuideLabelModalProps) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<UsageLabelTheme>('brand');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [inkReport, setInkReport] = useState<CmykInkReport | null>(null);
  const [pngBusy, setPngBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const copy = getUsageLabelCopy(lang, whatsappPhone);
  const palette = getStickerPalette(theme);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(copy.qrUrl, {
      width: 220,
      margin: 1,
      color: {
        dark: palette.qrInk,
        light: '#FFFFFF',
      },
    }).then((url) => {
      if (!cancelled) setQrDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [copy.qrUrl, palette.qrInk]);

  useEffect(() => {
    let cancelled = false;
    void renderUsageLabelCanvas({ lang, theme, whatsappPhone })
      .then((canvas) => {
        if (cancelled) return;
        setInkReport(analyzeCanvasCmykInk(canvas, theme));
      })
      .catch(() => {
        if (!cancelled) setInkReport(null);
      });
    return () => {
      cancelled = true;
    };
  }, [lang, theme, whatsappPhone]);

  const handleDownloadPng = async () => {
    setPngBusy(true);
    setFeedback('');
    try {
      await downloadUsageLabelPng({ lang, theme, whatsappPhone });
      setFeedback(
        lang === 'es'
          ? '✓ PNG 1200×1200 px (10×10 cm @ 300 DPI) descargado.'
          : '✓ 1200×1200 px PNG (10×10 cm @ 300 DPI) downloaded.',
      );
      window.setTimeout(() => setFeedback(''), 3500);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'No se pudo generar el PNG de la etiqueta.',
      );
    } finally {
      setPngBusy(false);
    }
  };

  const innerContent = (
    <div className="usage-label-modal-card">
      <style>{`
        @media print {
          @page {
            size: 100mm 100mm;
            margin: 0;
          }
          html, body {
            width: 100mm !important;
            height: 100mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #FFFFFF !important;
          }
          body * {
            visibility: hidden !important;
          }
          .label-scale-wrap,
          .usage-label-scale-wrap {
            width: 100mm !important;
            height: 100mm !important;
          }
          #printable-label-10x10,
          #printable-label-10x10 * {
            visibility: visible !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          #printable-label-10x10 {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100mm !important;
            height: 100mm !important;
            transform: none !important;
            border: none !important;
            margin: 0 !important;
            background: #FFFFFF !important;
          }
        }
      `}</style>
      <div className="label-modal-toolbar no-print">
        <div>
          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--purple-raw)' }}>
            ETIQUETA DE INSTRUCCIÓN 10 × 10 CM (100 × 100 MM) · ECO-CMYK
          </div>
          <h2 className="usage-label-panel-title">
            {lang === 'es'
              ? 'Instrucción de uso para contenedor de pasta'
              : 'Container usage instruction sticker'}
          </h2>
        </div>
        <div className="label-modal-actions">
          {onClose && (
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {standalone ? '← Volver' : 'Cerrar ✕'}
            </button>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="usage-label-controls no-print">
        <div className="usage-label-control-group">
          <span className="usage-label-control-k mono">IDIOMA</span>
          <div className="usage-label-seg" role="group" aria-label="Idioma de la etiqueta">
            <button
              type="button"
              className={`usage-label-seg-btn mono ${lang === 'es' ? 'is-active' : ''}`}
              aria-pressed={lang === 'es'}
              onClick={() => setLang('es')}
            >
              ES
            </button>
            <button
              type="button"
              className={`usage-label-seg-btn mono ${lang === 'en' ? 'is-active' : ''}`}
              aria-pressed={lang === 'en'}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
        </div>

        <div className="usage-label-control-group">
          <span className="usage-label-control-k mono">IMPRESIÓN</span>
          <div className="usage-label-seg" role="group" aria-label="Estilo de impresión">
            <button
              type="button"
              className={`usage-label-seg-btn mono ${theme === 'brand' ? 'is-active' : ''}`}
              aria-pressed={theme === 'brand'}
              onClick={() => setTheme('brand')}
            >
              Eco Color (CMYK)
            </button>
            <button
              type="button"
              className={`usage-label-seg-btn mono ${theme === 'thermal' ? 'is-active' : ''}`}
              aria-pressed={theme === 'thermal'}
              onClick={() => setTheme('thermal')}
            >
              Térmica B/N
            </button>
          </div>
        </div>

        <div className="usage-label-export-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            Imprimir 10×10 cm
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pngBusy}
            onClick={() => void handleDownloadPng()}
          >
            {pngBusy ? 'Generando...' : 'Descargar PNG 300 DPI ↓'}
          </button>
        </div>
      </div>

      <p className="usage-label-helper no-print mono">
        Formato exacto 100 × 100 mm (1200 × 1200 px @ 300 DPI) listo para adherir al envase.
        {feedback && <span className="usage-label-feedback"> · {feedback}</span>}
      </p>

      <StickerInkPanel lang={lang} theme={theme} inkReport={inkReport} />

      {/* Printable 10x10 cm Sticker Preview */}
      <div className="usage-label-stage">
        <div className="usage-label-scale-wrap">
          <div
            id="printable-label-10x10"
            className={`usage-label-10x10 ${theme === 'thermal' ? 'is-thermal' : ''}`}
          >
            <div className="sticker-frame" aria-hidden="true">
              <span className="sticker-corner is-tl" />
              <span className="sticker-corner is-tr" />
              <span className="sticker-corner is-bl" />
              <span className="sticker-corner is-br" />
              <div className="sticker-tri-stripe">
                <span style={{ backgroundColor: palette.stripe[0] }} />
                <span style={{ backgroundColor: palette.stripe[1] }} />
                <span style={{ backgroundColor: palette.stripe[2] }} />
              </div>
            </div>

            {/* Band 1: Header */}
            <header className="ul-header">
              <div className="ul-brand-wrap">
                <StickerCrestSvg color={palette.purple} className="ul-crest" />
                <div>
                  <div className="ul-brand">{copy.brand}</div>
                  <div className="ul-subtitle">{copy.subtitle}</div>
                </div>
              </div>
              <div className="ul-badge mono">
                <div className="ul-badge-top">{copy.badgeTop}</div>
                <div className="ul-badge-bottom">{copy.badgeBottom}</div>
              </div>
            </header>

            {/* Band 2: 3 Steps */}
            <div className="ul-section">
              <div className="ul-kicker mono">{copy.stepsKicker}</div>
              <ol className="ul-steps-list">
                {copy.steps.map((step) => (
                  <li key={step.num} className={`ul-step-row is-${step.accentKey}`}>
                    <span className="ul-step-num mono">{step.num}</span>
                    <div className="ul-step-copy">
                      <div className="ul-step-title">{step.title}</div>
                      <div className="ul-step-body">{step.body}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Band 3: Temperature Warning */}
            <div className="ul-warning-strip">
              <div className="ul-warning-title">{copy.warningTitle}</div>
              <div className="ul-warning-body">{copy.warningBody}</div>
            </div>

            {/* Band 4: Recommended Doses */}
            <div className="ul-section">
              <div className="ul-kicker mono">{copy.dosesKicker}</div>
              <div className="ul-doses-grid">
                {copy.doses.map((dose) => (
                  <div key={dose.title} className={`ul-dose-card is-${dose.accentKey}`}>
                    <div className="ul-dose-title">{dose.title}</div>
                    <div className="ul-dose-amount-row">
                      <span className="ul-dose-amount">{dose.amount}</span>
                      <span className="ul-dose-measure mono">· {dose.measure}</span>
                    </div>
                    <div className="ul-dose-liquid mono">{dose.liquid}</div>
                    <div className="ul-dose-effect">{dose.effect}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Band 5: Storage Note */}
            <div className="ul-storage-box">
              <span className="ul-storage-k mono">{copy.storageLabel} </span>
              <span className="ul-storage-v">{copy.storageBody}</span>
            </div>

            {/* Band 6: Process, WhatsApp Reorder & QR */}
            <footer className="ul-footer">
              <div className="ul-footer-copy">
                <div className="ul-process-tag mono">{copy.processTag}</div>
                <div className="ul-reorder-prompt">{copy.reorderPrompt}</div>
                <div className="ul-wa-line mono">WA {copy.whatsappDisplay}</div>
                <div className="ul-site-line mono">{copy.siteDisplay}</div>
              </div>

              <div className="ul-qr-col">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR ${copy.siteDisplay}`}
                    className="ul-qr-img"
                  />
                ) : (
                  <div className="ul-qr-placeholder mono">QR...</div>
                )}
                <div className="ul-qr-caption mono">{copy.qrCaption}</div>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );

  if (standalone) {
    return (
      <section className="section usage-label-standalone">
        <div className="container">{innerContent}</div>
      </section>
    );
  }

  return (
    <div
      className="label-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Instrucción de uso 10x10 cm"
    >
      {innerContent}
    </div>
  );
}
