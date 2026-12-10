import { useEffect, useMemo, useRef, useState } from 'react';
import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import {
  BENEFIT_SLIDES,
  CURATED_STATUS_IMAGES,
  DAILY_CAMPAIGN_PLAYBOOKS,
  ORIGIN_SLIDES,
  PRODUCT_SLIDES,
  STATUS_DESIGN_STYLES,
  buildDailyPackWhatsAppCopy,
  generateDailyStatusPack,
  getDefaultDailySelection,
  getDefaultDailyStyles,
  getNextDailySelection,
  type DailyStatusRenderResult,
  type DailyStatusSelection,
  type StatusDesignStyle,
  type StatusPillar,
} from '../utils/dailyStatusPng';
import { resolveLotImageUrl } from '../utils/lotCategories';
import { triggerBlobDownload } from '../utils/lotSummaryPng';
import { copyOrderText } from '../utils/whatsapp';

interface DailyStatusModalProps {
  config: InventoryConfig;
  lots: InventoryLot[];
  initialCustomImages?: Partial<Record<StatusPillar, string>>;
  initialPlaybookId?: string;
  initialFeaturedLotId?: string;
  onClose: () => void;
}

export function DailyStatusModal({
  config,
  lots,
  initialCustomImages,
  initialPlaybookId,
  initialFeaturedLotId,
  onClose,
}: DailyStatusModalProps) {
  const initialPlaybook = useMemo(
    () =>
      (initialPlaybookId
        ? DAILY_CAMPAIGN_PLAYBOOKS.find((p) => p.id === initialPlaybookId)
        : null) ?? null,
    [initialPlaybookId],
  );

  const defaultFeaturedLotId = useMemo(() => {
    if (initialFeaturedLotId && lots.some((l) => l.lotId === initialFeaturedLotId)) {
      return initialFeaturedLotId;
    }
    const firstAvail = lots.find(
      (l) => l.active && l.blocks.some((b) => b.status === 'disponible'),
    );
    return firstAvail?.lotId ?? lots[0]?.lotId ?? '';
  }, [initialFeaturedLotId, lots]);

  const [lang, setLang] = useState<Lang>('es');
  const [activePlaybookId, setActivePlaybookId] = useState<string>(
    initialPlaybook?.id ?? 'auto_daily',
  );
  const [selection, setSelection] = useState<DailyStatusSelection>(() =>
    initialPlaybook ? { ...initialPlaybook.selection } : getDefaultDailySelection(),
  );
  const [styles, setStyles] = useState<Record<StatusPillar, StatusDesignStyle>>(() =>
    initialPlaybook ? { ...initialPlaybook.styles } : getDefaultDailyStyles(),
  );
  const [globalStyleMode, setGlobalStyleMode] = useState<'mix' | StatusDesignStyle>('mix');
  const [featuredLotId, setFeaturedLotId] = useState<string>(defaultFeaturedLotId);
  const [includeQr, setIncludeQr] = useState<boolean>(true);

  const [customImages, setCustomImages] = useState<Partial<Record<StatusPillar, string>>>(
    () => initialCustomImages ?? {},
  );
  const [openPhotoPickerPillar, setOpenPhotoPickerPillar] = useState<StatusPillar | null>(null);
  const [broadcastOpen, setBroadcastOpen] = useState<boolean>(false);
  const uploadedObjectUrlsRef = useRef<string[]>([]);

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
  const styleKey = `${styles.product}|${styles.benefit}|${styles.origin}`;
  const renderKey = `${lang}|${selection.productIndex}|${selection.benefitIndex}|${selection.originIndex}|${styleKey}|${featuredLotId}|${includeQr}|${activeAvailCount}|${config.whatsappPhone}|${customKey}`;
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
    return () => {
      for (const url of uploadedObjectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      uploadedObjectUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void generateDailyStatusPack(selection, config, lots, lang, {
      customImages,
      styles,
      featuredLotId,
      includeQr,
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
  }, [selection, config, lots, lang, customImages, styles, featuredLotId, includeQr, renderKey]);

  const broadcastCopy = useMemo(
    () => buildDailyPackWhatsAppCopy(selection, config, lots, lang, featuredLotId),
    [selection, config, lots, lang, featuredLotId],
  );

  const lotGalleryImages = useMemo(
    () =>
      lots.map((lot) => ({
        id: `lot-${lot.lotId}`,
        src: resolveLotImageUrl(lot, config),
        label: `${lot.lotId} · ${lot.title[lang] || lot.title.es}`,
      })),
    [lots, config, lang],
  );

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? '' : prev));
    }, 3400);
  };

  const handleApplyPlaybook = (playbookId: string) => {
    const found = DAILY_CAMPAIGN_PLAYBOOKS.find((p) => p.id === playbookId);
    if (!found) return;
    setActivePlaybookId(found.id);
    setSelection({ ...found.selection });
    setStyles({ ...found.styles });
    setGlobalStyleMode('mix');
    flashNotice(`✓ Campaña activa: ${found.label[lang]}`);
  };

  const handleGlobalStyleChange = (mode: 'mix' | StatusDesignStyle) => {
    setGlobalStyleMode(mode);
    if (mode === 'mix') {
      setStyles(getDefaultDailyStyles());
    } else {
      setStyles({ product: mode, benefit: mode, origin: mode });
    }
  };

  const handleSelectSlide = (pillar: StatusPillar, index: number) => {
    setActivePlaybookId('custom');
    setSelection((prev) => {
      if (pillar === 'product') return { ...prev, productIndex: index };
      if (pillar === 'benefit') return { ...prev, benefitIndex: index };
      return { ...prev, originIndex: index };
    });
  };

  const handleCyclePillar = (pillar: StatusPillar) => {
    setActivePlaybookId('custom');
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

  const handleUploadCustomPhoto = (pillar: StatusPillar, file: File | undefined) => {
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    uploadedObjectUrlsRef.current.push(objUrl);
    setCustomImages((prev) => ({ ...prev, [pillar]: objUrl }));
    setOpenPhotoPickerPillar(null);
    flashNotice(`✓ Foto personalizada aplicada en ${pillar.toUpperCase()}.`);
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

  const handleCopyCaption = async (item: DailyStatusRenderResult) => {
    const ok = await copyOrderText(item.caption);
    flashNotice(
      ok
        ? `✓ Texto para ${item.pillarLabel} copiado.`
        : 'No se pudo copiar el texto.',
    );
  };

  const handleCopyBroadcast = async () => {
    const ok = await copyOrderText(broadcastCopy);
    flashNotice(
      ok
        ? '✓ Post completo para difusión / grupo de WhatsApp copiado.'
        : 'No se pudo copiar el texto.',
    );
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

  const activePlaybookObj = DAILY_CAMPAIGN_PLAYBOOKS.find((p) => p.id === activePlaybookId);

  return (
    <div
      className="wa-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Estudio diario de marketing para WhatsApp"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wa-modal-dialog daily-status-dialog">
        <div className="wa-modal-header">
          <div>
            <span className="mono admin-step-tag">
              ESTUDIO DIARIO DE WHATSAPP · 6 DISEÑOS · 24 TEMAS · 16 FOTOS (8 EN 9:16)
            </span>
            <h3 className="wa-modal-title">
              Pack diario de 3 estados: Producto, Beneficios y Zamora-Chinchipe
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

        {/* Playbooks & Quick Actions */}
        <div className="daily-status-playbooks">
          <div className="daily-playbook-pills" role="group" aria-label="Campañas predefinidas">
            {DAILY_CAMPAIGN_PLAYBOOKS.map((pb) => (
              <button
                key={pb.id}
                type="button"
                className={`daily-playbook-btn mono ${activePlaybookId === pb.id ? 'is-active' : ''}`}
                onClick={() => handleApplyPlaybook(pb.id)}
                title={pb.description[lang]}
              >
                {pb.label[lang]}
              </button>
            ))}
          </div>
          {activePlaybookObj && (
            <p className="daily-playbook-desc">{activePlaybookObj.description[lang]}</p>
          )}
        </div>

        {/* Style & Live Context Bar */}
        <div className="daily-status-toolbar">
          <div className="daily-status-toolbar-left">
            <button
              type="button"
              className="btn btn-primary daily-status-dl-all"
              disabled={isRendering || items.length === 0 || downloadingAll}
              onClick={() => void handleDownloadAll()}
            >
              {downloadingAll ? 'Descargando...' : '⬇ Descargar 3 PNG'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isRendering}
              onClick={() => {
                setActivePlaybookId('custom');
                setSelection((prev) => getNextDailySelection(prev));
              }}
            >
              🎲 3 nuevos temas
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handleCopyBroadcast()}
            >
              💬 Copiar post difusión
            </button>
          </div>

          <div className="daily-status-controls-right">
            <label className="daily-control-inline mono">
              <span>Estilo:</span>
              <select
                className="daily-control-select mono"
                value={globalStyleMode}
                onChange={(e) =>
                  handleGlobalStyleChange(e.target.value as 'mix' | StatusDesignStyle)
                }
              >
                <option value="mix">✦ Mix Editorial (3 distintos)</option>
                {STATUS_DESIGN_STYLES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label[lang]}
                  </option>
                ))}
              </select>
            </label>

            {lots.length > 0 && (
              <label className="daily-control-inline mono">
                <span>Lote vivo:</span>
                <select
                  className="daily-control-select mono"
                  value={featuredLotId}
                  onChange={(e) => setFeaturedLotId(e.target.value)}
                >
                  {lots.map((lot) => (
                    <option key={lot.lotId} value={lot.lotId}>
                      {lot.lotId} · {lot.blocks.filter((b) => b.status === 'disponible').length} disp.
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="daily-qr-toggle mono">
              <input
                type="checkbox"
                checked={includeQr}
                onChange={(e) => setIncludeQr(e.target.checked)}
              />
              <span>QR tienda</span>
            </label>
          </div>
        </div>

        {notice && (
          <div className="daily-notice-banner mono">{notice}</div>
        )}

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
                : items.map((item) => {
                    const pillarSlides =
                      item.pillar === 'product'
                        ? PRODUCT_SLIDES
                        : item.pillar === 'benefit'
                          ? BENEFIT_SLIDES
                          : ORIGIN_SLIDES;
                    const currentSlideIdx =
                      item.pillar === 'product'
                        ? selection.productIndex % PRODUCT_SLIDES.length
                        : item.pillar === 'benefit'
                          ? selection.benefitIndex % BENEFIT_SLIDES.length
                          : selection.originIndex % ORIGIN_SLIDES.length;
                    const pickerOpen = openPhotoPickerPillar === item.pillar;

                    return (
                      <article key={item.slideId} className="daily-status-card">
                        <div className="daily-status-card-head">
                          <span className="mono daily-status-pillar">{item.pillarLabel}</span>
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
                                title="Volver a la foto base del tema"
                              >
                                ↺ Base
                              </button>
                            )}
                            <button
                              type="button"
                              className={`daily-status-swap mono ${pickerOpen ? 'is-active' : ''}`}
                              onClick={() =>
                                setOpenPhotoPickerPillar((prev) =>
                                  prev === item.pillar ? null : item.pillar,
                                )
                              }
                              title="Elegir entre 16 fotos curadas o subir una foto propia"
                            >
                              🖼 Foto
                            </button>
                            <button
                              type="button"
                              className="daily-status-swap mono"
                              onClick={() => handleCyclePillar(item.pillar)}
                              title="Siguiente tema de esta categoría"
                            >
                              ↻
                            </button>
                          </div>
                        </div>

                        {/* Per-Card Topic + Design Style selectors */}
                        <div className="daily-card-selectors">
                          <select
                            aria-label={`Tema para ${item.pillarLabel}`}
                            className="daily-card-select"
                            value={currentSlideIdx}
                            onChange={(e) =>
                              handleSelectSlide(item.pillar, Number(e.target.value))
                            }
                          >
                            {pillarSlides.map((s, idx) => (
                              <option key={s.id} value={idx}>
                                {idx + 1}. {s[lang].headline.replace(/\n/g, ' ')}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label={`Diseño para ${item.pillarLabel}`}
                            className="daily-card-select mono"
                            value={styles[item.pillar]}
                            onChange={(e) => {
                              const nextStyle = e.target.value as StatusDesignStyle;
                              setGlobalStyleMode('mix');
                              setStyles((prev) => ({ ...prev, [item.pillar]: nextStyle }));
                            }}
                          >
                            {STATUS_DESIGN_STYLES.map((st) => (
                              <option key={st.id} value={st.id}>
                                Diseño: {st.shortLabel[lang]}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Expandable 16-Photo + Lot Photos + File Upload Drawer */}
                        {pickerOpen && (
                          <div className="daily-photo-picker">
                            <div className="daily-photo-picker-head">
                              <span className="mono">SELECCIONA FOTO (16+ CURADAS)</span>
                              <label className="daily-upload-btn mono">
                                📁 Subir foto
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) =>
                                    handleUploadCustomPhoto(item.pillar, e.target.files?.[0])
                                  }
                                />
                              </label>
                            </div>
                            <div className="daily-photo-thumbs">
                              {lotGalleryImages.map((lg) => (
                                <button
                                  key={lg.id}
                                  type="button"
                                  className={`daily-photo-thumb-btn ${
                                    customImages[item.pillar] === lg.src ? 'is-selected' : ''
                                  }`}
                                  onClick={() => {
                                    setCustomImages((prev) => ({ ...prev, [item.pillar]: lg.src }));
                                    setOpenPhotoPickerPillar(null);
                                  }}
                                  title={lg.label}
                                >
                                  <img src={lg.src} alt={lg.label} loading="lazy" />
                                  <span className="daily-thumb-badge mono">LOTE</span>
                                </button>
                              ))}
                              {CURATED_STATUS_IMAGES.map((imgItem) => {
                                const activeSrc = customImages[item.pillar] || item.imageUsed;
                                const isSelected = activeSrc === imgItem.src;
                                return (
                                  <button
                                    key={imgItem.id}
                                    type="button"
                                    className={`daily-photo-thumb-btn ${isSelected ? 'is-selected' : ''}`}
                                    onClick={() => {
                                      setCustomImages((prev) => ({
                                        ...prev,
                                        [item.pillar]: imgItem.src,
                                      }));
                                      setOpenPhotoPickerPillar(null);
                                    }}
                                    title={imgItem.label[lang]}
                                  >
                                    <img src={imgItem.src} alt={imgItem.label[lang]} loading="lazy" />
                                    {imgItem.aspect === '9:16' && (
                                      <span className="daily-thumb-badge is-vertical mono">9:16</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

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
                            title="Copiar texto con gancho listo para acompañar este estado"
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

                        <div className="daily-card-caption-preview">
                          <span className="mono daily-caption-k">TEXTO SUGERIDO PARA ESTE ESTADO</span>
                          <p className="daily-caption-text">{item.caption}</p>
                        </div>
                      </article>
                    );
                  })}
            </div>
          )}

          {/* Daily Broadcast Post Drawer */}
          <div className="daily-broadcast-box">
            <div className="daily-broadcast-head">
              <div>
                <span className="mono daily-caption-k">
                  TEXTO COMPLETO PARA LISTA DE DIFUSIÓN, GRUPOS O CANAL DE WHATSAPP
                </span>
                <p className="daily-broadcast-sub">
                  Resume los 3 estados del pack actual + bloques disponibles hoy en vivo (sin precios /kg).
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="daily-status-swap mono"
                  onClick={() => setBroadcastOpen((v) => !v)}
                >
                  {broadcastOpen ? '▲ Ocultar texto' : '▼ Ver texto completo'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void handleCopyBroadcast()}
                >
                  📋 Copiar post completo WA
                </button>
              </div>
            </div>
            {broadcastOpen && <pre className="daily-broadcast-pre">{broadcastCopy}</pre>}
          </div>
        </div>
      </div>
    </div>
  );
}
