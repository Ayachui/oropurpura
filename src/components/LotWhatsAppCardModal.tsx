import { useEffect, useState } from 'react';
import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import {
  buildLotWhatsAppCaption,
  generateLotWhatsAppImage,
  triggerBlobDownload,
  type LotWhatsAppImageResult,
} from '../utils/lotSummaryPng';
import { copyOrderText } from '../utils/whatsapp';

interface LotWhatsAppCardModalProps {
  lot: InventoryLot;
  config: InventoryConfig;
  initialLang?: Lang;
  onClose: () => void;
}

export function LotWhatsAppCardModal({
  lot,
  config,
  initialLang = 'es',
  onClose,
}: LotWhatsAppCardModalProps) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [renderState, setRenderState] = useState<{
    key: string;
    result: LotWhatsAppImageResult | null;
    error: string;
    canShareFile: boolean;
  }>({
    key: '',
    result: null,
    error: '',
    canShareFile: false,
  });
  const [statusNotice, setStatusNotice] = useState<string>('');

  const canCopyImage =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard && 'write' in navigator.clipboard) &&
    typeof window !== 'undefined' &&
    'ClipboardItem' in window;

  const currentRenderKey = `${lot.lotId}|${lang}|${lot.imageUrl || ''}|${lot.pricePerKgUsd || ''}|${lot.blocks
    .map((b) => `${b.blockId}:${b.weight_g}:${b.status}`)
    .join(',')}`;

  const rendering = renderState.key !== currentRenderKey;
  const imageResult = rendering ? null : renderState.result;
  const errorMsg = rendering ? '' : renderState.error;
  const canShareFile = rendering ? false : renderState.canShareFile;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    void generateLotWhatsAppImage(lot, config, { lang })
      .then((res) => {
        if (cancelled) return;
        let shareable = false;
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
            const testFile = new File([res.blob], res.filename, { type: 'image/png' });
            shareable = navigator.canShare({ files: [testFile] });
          }
        } catch {
          shareable = false;
        }
        setRenderState({
          key: currentRenderKey,
          result: res,
          error: '',
          canShareFile: shareable,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setRenderState({
          key: currentRenderKey,
          result: null,
          error:
            err instanceof Error
              ? err.message
              : 'Error al generar la tarjeta vertical del lote.',
          canShareFile: false,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [lot, config, lang, currentRenderKey]);

  const showTempNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleDownload = () => {
    if (!imageResult) return;
    triggerBlobDownload(imageResult.blob, imageResult.filename);
    showTempNotice(`✓ Descargado: ${imageResult.filename}`);
  };

  const handleCopyImage = async () => {
    if (!imageResult || !canCopyImage) return;
    try {
      const item = new ClipboardItem({ 'image/png': imageResult.blob });
      await navigator.clipboard.write([item]);
      showTempNotice('✓ Imagen copiada - pega con Ctrl+V / Cmd+V en WhatsApp Web.');
    } catch {
      showTempNotice('No se pudo copiar la imagen al portapapeles; usa Descargar PNG.');
    }
  };

  const handleShareNative = async () => {
    if (!imageResult || !canShareFile) return;
    try {
      const file = new File([imageResult.blob], imageResult.filename, { type: 'image/png' });
      const caption = buildLotWhatsAppCaption(lot, config, lang);
      await navigator.share({
        title: `ORO PÚRPURA - ${lot.lotId}`,
        text: caption,
        files: [file],
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const handleCopyCaption = async () => {
    const caption = buildLotWhatsAppCaption(lot, config, lang);
    const ok = await copyOrderText(caption);
    showTempNotice(
      ok
        ? '✓ Texto con precios copiado para pegar en WhatsApp.'
        : 'No se pudo copiar el texto.',
    );
  };

  const captionPreview = buildLotWhatsAppCaption(lot, config, lang);

  return (
    <div
      className="wa-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Tarjeta WhatsApp ${lot.lotId}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wa-modal-dialog">
        <div className="wa-modal-header">
          <div>
            <span className="mono admin-step-tag">TARJETA VERTICAL PARA WHATSAPP</span>
            <h3 className="wa-modal-title">
              {lot.lotId} - {lot.title[lang] || lot.title.es}
            </h3>
          </div>
          <div className="wa-modal-header-right">
            <div className="wa-lang-switch" role="group" aria-label="Idioma de la tarjeta">
              <button
                type="button"
                className={`wa-lang-btn mono ${lang === 'es' ? 'is-active' : ''}`}
                onClick={() => setLang('es')}
              >
                ES
              </button>
              <button
                type="button"
                className={`wa-lang-btn mono ${lang === 'en' ? 'is-active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              className="wa-modal-close mono"
              onClick={onClose}
              aria-label="Cerrar vista previa"
            >
              ✕ Cerrar
            </button>
          </div>
        </div>

        <div className="wa-modal-body">
          <div className="wa-preview-stage">
            {rendering ? (
              <div className="wa-preview-loading mono">Renderizando tarjeta 1080×1920…</div>
            ) : errorMsg ? (
              <div className="wa-preview-error mono">{errorMsg}</div>
            ) : imageResult ? (
              <img
                src={imageResult.dataUrl}
                alt={`Resumen vertical ${lot.lotId}`}
                className="wa-preview-img"
              />
            ) : null}
          </div>

          <div className="wa-modal-sidebar">
            {imageResult && (
              <div className="wa-meta-strip mono">
                <span>
                  {imageResult.width}×{imageResult.height} px
                </span>
                <span>·</span>
                <span>
                  {imageResult.availableCount}{' '}
                  {imageResult.availableCount === 1 ? 'bloque disp.' : 'bloques disp.'}
                </span>
              </div>
            )}

            <div className="wa-action-stack">
              <button
                type="button"
                className="btn btn-primary wa-action-btn"
                disabled={rendering || !imageResult}
                onClick={handleDownload}
              >
                ⬇ Descargar imagen PNG ({lang.toUpperCase()})
              </button>

              {canShareFile && (
                <button
                  type="button"
                  className="btn btn-secondary wa-action-btn"
                  disabled={rendering || !imageResult}
                  onClick={() => void handleShareNative()}
                >
                  📲 Compartir directo en WhatsApp ↗
                </button>
              )}

              {canCopyImage && (
                <button
                  type="button"
                  className="btn btn-secondary wa-action-btn"
                  disabled={rendering || !imageResult}
                  onClick={() => void handleCopyImage()}
                >
                  📋 Copiar imagen (pegar en WhatsApp Web)
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary wa-action-btn"
                onClick={() => void handleCopyCaption()}
              >
                💬 Copiar texto resumen con precios
              </button>
            </div>

            {statusNotice && <p className="wa-status-notice mono">{statusNotice}</p>}

            <div className="wa-caption-box">
              <span className="mono wa-caption-label">
                TEXTO OPCIONAL PARA ACOMPAÑAR LA IMAGEN:
              </span>
              <pre className="wa-caption-pre">{captionPreview}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
