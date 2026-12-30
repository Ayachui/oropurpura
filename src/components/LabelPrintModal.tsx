import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type {
  InventoryBlock,
  InventoryConfig,
  InventoryLot,
  Lang,
} from '../types/inventory';
import {
  analyzeCanvasCmykInk,
  getStickerPalette,
  type CmykInkReport,
  type StickerPrintTheme,
} from '../utils/labelInkPalette';
import {
  buildBlockLabelData,
  downloadBlockLabelPng,
  renderBlockLabelCanvas,
} from '../utils/labelPng';
import { StickerCrestSvg, StickerInkPanel } from './StickerInkPanel';

interface LabelPrintModalProps {
  lot: InventoryLot | null;
  block: InventoryBlock | null;
  config: Pick<InventoryConfig, 'pricePerGramUsd'>;
  onClose: () => void;
}

export function LabelPrintModal({ lot, block, config, onClose }: LabelPrintModalProps) {
  const [lang, setLang] = useState<Lang>('es');
  const [theme, setTheme] = useState<StickerPrintTheme>('brand');
  const [showPrice, setShowPrice] = useState<boolean>(true);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [inkReport, setInkReport] = useState<CmykInkReport | null>(null);
  const [pngBusy, setPngBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  const data =
    lot && block ? buildBlockLabelData(lot, block, config, { lang, theme, showPrice }) : null;
  const palette = getStickerPalette(theme);
  const traceUrl = data?.traceUrl || '';

  useEffect(() => {
    if (!traceUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(traceUrl, {
      width: 266,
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
  }, [traceUrl, palette.qrInk]);

  useEffect(() => {
    if (!lot || !block) return;
    let cancelled = false;
    void renderBlockLabelCanvas(lot, block, config, { lang, theme, showPrice })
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
  }, [lot, block, config, lang, theme, showPrice]);

  if (!lot || !block || !data) return null;

  const handleDownloadPng = async () => {
    setPngBusy(true);
    setFeedback('');
    try {
      await downloadBlockLabelPng(lot, block, config, { lang, theme, showPrice });
      setFeedback(
        lang === 'es'
          ? '✓ PNG 1200×1200 px (10×10 cm @ 300 DPI) descargado.'
          : '✓ 1200×1200 px PNG (10×10 cm @ 300 DPI) downloaded.',
      );
      window.setTimeout(() => setFeedback(''), 3500);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo generar el PNG.');
    } finally {
      setPngBusy(false);
    }
  };

  return (
    <div
      className="label-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Etiqueta 10x10 cm"
    >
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
              ETIQUETA VARIABLE 10 × 10 CM (100 × 100 MM) · ECO-CMYK
            </div>
            <h2 className="usage-label-panel-title">
              {lot.lotId} · {block.blockId} ({block.weight_g} g)
            </h2>
          </div>
          <div className="label-modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cerrar ✕
            </button>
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

          <div className="usage-label-control-group">
            <span className="usage-label-control-k mono">PRECIO</span>
            <div className="usage-label-seg" role="group" aria-label="Mostrar precio en etiqueta">
              <button
                type="button"
                className={`usage-label-seg-btn mono ${showPrice ? 'is-active' : ''}`}
                aria-pressed={showPrice}
                onClick={() => setShowPrice(true)}
              >
                Visible
              </button>
              <button
                type="button"
                className={`usage-label-seg-btn mono ${!showPrice ? 'is-active' : ''}`}
                aria-pressed={!showPrice}
                onClick={() => setShowPrice(false)}
              >
                Oculto
              </button>
            </div>
          </div>

          <div className="usage-label-export-actions">
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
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
          Formato exacto 100 × 100 mm (1200 × 1200 px @ 300 DPI) · Papel #FFFFFF sin fondo de tinta.
          {feedback && <span className="usage-label-feedback"> · {feedback}</span>}
        </p>

        <StickerInkPanel lang={lang} theme={theme} inkReport={inkReport} />

        {/* Printable 10x10 cm Block Label */}
        <div className="label-10x10-stage">
          <div className="label-scale-wrap">
            <div
              id="printable-label-10x10"
              className={`label-10x10 ${theme === 'thermal' ? 'is-thermal' : ''}`}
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

              <div className="label-top-band">
                <div className="label-brand-wrap">
                  <StickerCrestSvg color={palette.purple} className="label-crest" />
                  <div>
                    <div className="label-brand">{data.brand}</div>
                    <div className="label-subbrand">{data.subbrand}</div>
                  </div>
                </div>
                <div className="label-lot-box mono">
                  <div className="label-lot-id">{data.lotId}</div>
                  <div className="label-block-seq">
                    {data.blockId} · {data.blockSequence}
                  </div>
                </div>
              </div>

              <div className="label-cat-band">
                <div className="label-cat-top">
                  <span
                    className="label-cat-pill"
                    style={{
                      color: data.categoryAccent,
                      borderColor: data.categoryAccent,
                    }}
                  >
                    {data.categoryPillText}
                  </span>
                  <span className="label-alt-ed mono">
                    {data.altitude} · {data.editionLabel}
                  </span>
                </div>
                <div className="label-lot-title">{data.title}</div>
              </div>

              <div className="label-mid-grid">
                <div className="label-weight-col">
                  <div className="label-field-label mono">{data.weightKicker}</div>
                  <div className="label-weight-val">
                    {data.weightGrams} <span>g</span>
                  </div>
                  {data.showPrice ? (
                    <div className="label-price-row">
                      <span className="label-price-val">{data.priceFormatted} USD</span>
                      <span className="label-servings-inline"> · {data.servingsLabel}</span>
                    </div>
                  ) : (
                    <div className="label-price-row">
                      <span className="label-price-val">{data.servingsLabel}</span>
                      <span className="label-edition-inline"> · {data.editionLabel}</span>
                    </div>
                  )}
                  <div className="label-process-box">
                    <div className="label-process-tag">{data.processLine1}</div>
                    <div className="label-process-sub">{data.processLine2}</div>
                  </div>
                </div>

                <div className="label-qr-col">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR ${data.lotId} ${data.blockId}`}
                      className="label-qr-img"
                    />
                  ) : (
                    <div className="label-qr-placeholder mono">QR...</div>
                  )}
                  <div className="label-qr-caption mono">{data.qrTitle}</div>
                  <div className="label-qr-sub mono">{data.qrSub}</div>
                </div>
              </div>

              <div className="label-formula-box">
                <div className="label-ingredients-kicker mono">{data.ingredientsKicker}</div>
                <div className="label-formula-text">{data.formula}</div>
                {data.tastingNotes && (
                  <div className="label-notes-text">
                    <span className="label-notes-k mono">{data.notesLabel} </span>
                    <span>{data.tastingNotes}</span>
                  </div>
                )}
              </div>

              <div className="label-footer-grid">
                <div className="label-foot-row">
                  <span className="label-foot-k is-emerald mono">{data.originLabel} </span>
                  <span className="label-foot-v">{data.originValue}</span>
                </div>
                <div className="label-foot-row">
                  <span className="label-foot-k is-gold mono">{data.prepLabel} </span>
                  <span className="label-foot-v">{data.prepValue}</span>
                </div>
                <div className="label-foot-row">
                  <span className="label-foot-k is-purple mono">{data.storageLabel} </span>
                  <span className="label-foot-v is-muted">{data.storageValue}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
