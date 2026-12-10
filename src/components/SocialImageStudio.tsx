import { useMemo, useState } from 'react';
import type { InventoryConfig, InventoryLot, LotCategoryId } from '../types/inventory';
import { readStoredAdminToken } from '../utils/adminAuth';
import {
  SOCIAL_SCENE_PRESETS,
  buildClientEquatorialPrompt,
  type EquatorialAspectRatio,
  type EquatorialTemplateMode,
  type SocialScenePreset,
} from '../utils/equatorialHelioPrompts';
import { generateOroSocialImage } from '../utils/incaTrailLots';
import { LOT_CATEGORIES, LOT_CATEGORY_ORDER, resolveLotCategory } from '../utils/lotCategories';
import type { StatusPillar } from '../utils/dailyStatusPng';
import { copyOrderText, resolveLotPricePerKg } from '../utils/whatsapp';

interface SocialImageStudioProps {
  lots: InventoryLot[];
  config: InventoryConfig;
  onApplyToLot: (lotId: string, imageUrl: string, promptSummary?: string) => Promise<boolean> | void;
  onSendToDailyStatus: (pillar: StatusPillar, imageUrl: string) => void;
}

const TEMPLATE_OPTIONS: Array<{
  id: EquatorialTemplateMode;
  label: string;
  hint: string;
}> = [
  {
    id: 'hero_scroll',
    label: '1. Hero & Scroll-Stopper (Deseo sensorial)',
    hint: 'Vaso borosilicato humeante ciruela-malva + cáustica violeta + trozos + nibs',
  },
  {
    id: 'ritual_lifestyle',
    label: '2. Ritual & Lifestyle (Sin cámara)',
    hint: 'Manos artesanales partiendo bloque con cuchillo de acero inoxidable + vaso',
  },
  {
    id: 'lot_card',
    label: '3. Producto por Rareza (Tier 1–4)',
    hint: 'Piedra andina clara + porcelana mineral #F4F2F7 + botánicos del lote',
  },
];

const ASPECT_OPTIONS: Array<{
  id: EquatorialAspectRatio;
  label: string;
  platform: string;
}> = [
  { id: '9:16', label: '9:16 Vertical', platform: 'TikTok / Reels / Estados WA' },
  { id: '4:5', label: '4:5 Retrato', platform: 'Instagram / Facebook Feed' },
  { id: '16:9', label: '16:9 Panorámico', platform: 'Hero Web / Facebook Cover' },
  { id: '4:3', label: '4:3 Editorial', platform: 'Vitrina /bloques' },
];

