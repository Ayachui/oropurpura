import { useEffect, useState } from 'react';
import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import {
  BENEFIT_SLIDES,
  ORIGIN_SLIDES,
  PRODUCT_SLIDES,
  generateDailyStatusPack,
  getDefaultDailySelection,
  getNextDailySelection,
  type DailyStatusRenderResult,
  type DailyStatusSelection,
  type StatusPillar,
} from '../utils/dailyStatusPng';
import { triggerBlobDownload } from '../utils/lotSummaryPng';

interface DailyStatusModalProps {
  config: InventoryConfig;
  lots: InventoryLot[];
  initialCustomImages?: Partial<Record<StatusPillar, string>>;
  onClose: () => void;
}

export function DailyStatusModal({
  config,
  lots,
  initialCustomImages,
  onClose,
}: DailyStatusModalProps) {
  const [lang, setLang] = useState<Lang>('es');
  const [selection, setSelection] = useState<DailyStatusSelection>(() =>
    getDefaultDailySelection(),
  );
  const [customImages, setCustomImages] = useState<Partial<Record<StatusPillar, string>>>(
    () => initialCustomImages ?? {},
  );
  const [renderState, setRenderState] = useState<{
    key: string;
    items: DailyStatusRenderResult[];
    error: string;
  }>({
    key: '',
    items: [],
    error: '',
  });
  const [notice, setNotice] = useState<string>('');
  const [downloadingAll, setDownloadingAll] = useState<boolean>(false);

  const canCopyImage =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard && 'write' in navigator.clipboard) &&
    typeof window !== 'undefined' &&
    'ClipboardItem' in window;

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';

  const activeAvailCount = lots
    .filter((l) => l.active)
    .reduce((sum, l) => sum + l.blocks.filter((b) => b.status === 'disponible').length, 0);

  const customKey = `${customImages.product || ''}|${customImages.benefit || ''}|${customImages.origin || ''}`;
  const renderKey = `${lang}|${selection.productIndex}|${selection.benefitIndex}|${selection.originIndex}|${activeAvailCount}|${config.whatsappPhone}|${customKey}`;
  const isRendering = renderState.key !== renderKey;
  const items = isRendering ? [] : renderState.items;
  const errorMsg = isRendering ? '' : renderState.error;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    void generateDailyStatusPack(selection, config, lots, lang, customImages)
      .then((res) => {
        if (cancelled) return;
        setRenderState({ key: renderKey, items: res, error: '' });
      })
      .catch((err) => {
        if (cancelled) return;
        setRenderState({
          key: renderKey,
          items: [],
          error: err instanceof Error ? err.message : 'Error al generar los 3 estados.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [selection, config, lots, lang, customImages, renderKey]);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleCyclePillar = (pillar: StatusPillar) => {
    setSelection((prev) => {
      if (pillar === 'product') {
        return { ...prev, productIndex: (prev.productIndex + 1) % PRODUCT_SLIDES.length };
      }
      if (pillar === 'benefit') {
        return { ...prev, benefitIndex: (prev.benefitIndex + 1) % BENEFIT_SLIDES.length };
      }
      return { ...prev, originIndex: (prev.originIndex + 1) % ORIGIN_SLIDES.length };
    });
  };

  const handleDownloadAll = async () => {
    if (items.length === 0 || downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (const item of items) {
        triggerBlobDownload(item.blob, item.filename);
        await new Promise((r) => window.setTimeout(r, 260));
      }
      flashNotice('✓ Las 3 imágenes de estado (9:16) se han descargado.');
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleCopyOne = async (item: DailyStatusRenderResult) => {
    if (!canCopyImage) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': item.blob })]);
      flashNotice(`✓ ${item.pillarLabel} copiada al portapapeles.`);
    } catch {
      flashNotice('No se pudo copiar la imagen; usa Descargar PNG.');
    }
  };

  const handleShareOne = async (item: DailyStatusRenderResult) => {
    if (!canShareFiles) return;
    try {
      const file = new File([item.blob], item.filename, { type: 'image/png' });
      if (!navigator.canShare({ files: [file] })) {
        triggerBlobDownload(item.blob, item.filename);
        return;
      }
      await navigator.share({
        title: `ORO PÚRPURA - ${item.pillarLabel}`,
        files: [file],
      });
    } catch {
      // User cancelled share
    }
  };

  return (
    <div
      className="wa-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Generador de 3 estados diarios para WhatsApp"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wa-modal-dialog daily-status-dialog">
        <div className="wa-modal-header">
          <div>
            <span className="mono admin-step-tag">
              ESTADOS DIARIOS DE WHATSAPP · FORMATO 9:16 (1080×1920)
            </span>
            <h3 className="wa-modal-title">
              Pack diario de 3 imágenes: Producto, Beneficios y Zamora-Chinchipe
            </h3>
          </div>
          <div className="wa-modal-header-right">
            <div className="wa-lang-switch" role="group" aria-label="Idioma de los estados">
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
              aria-label="Cerrar"
            >
              ✕ Cerrar
            </button>
          </div>
        </div>

        <div className="daily-status-toolbar">
          <div className="daily-status-toolbar-left">
            <button
              type="button"
              className="btn btn-primary daily-status-dl-all"
              disabled={isRendering || items.length === 0 || downloadingAll}
              onClick={() => void handleDownloadAll()}
            >
              {downloadingAll ? 'Descargando...' : '⬇ Descargar las 3 imágenes PNG'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isRendering}
              onClick={() => setSelection((prev) => getNextDailySelection(prev))}
            >
              🎲 Otra combinación (3 nuevas)
            </button>
          </div>
          {notice && <span className="wa-status-notice mono">{notice}</span>}
        </div>

        <div className="daily-status-body">
          {errorMsg ? (
            <div className="wa-preview-error mono">{errorMsg}</div>
          ) : (
            <div className="daily-status-grid">
              {isRendering
                ? [0, 1, 2].map((idx) => (
                    <div key={idx} className="daily-status-card">
                      <div className="daily-status-stage-loading mono">
                        Renderizando estado 0{idx + 1}…
                      </div>
                    </div>
                  ))
                : items.map((item) => (
                    <article key={item.slideId} className="daily-status-card">
                      <div className="daily-status-card-head">
                        <span className="mono daily-status-pillar">{item.pillarLabel}</span>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          {customImages[item.pillar] && (
                            <button
                              type="button"
                              className="daily-status-swap mono"
                              onClick={() =>
                                setCustomImages((prev) => {
                                  const next = { ...prev };
                                  delete next[item.pillar];
                                  return next;
                                })
                              }
                              title="Volver a la foto base del tema"
                            >
                              ↺ Base
                            </button>
                          )}
                          <button
                            type="button"
                            className="daily-status-swap mono"
                            onClick={() => handleCyclePillar(item.pillar)}
                            title="Cambiar solo esta imagen por otro tema de la misma categoría"
                          >
                            ↻ Cambiar
                          </button>
                        </div>
                      </div>

                      <div className="daily-status-stage">
                        <img
                          src={item.dataUrl}
                          alt={`${item.pillarLabel} - ${item.title}`}
                          className="daily-status-img"
                        />
                      </div>

                      <div className="daily-status-card-actions">
                        <button
                          type="button"
                          className="btn-wa-card mono daily-status-btn-grow"
                          onClick={() => {
                            triggerBlobDownload(item.blob, item.filename);
                            flashNotice(`✓ Descargada: ${item.pillarLabel}`);
                          }}
                        >
                          ⬇ Descargar PNG
                        </button>
                        {canCopyImage && (
                          <button
                            type="button"
                            className="btn-wa-preview mono"
                            onClick={() => void handleCopyOne(item)}
                            title="Copiar imagen al portapapeles"
                          >
                            📋 Copiar
                          </button>
                        )}
                        {canShareFiles && (
                          <button
                            type="button"
                            className="btn-wa-preview mono"
                            onClick={() => void handleShareOne(item)}
                            title="Compartir en WhatsApp"
                          >
                            📲
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
