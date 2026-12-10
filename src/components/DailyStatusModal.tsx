import { useEffect, useState } from 'react';
import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import {
  buildDailyPackWhatsAppCopy,
  buildLotDropPackPlan,
  generateDailyStatusPack,
  generateRandomDailyPackPlan,
  rerollSinglePillar,
  type DailyStatusPackPlan,
  type DailyStatusRenderResult,
  type StatusAudience,
  type StatusPillar,
} from '../utils/dailyStatusPng';
import { triggerBlobDownload } from '../utils/lotSummaryPng';
import { copyOrderText } from '../utils/whatsapp';

interface DailyStatusModalProps {
  config: InventoryConfig;
  lots: InventoryLot[];
  initialCustomImages?: Partial<Record<StatusPillar, string>>;
  initialFeaturedLotId?: string;
  onClose: () => void;
}

const AUDIENCE_LABELS: Record<StatusAudience, { es: string; en: string }> = {
  prospect: { es: 'Clientes nuevos', en: 'New clients' },
  client: { es: 'Clientes actuales', en: 'Current clients' },
  both: { es: 'Todos', en: 'Everyone' },
};

export function DailyStatusModal({
  config,
  lots,
  initialCustomImages,
  initialFeaturedLotId,
  onClose,
}: DailyStatusModalProps) {
  const [lang, setLang] = useState<Lang>('es');
  const [plan, setPlan] = useState<DailyStatusPackPlan>(() =>
    initialFeaturedLotId
      ? buildLotDropPackPlan(lots, config, initialFeaturedLotId)
      : generateRandomDailyPackPlan(lots, config),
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

  const resolvedImages: Partial<Record<StatusPillar, string>> = {
    ...plan.images,
    ...customImages,
  };

  const imgKey = `${resolvedImages.product || ''}|${resolvedImages.benefit || ''}|${resolvedImages.origin || ''}`;
  const styleKey = `${plan.styles.product}|${plan.styles.benefit}|${plan.styles.origin}`;
  const renderKey = `${lang}|${plan.selection.productIndex}|${plan.selection.benefitIndex}|${plan.selection.originIndex}|${styleKey}|${initialFeaturedLotId || ''}|${activeAvailCount}|${config.whatsappPhone}|${imgKey}`;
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
    void generateDailyStatusPack(plan.selection, config, lots, lang, {
      customImages: {
        ...plan.images,
        ...customImages,
      },
      styles: plan.styles,
      featuredLotId: initialFeaturedLotId,
      includeQr: false,
    })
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
  }, [plan, customImages, config, lots, lang, initialFeaturedLotId, renderKey]);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleShuffleAll = () => {
    setCustomImages({});
    setPlan((prev) => generateRandomDailyPackPlan(lots, config, prev));
  };

  const handleRerollPillar = (pillar: StatusPillar, mode: 'slide' | 'look') => {
    if (mode === 'slide') {
      setCustomImages((prev) => {
        if (!prev[pillar]) return prev;
        const next = { ...prev };
        delete next[pillar];
        return next;
      });
    }
    setPlan((prev) => rerollSinglePillar(pillar, prev, lots, config, mode));
  };

  const handleDownloadAll = async () => {
    if (items.length === 0 || downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (const item of items) {
        triggerBlobDownload(item.blob, item.filename);
        await new Promise((r) => window.setTimeout(r, 240));
      }
      flashNotice('✓ Los 3 PNG (9:16) están listos.');
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleCopyOne = async (item: DailyStatusRenderResult) => {
    if (!canCopyImage) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': item.blob })]);
      flashNotice(`✓ ${item.pillarLabel} copiado al portapapeles.`);
    } catch {
      flashNotice('No se pudo copiar la imagen; usa Descargar PNG.');
    }
  };

  const handleCopyCaption = async (item: DailyStatusRenderResult) => {
    const ok = await copyOrderText(item.caption);
    flashNotice(ok ? `✓ Texto para ${item.pillarLabel} copiado.` : 'No se pudo copiar el texto.');
  };

  const handleCopyBroadcast = async () => {
    const broadcastCopy = buildDailyPackWhatsAppCopy(
      plan.selection,
      config,
      lots,
      lang,
      initialFeaturedLotId,
    );
    const ok = await copyOrderText(broadcastCopy);
    flashNotice(ok ? '✓ Texto de difusión copiado.' : 'No se pudo copiar el texto.');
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
        text: item.caption,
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
      aria-label="Generador de estados diarios de WhatsApp"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wa-modal-dialog daily-status-dialog">
        <div className="wa-modal-header">
          <div>
            <span className="mono admin-step-tag">ESTADOS DE WHATSAPP · 9:16</span>
            <h3 className="wa-modal-title">3 estados listos para publicar</h3>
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
              ✕
            </button>
          </div>
        </div>

        <div className="daily-status-toolbar">
          <div className="daily-status-toolbar-left">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isRendering}
              onClick={handleShuffleAll}
            >
              🎲 Mezclar 3 estados
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isRendering || items.length === 0 || downloadingAll}
              onClick={() => void handleDownloadAll()}
            >
              {downloadingAll ? 'Descargando…' : '⬇ Descargar 3 PNG'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handleCopyBroadcast()}
            >
              💬 Copiar difusión
            </button>
          </div>
        </div>

        {notice && <div className="daily-notice-banner mono">{notice}</div>}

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
                    <article key={`${item.slideId}-${item.style}`} className="daily-status-card">
                      <div className="daily-status-card-head">
                        <div className="daily-card-meta-left">
                          <span className="mono daily-status-pillar">{item.pillarLabel}</span>
                          <span className={`mono daily-audience-pill is-${item.audience}`}>
                            {AUDIENCE_LABELS[item.audience][lang]}
                          </span>
                        </div>
                        <div className="daily-card-head-btns">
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
                              title="Volver a la foto verificada del tema"
                            >
                              ↺ Auto
                            </button>
                          )}
                          <button
                            type="button"
                            className="daily-status-swap mono"
                            onClick={() => handleRerollPillar(item.pillar, 'slide')}
                            title="Cambiar mensaje aleatorio de este pilar"
                          >
                            🎲 Otro
                          </button>
                          <button
                            type="button"
                            className="daily-status-swap mono"
                            onClick={() => handleRerollPillar(item.pillar, 'look')}
                            title="Cambiar estilo visual y foto compatible"
                          >
                            🎨 Diseño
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
                            flashNotice(`✓ Descargado: ${item.pillarLabel}`);
                          }}
                        >
                          ⬇ PNG
                        </button>
                        {canCopyImage && (
                          <button
                            type="button"
                            className="btn-wa-preview mono"
                            onClick={() => void handleCopyOne(item)}
                            title="Copiar imagen al portapapeles para WhatsApp Web"
                          >
                            📋 Img
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-wa-preview mono"
                          onClick={() => void handleCopyCaption(item)}
                          title="Copiar texto sugerido para acompañar este estado"
                        >
                          💬 Texto
                        </button>
                        {canShareFiles && (
                          <button
                            type="button"
                            className="btn-wa-preview mono"
                            onClick={() => void handleShareOne(item)}
                            title="Compartir directo en WhatsApp"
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