export function SocialImageStudio({
  lots,
  config,
  onApplyToLot,
  onSendToDailyStatus,
}: SocialImageStudioProps) {
  const [templateMode, setTemplateMode] = useState<EquatorialTemplateMode>('hero_scroll');
  const [aspectRatio, setAspectRatio] = useState<EquatorialAspectRatio>('9:16');
  const [selectedLotId, setSelectedLotId] = useState<string>(lots[0]?.lotId || '');
  const [categoryOverride, setCategoryOverride] = useState<LotCategoryId>('edicion');
  const [botanicalsText, setBotanicalsText] = useState<string>(
    lots[0]?.formula.es ||
      'Hojas frescas de hierba luisa con gotas de rocío, pétalos de hibisco y vainilla amazónica',
  );
  const [customAngle, setCustomAngle] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [applyingLot, setApplyingLot] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [generatedUrl, setGeneratedUrl] = useState<string>('');
  const [generatedSummary, setGeneratedSummary] = useState<string>('');
  const [showPrompt, setShowPrompt] = useState<boolean>(false);

  const selectedLot = lots.find((l) => l.lotId === selectedLotId) ?? null;
  const activePlatform =
    ASPECT_OPTIONS.find((opt) => opt.id === aspectRatio)?.platform ?? 'TikTok / Reels';

  const effectiveCategoryId: LotCategoryId = selectedLot
    ? resolveLotCategory(selectedLot, config).id
    : categoryOverride;

  const livePrompt = useMemo(
    () =>
      buildClientEquatorialPrompt({
        templateMode,
        aspectRatio,
        categoryId: effectiveCategoryId,
        formulaOrBotanicals: botanicalsText,
        tastingNotes: selectedLot?.tastingNotes.es,
        customAngle,
      }),
    [templateMode, aspectRatio, effectiveCategoryId, botanicalsText, selectedLot, customAngle],
  );

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  const handleSelectLot = (nextId: string) => {
    setSelectedLotId(nextId);
    const found = lots.find((l) => l.lotId === nextId);
    if (found) {
      setCategoryOverride(resolveLotCategory(found, config).id);
      setBotanicalsText(found.formula.es);
    }
  };

  const handleApplyScenePreset = (preset: SocialScenePreset) => {
    setActivePresetId(preset.id);
    setTemplateMode(preset.templateMode);
    setAspectRatio(preset.aspectRatio);
    setBotanicalsText(preset.botanicalsText);
    setCustomAngle(preset.customAngle);
    flashNotice(`✓ Escena lista: ${preset.label}. Pulsa Generar foto social.`);
  };

  const handleGenerate = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await generateOroSocialImage({
        templateMode,
        aspectRatio,
        platformLabel: activePlatform,
        categoryId: effectiveCategoryId,
        pricePerKgUsd: selectedLot ? resolveLotPricePerKg(selectedLot, config) : undefined,
        botanicalsText: botanicalsText.trim() || undefined,
        customAngleNote: customAngle.trim() || undefined,
        lotId: selectedLot?.lotId || undefined,
        adminToken: readStoredAdminToken() || undefined,
      });

      if (res.ok && res.imageUrl) {
        setGeneratedUrl(res.imageUrl);
        setGeneratedSummary(res.promptSummary || '');
        flashNotice(`✓ Imagen IA generada (${aspectRatio} · ${activePlatform}).`);
      } else {
        setErrorMsg(res.error || 'No se pudo generar la imagen para redes sociales.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPrompt = async () => {
    const ok = await copyOrderText(livePrompt);
    flashNotice(ok ? '✓ Prompt Equatorial Helio-Realism copiado.' : 'No se pudo copiar.');
  };

  const handleCopyUrl = async () => {
    if (!generatedUrl) return;
    const ok = await copyOrderText(generatedUrl);
    flashNotice(ok ? '✓ URL de imagen copiada.' : 'No se pudo copiar la URL.');
  };

  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <div>
          <span className="mono admin-step-tag">
            ESTUDIO SOCIAL EQUATORIAL HELIO-REALISM · TIKTOK, REELS, FACEBOOK &amp; WA
          </span>
          <h2 className="admin-card-title">
            Generador IA de fotos editoriales para redes sociales (sin cámara)
          </h2>
          <p className="office-marketing-desc" style={{ marginTop: '6px', marginBottom: 0 }}>
            Usa el estilo calibrado <strong>Equatorial Helio-Realism</strong> (porcelana mineral
            fría <code>#F4F2F7</code>, piedra andina clara, cáusticas violeta-malva en borosilicato,
            pasta violeta-ciruela pura (sin tonos marrones) y nibs 100% púrpuras sin cascarilla ni
            impurezas).
          </p>
        </div>
        <button
          type="button"
          className="btn-back-home mono"
          onClick={() => setShowPrompt((v) => !v)}
        >
          {showPrompt ? 'Ocultar prompt' : 'Ver / copiar prompt'}
        </button>
      </div>

      <div className="social-presets-bar">
        <span className="mono admin-label" style={{ marginBottom: '6px', display: 'block' }}>
          ESCENAS RÁPIDAS 9:16 PARA ESTADOS DE WHATSAPP (1 CLIC):
        </span>
        <div className="social-presets-pills">
          {SOCIAL_SCENE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`daily-playbook-btn mono ${activePresetId === preset.id ? 'is-active' : ''}`}
              onClick={() => handleApplyScenePreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-form-grid">
        <div className="admin-field">
          <label htmlFor="social-template-select" className="mono admin-label">
            1. Plantilla visual (Equatorial Helio-Realism)
          </label>
          <select
            id="social-template-select"
            className="admin-input"
            value={templateMode}
            onChange={(e) => setTemplateMode(e.target.value as EquatorialTemplateMode)}
          >
            {TEMPLATE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="mono" style={{ margin: '6px 0 0', fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
            {TEMPLATE_OPTIONS.find((t) => t.id === templateMode)?.hint}
          </p>
        </div>

        <div className="admin-field">
          <label htmlFor="social-aspect-select" className="mono admin-label">
            2. Formato / Red social
          </label>
          <select
            id="social-aspect-select"
            className="admin-input mono"
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value as EquatorialAspectRatio)}
          >
            {ASPECT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} - {opt.platform}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-field">
          <label htmlFor="social-lot-select" className="mono admin-label">
            3. Vincular lote (opcional · hereda rareza y botánicos)
          </label>
          <select
            id="social-lot-select"
            className="admin-input"
            value={selectedLotId}
            onChange={(e) => handleSelectLot(e.target.value)}
          >
            <option value="">Libre / General de marca ORO PÚRPURA</option>
            {lots.map((lot) => {
              const cat = resolveLotCategory(lot, config);
              return (
                <option key={lot.lotId} value={lot.lotId}>
                  {lot.lotId} - {lot.title.es} ({cat.stars} {cat.name.es})
                </option>
              );
            })}
          </select>
        </div>

        <div className="admin-field">
          <label htmlFor="social-tier-select" className="mono admin-label">
            Nivel de rareza (Tier 1–4)
          </label>
          <select
            id="social-tier-select"
            className="admin-input mono"
            value={effectiveCategoryId}
            disabled={Boolean(selectedLot)}
            onChange={(e) => setCategoryOverride(e.target.value as LotCategoryId)}
          >
            {LOT_CATEGORY_ORDER.map((id) => (
              <option key={id} value={id}>
                {LOT_CATEGORIES[id].stars} {LOT_CATEGORIES[id].name.es}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-field admin-field-full">
          <label htmlFor="social-botanicals" className="mono admin-label">
            4. Botánicos / ingredientes visibles en la escena
          </label>
          <input
            id="social-botanicals"
            type="text"
            className="admin-input"
            value={botanicalsText}
            onChange={(e) => setBotanicalsText(e.target.value)}
            placeholder="Ej. Hojas de hierba luisa con gotas de agua, pétalos de hibisco, vaina de vainilla, cristales cúbicos de sal marina"
          />
        </div>

        <div className="admin-field admin-field-full">
          <label htmlFor="social-angle" className="mono admin-label">
            Enfoque creativo opcional (solo visual, sin texto)
          </label>
          <input
            id="social-angle"
            type="text"
            className="admin-input"
            value={customAngle}
            onChange={(e) => setCustomAngle(e.target.value)}
            placeholder="Ej. Ritual matutino 72°C para enfoque mental / macro de cristales de manteca y nibs"
          />
        </div>
      </div>

      {showPrompt && (
        <div
          style={{
            marginTop: '14px',
            padding: '12px',
            background: '#F4F2F7',
            border: '1px solid var(--border-subtle)',
            borderRadius: '2px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '6px',
            }}
          >
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--purple-raw)' }}>
              PROMPT CALIBRADO · EQUATORIAL HELIO-REALISM ({aspectRatio})
            </span>
            <button type="button" className="btn-back-home mono" onClick={() => void handleCopyPrompt()}>
              Copiar prompt
            </button>
          </div>
          <p className="mono" style={{ margin: 0, fontSize: '0.75rem', lineHeight: 1.45 }}>
            {livePrompt}
          </p>
        </div>
      )}

      <div className="admin-form-footer" style={{ marginTop: '16px' }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() => void handleGenerate()}
        >
          {busy
            ? `Generando foto ${aspectRatio} en Equatorial Helio-Realism...`
            : `✨ Generar foto social ${aspectRatio} (${activePlatform})`}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void handleCopyPrompt()}
        >
          📋 Copiar prompt
        </button>

        {notice && <span className="admin-feedback mono">{notice}</span>}
      </div>

      {errorMsg && (
        <p className="mono admin-artwork-error" style={{ marginTop: '10px' }}>
          {errorMsg}
        </p>
      )}

      {generatedUrl && (
        <div className="admin-artwork-preview-row" style={{ marginTop: '18px' }}>
          <div className="admin-artwork-thumb-box" style={{ maxWidth: '280px' }}>
            <img
              src={generatedUrl}
              alt="Visual Equatorial Helio-Realism generado para redes"
              className="admin-artwork-thumb"
              style={{ width: '100%', height: 'auto', maxHeight: '360px', objectFit: 'cover' }}
            />
            <span className="admin-artwork-thumb-tag mono">{aspectRatio} · IA LISTA</span>
          </div>
          <div className="admin-artwork-meta">
            {generatedSummary && (
              <p className="mono admin-artwork-summary" style={{ marginTop: 0 }}>
                {generatedSummary}
              </p>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
              <a
                href={generatedUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={`oro-purpura-social-${aspectRatio.replace(':', 'x')}.jpg`}
                className="btn btn-primary"
              >
                ⬇ Abrir / Descargar imagen
              </a>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void handleCopyUrl()}
              >
                🔗 Copiar URL
              </button>
              <button
                type="button"
                className="btn-wa-preview mono"
                onClick={() => onSendToDailyStatus('product', generatedUrl)}
              >
                📲 Usar en Estado WA (Producto)
              </button>
              <button
                type="button"
                className="btn-wa-preview mono"
                onClick={() => onSendToDailyStatus('benefit', generatedUrl)}
              >
                📲 Usar en Estado WA (Beneficios)
              </button>
              <button
                type="button"
                className="btn-wa-preview mono"
                onClick={() => onSendToDailyStatus('origin', generatedUrl)}
              >
                📲 Usar en Estado WA (Origen)
              </button>
              {selectedLot && (
                <button
                  type="button"
                  className="btn-regen-img mono"
                  disabled={applyingLot || busy}
                  onClick={async () => {
                    if (applyingLot) return;
                    setApplyingLot(true);
                    setErrorMsg('');
                    try {
                      const saved = await onApplyToLot(
                        selectedLot.lotId,
                        generatedUrl,
                        generatedSummary,
                      );
                      if (saved === false) {
                        setErrorMsg(
                          `La foto se aplicó localmente a ${selectedLot.lotId}, pero no se pudo confirmar la sincronización con la nube. Revisa la conexión e intenta de nuevo.`,
                        );
                      } else {
                        flashNotice(
                          `✓ Foto aplicada y sincronizada en la nube para ${selectedLot.lotId}.`,
                        );
                      }
                    } finally {
                      setApplyingLot(false);
                    }
                  }}
                >
                  {applyingLot
                    ? `Guardando ${selectedLot.lotId}...`
                    : `✓ Aplicar como foto de ${selectedLot.lotId}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
