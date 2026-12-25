import { useEffect, useMemo, useRef, useState } from 'react';
import { CONTENT } from '../data/content';
import type {
  IncaTrailLotLink,
  InventoryBlock,
  InventoryData,
  InventoryLot,
  Lang,
  LotCategoryId,
} from '../types/inventory';
import {
  checkAdminSession,
  consumeAdminHashToken,
  hasInjectedWallet,
  openBaseAdminSso,
  readStoredAdminToken,
  signInAdminWithWallet,
  signOutAdminSession,
} from '../utils/adminAuth';
import {
  computeBusinessSummary,
  computeLotEconomics,
  formatKg,
  formatUsd,
} from '../utils/adminAnalytics';
import { fetchIncaTrailLots, generateOroLotImage } from '../utils/incaTrailLots';
import {
  LOT_CATEGORIES,
  LOT_CATEGORY_ORDER,
  formatAltitudeFromMeters,
  resolveLotCategory,
  resolveLotCategoryIdByPrice,
  resolveLotImageUrl,
} from '../utils/lotCategories';
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  formatBlockPrice,
  resolveActiveWhatsAppPhone,
  resolveLotPricePerKg,
} from '../utils/whatsapp';
import { downloadBlockLabelPng } from '../utils/labelPng';
import { downloadLotWhatsAppPng } from '../utils/lotSummaryPng';
import { linkLabRecipeToLotApi } from '../utils/labApi';
import type { CloudInventorySaveResult, CloudSyncState } from '../utils/inventoryCloud';
import type { RecipeToLotPayload } from '../types/lab';
import type { EquatorialTemplateMode } from '../utils/equatorialHelioPrompts';
import {
  sanitizeGa4Id,
  sanitizeMetaPixelId,
  sanitizeTikTokPixelId,
} from '../utils/marketingTracking';
import type { StatusPillar } from '../utils/dailyStatusPng';
import { AdminAnalyticsTab, type AdminTabId } from './AdminAnalyticsTab';
import { AdminRetentionTab } from './AdminRetentionTab';
import { DailyStatusModal } from './DailyStatusModal';
import { LabelPrintModal } from './LabelPrintModal';
import { LotWhatsAppCardModal } from './LotWhatsAppCardModal';
import { SocialImageStudio } from './SocialImageStudio';
import { UsageGuideLabelModal } from './UsageGuideLabelModal';
import { LabModule } from './lab/LabModule';

interface AdminViewProps {
  inventory: InventoryData;
  initialTab?: AdminTabId;
  cloudSyncState?: CloudSyncState;
  cloudSyncError?: string | null;
  cloudUpdatedAt?: string | null;
  onPushToCloud?: () => void;
  onPullFromCloud?: () => void;
  onSaveInventory: (
    nextOrUpdater: InventoryData | ((prev: InventoryData) => InventoryData),
  ) => Promise<CloudInventorySaveResult> | void;
  onResetToDefault: () => void;
  onBackToHome: () => void;
  onGoToShop: () => void;
  onOpenStandaloneLab?: () => void;
  pendingLabTransfer?: RecipeToLotPayload | null;
  onConsumePendingLabTransfer?: () => void;
}

function parseWeightList(raw: string, extraFields: string[]): number[] {
  const fromComma = raw
    .split(/[\s,;]+/)
    .map((s) => Number.parseInt(s.replace(/[^\d]/g, ''), 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  const fromFields = extraFields
    .map((s) => Number.parseInt(s.replace(/[^\d]/g, ''), 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  return [...fromComma, ...fromFields];
}

export function AdminView({
  inventory,
  initialTab,
  cloudSyncState,
  cloudSyncError,
  cloudUpdatedAt,
  onPushToCloud,
  onPullFromCloud,
  onSaveInventory,
  onResetToDefault,
  onBackToHome,
  onGoToShop,
  onOpenStandaloneLab,
  pendingLabTransfer,
  onConsumePendingLabTransfer,
}: AdminViewProps) {
  const [sessionWallet, setSessionWallet] = useState<string>('');
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [walletDetected] = useState<boolean>(() => hasInjectedWallet());

  // Office navigation tabs
  const [activeTab, setActiveTab] = useState<AdminTabId>(initialTab ?? 'resumen');
  const [stockSearch, setStockSearch] = useState<string>('');
  const [stockFilter, setStockFilter] = useState<'all' | 'available' | 'soldout'>('all');

  // Inline per-lot cost editor state (for Stock & Ventas tab)
  const [lotCostDrafts, setLotCostDrafts] = useState<Record<string, string>>({});
  const [lotCostNoteDrafts, setLotCostNoteDrafts] = useState<Record<string, string>>({});
  const [lotCostSavedId, setLotCostSavedId] = useState<string>('');

  // Production tab state (Section 01 - Create Lot)
  const [incaLots, setIncaLots] = useState<IncaTrailLotLink[]>([]);
  const [lotsSource, setLotsSource] = useState<'loading' | 'api' | 'empty' | 'error'>('loading');
  const [lotsError, setLotsError] = useState<string>('');
  const [lotsRefreshKey, setLotsRefreshKey] = useState<number>(0);
  const [selectedIncaId, setSelectedIncaId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [lotPricePerKgInput, setLotPricePerKgInput] = useState<string>(
    String(Math.round(inventory.config.pricePerGramUsd * 1000)),
  );
  const [lotProductionCostInput, setLotProductionCostInput] = useState<string>('');
  const [lotCostNotesInput, setLotCostNotesInput] = useState<string>('');
  const [categoryOverride, setCategoryOverride] = useState<LotCategoryId | 'auto'>('auto');
  const [recipeText, setRecipeText] = useState<string>(
    inventory.lots[0]?.formula.es ||
      '70% cacao púrpura vivo pelado (sin cascarilla), panela orgánica, sal marina',
  );
  const [recipeTextEn, setRecipeTextEn] = useState<string>('');
  const [tastingNotesInput, setTastingNotesInput] = useState<string>('');
  const [tastingNotesEnInput, setTastingNotesEnInput] = useState<string>('');
  const [descriptionEsInput, setDescriptionEsInput] = useState<string>('');
  const [descriptionEnInput, setDescriptionEnInput] = useState<string>('');
  const [labTransferPayload, setLabTransferPayload] = useState<RecipeToLotPayload | null>(null);
  const [labRefreshSignal, setLabRefreshSignal] = useState<number>(0);
  const [autoGenerateImage, setAutoGenerateImage] = useState<boolean>(true);
  const [previewImageUrl, setPreviewImageUrl] = useState<string>('');
  const [previewPromptSummary, setPreviewPromptSummary] = useState<string>('');
  const [lotTemplateMode, setLotTemplateMode] = useState<EquatorialTemplateMode>('lot_card');
  const [creatingLotBusy, setCreatingLotBusy] = useState<boolean>(false);
  const [imageGenBusy, setImageGenBusy] = useState<boolean>(false);
  const [imageGenError, setImageGenError] = useState<string>('');
  const [regenLotId, setRegenLotId] = useState<string>('');
  const [weightsCsv, setWeightsCsv] = useState<string>('');
  const [extraWeights, setExtraWeights] = useState<string[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');

  // Settings tab state
  const [whatsappPhone, setWhatsappPhone] = useState(() =>
    resolveActiveWhatsAppPhone(inventory.config.whatsappPhone),
  );
  const [pricePerGram, setPricePerGram] = useState(String(inventory.config.pricePerGramUsd));
  const [b2bDiscount, setB2bDiscount] = useState(
    String(inventory.config.b2bDiscountPercent ?? 40),
  );
  const [b2bMinKg, setB2bMinKg] = useState(String(inventory.config.b2bMinKgPerMonth));
  const [sheetsUrl, setSheetsUrl] = useState(inventory.config.googleSheetsCsvUrl || '');

  const [tplBlockEs, setTplBlockEs] = useState(
    inventory.config.whatsappTemplates?.blockEs || DEFAULT_WHATSAPP_TEMPLATES.blockEs,
  );
  const [tplBlockEn, setTplBlockEn] = useState(
    inventory.config.whatsappTemplates?.blockEn || DEFAULT_WHATSAPP_TEMPLATES.blockEn,
  );
  const [tplB2bEs, setTplB2bEs] = useState(
    inventory.config.whatsappTemplates?.b2bEs || DEFAULT_WHATSAPP_TEMPLATES.b2bEs,
  );
  const [tplGeneralEs, setTplGeneralEs] = useState(
    inventory.config.whatsappTemplates?.generalEs || DEFAULT_WHATSAPP_TEMPLATES.generalEs,
  );

  const [shippingTitleEs, setShippingTitleEs] = useState(
    inventory.config.logistics?.shippingTitleEs || CONTENT.es.logistics.shippingTitle,
  );
  const [shippingBodyEs, setShippingBodyEs] = useState(
    inventory.config.logistics?.shippingBodyEs || CONTENT.es.logistics.shippingBody,
  );
  const [paymentsTitleEs, setPaymentsTitleEs] = useState(
    inventory.config.logistics?.paymentsTitleEs || CONTENT.es.logistics.paymentsTitle,
  );
  const [paymentsSummaryEs, setPaymentsSummaryEs] = useState(
    inventory.config.logistics?.paymentsSummaryEs || CONTENT.es.logistics.paymentsSummary,
  );
  const [paymentsSummaryEn, setPaymentsSummaryEn] = useState(
    inventory.config.logistics?.paymentsSummaryEn || CONTENT.en.logistics.paymentsSummary,
  );
  const [ga4Draft, setGa4Draft] = useState<string | null>(null);
  const [metaPixelDraft, setMetaPixelDraft] = useState<string | null>(null);
  const [tiktokPixelDraft, setTiktokPixelDraft] = useState<string | null>(null);
  const [appendUtmDraft, setAppendUtmDraft] = useState<boolean | null>(null);
  const ga4MeasurementId = ga4Draft ?? (inventory.config.marketing?.ga4MeasurementId || '');
  const metaPixelId = metaPixelDraft ?? (inventory.config.marketing?.metaPixelId || '');
  const tiktokPixelId = tiktokPixelDraft ?? (inventory.config.marketing?.tiktokPixelId || '');
  const appendUtmToWhatsApp =
    appendUtmDraft ?? (inventory.config.marketing?.appendUtmToWhatsApp !== false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [dataNoticeMsg, setDataNoticeMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const importFileRef = useRef<HTMLInputElement | null>(null);

  // PNG & Modal states
  const [pngBusyKey, setPngBusyKey] = useState<string>('');
  const [waCardBusyKey, setWaCardBusyKey] = useState<string>('');
  const [waBulkBusy, setWaBulkBusy] = useState<boolean>(false);
  const [waPreviewLotId, setWaPreviewLotId] = useState<string>('');
  const [dailyStatusOpen, setDailyStatusOpen] = useState<boolean>(false);
  const [dailyStatusFeaturedLotId, setDailyStatusFeaturedLotId] = useState<string>('');
  const [usageLabelOpen, setUsageLabelOpen] = useState<boolean>(false);
  const [labelPreviewTarget, setLabelPreviewTarget] = useState<{
    lotId: string;
    blockId: string;
  } | null>(null);
  const [dailyStatusCustomImages, setDailyStatusCustomImages] = useState<
    Partial<Record<StatusPillar, string>>
  >({});

  const businessSummary = useMemo(
    () => computeBusinessSummary(inventory.lots, inventory.config),
    [inventory.lots, inventory.config],
  );

  const handleSaveBlockPng = async (lot: InventoryLot, block: InventoryBlock) => {
    const key = `${lot.lotId}-${block.blockId}`;
    setPngBusyKey(key);
    try {
      await downloadBlockLabelPng(lot, block, inventory.config);
    } finally {
      setPngBusyKey('');
    }
  };

  const handleDownloadLotWaCard = async (lot: InventoryLot, lang: Lang = 'es') => {
    const key = `${lot.lotId}-${lang}`;
    setWaCardBusyKey(key);
    try {
      await downloadLotWhatsAppPng(lot, inventory.config, { lang });
    } finally {
      setWaCardBusyKey('');
    }
  };

  const handleDownloadAllWaCards = async () => {
    const targetLots = inventory.lots.filter((lot) =>
      lot.blocks.some((b) => b.status === 'disponible'),
    );
    if (targetLots.length === 0 || waBulkBusy) return;
    setWaBulkBusy(true);
    try {
      for (const lot of targetLots) {
        await downloadLotWhatsAppPng(lot, inventory.config, { lang: 'es' });
        await new Promise((r) => window.setTimeout(r, 280));
      }
    } finally {
      setWaBulkBusy(false);
    }
  };

  const handleUpdateLotCost = (
    lotId: string,
    productionCostUsd: number | undefined,
    costNotes?: string,
  ) => {
    onSaveInventory((prev) => ({
      ...prev,
      lots: prev.lots.map((lot) => {
        if (lot.lotId !== lotId) return lot;
        return {
          ...lot,
          productionCostUsd,
          costNotes: costNotes !== undefined ? costNotes.trim() || undefined : lot.costNotes,
        };
      }),
    }));
  };

  const handleCommitInlineStockCost = (lot: InventoryLot) => {
    const rawCost = (
      lot.lotId in lotCostDrafts
        ? lotCostDrafts[lot.lotId]
        : lot.productionCostUsd !== undefined
          ? String(lot.productionCostUsd)
          : ''
    ).trim();
    const rawNotes =
      lot.lotId in lotCostNoteDrafts ? lotCostNoteDrafts[lot.lotId] : lot.costNotes || '';

    let nextCost: number | undefined;
    if (rawCost !== '') {
      const parsed = Number.parseFloat(rawCost.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) return;
      nextCost = Math.round(parsed * 100) / 100;
    }

    handleUpdateLotCost(lot.lotId, nextCost, rawNotes);
    setLotCostDrafts((prev) => {
      const next = { ...prev };
      delete next[lot.lotId];
      return next;
    });
    setLotCostNoteDrafts((prev) => {
      const next = { ...prev };
      delete next[lot.lotId];
      return next;
    });
    setLotCostSavedId(lot.lotId);
    window.setTimeout(() => {
      setLotCostSavedId((prev) => (prev === lot.lotId ? '' : prev));
    }, 2200);
  };

  const previewLot = waPreviewLotId
    ? inventory.lots.find((l) => l.lotId === waPreviewLotId) ?? null
    : null;

  const labelPreviewLot = labelPreviewTarget
    ? inventory.lots.find((l) => l.lotId === labelPreviewTarget.lotId) ?? null
    : null;
  const labelPreviewBlock =
    labelPreviewLot && labelPreviewTarget
      ? labelPreviewLot.blocks.find((b) => b.blockId === labelPreviewTarget.blockId) ?? null
      : null;

  useEffect(() => {
    let cancelled = false;
    const fromHash = consumeAdminHashToken();
    const saved = fromHash || readStoredAdminToken();
    void checkAdminSession(saved).then((res) => {
      if (cancelled) return;
      setSessionWallet(res.valid && res.wallet ? res.wallet : '');
      setAuthChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleWalletSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const result = await signInAdminWithWallet();
      setSessionWallet(result.wallet);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error de autenticación';
      if (msg !== 'NO_INJECTED_WALLET') {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleWalletSignOut = async () => {
    await signOutAdminSession();
    setSessionWallet('');
    setAuthError('');
  };

  useEffect(() => {
    if (!sessionWallet) return;
    const controller = new AbortController();
    void fetchIncaTrailLots(controller.signal).then(({ lots, source, error }) => {
      if (controller.signal.aborted) return;
      setIncaLots(lots);
      setLotsSource(source);
      setLotsError(error || '');
      setSelectedIncaId((prev) => {
        if (prev && lots.some((l) => l.sourceBatchId === prev)) return prev;
        return lots[0]?.sourceBatchId || '';
      });
    });
    return () => controller.abort();
  }, [sessionWallet, lotsRefreshKey]);

  const handleRefreshIncaLots = () => {
    setLotsSource('loading');
    setLotsError('');
    setLotsRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    if (!sessionWallet || !pendingLabTransfer) return;
    const payload = pendingLabTransfer;
    setLabTransferPayload(payload);
    setCustomTitle(payload.sourceRecipeName);
    setLotPricePerKgInput(String(payload.suggestedPricePerKgUsd));
    setCategoryOverride(payload.rarityTier);
    setRecipeText(payload.ingredientsEs);
    setRecipeTextEn(payload.ingredientsEn);
    setTastingNotesInput(payload.tastingNotesEs);
    setTastingNotesEnInput(payload.tastingNotesEn);
    setDescriptionEsInput(payload.descriptionEs);
    setDescriptionEnInput(payload.descriptionEn);
    setLotProductionCostInput(String(payload.batchCogsUsd));
    setLotCostNotesInput(
      `COGS Lab: $${payload.cogsPerKgUsd.toFixed(2)}/kg (${payload.cacaoPercentage.toFixed(1)}% cacao · ${Math.round(payload.totalMassG)} g)`,
    );
    if (
      payload.almacenBatchId &&
      incaLots.some((lot) => lot.sourceBatchId === payload.almacenBatchId)
    ) {
      setSelectedIncaId(payload.almacenBatchId);
    }
    setFeedbackMsg(
      `✓ Рецепт «${payload.sourceRecipeName}» перенесён из Лаборатории 3.0. Укажите фактические веса блоков ниже и сохраните лот.`,
    );
    setActiveTab('produccion');
    onConsumePendingLabTransfer?.();
  }, [sessionWallet, pendingLabTransfer, incaLots, onConsumePendingLabTransfer]);

  const selectedIncaLot =
    incaLots.find((l) => l.sourceBatchId === selectedIncaId) ?? incaLots[0] ?? null;

  const parsedWeights = parseWeightList(weightsCsv, extraWeights);
  const parsedLotPricePerKg = (() => {
    const n = Number.parseFloat(lotPricePerKgInput);
    return Number.isFinite(n) && n > 0 ? n : inventory.config.pricePerGramUsd * 1000;
  })();
  const lotPricePerGramPreview = parsedLotPricePerKg / 1000;
  const parsedDraftCost = (() => {
    const raw = lotProductionCostInput.trim();
    if (!raw) return undefined;
    const n = Number.parseFloat(raw.replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined;
  })();

  const draftTotalGrams = parsedWeights.reduce((sum, w) => sum + w, 0);
  const draftPotentialRevenue = Math.round(draftTotalGrams * lotPricePerGramPreview * 100) / 100;
  const draftCostPerKg =
    parsedDraftCost !== undefined && draftTotalGrams > 0
      ? Math.round((parsedDraftCost / (draftTotalGrams / 1000)) * 100) / 100
      : null;
  const draftProjectedProfit =
    parsedDraftCost !== undefined
      ? Math.round((draftPotentialRevenue - parsedDraftCost) * 100) / 100
      : null;
  const draftMarginPct =
    draftProjectedProfit !== null && draftPotentialRevenue > 0
      ? Math.round((draftProjectedProfit / draftPotentialRevenue) * 100)
      : null;

  const resolvedCategoryId: LotCategoryId =
    categoryOverride === 'auto'
      ? resolveLotCategoryIdByPrice(parsedLotPricePerKg)
      : categoryOverride;
  const resolvedCategoryMeta = LOT_CATEGORIES[resolvedCategoryId];

  const nextLotNumber = inventory.lots.length + 1;
  const nextLotId = `LOTE #${String(nextLotNumber).padStart(2, '0')}`;

  const requestDraftLotImage = async (lotTitle: string, altitudeText: string) => {
    if (!selectedIncaLot || !recipeText.trim()) return null;
    return generateOroLotImage({
      lotId: nextLotId,
      title: lotTitle,
      categoryId: resolvedCategoryId,
      categoryLabel: resolvedCategoryMeta.name.es,
      pricePerKgUsd: parsedLotPricePerKg,
      formula: recipeText.trim(),
      tastingNotes: tastingNotesInput.trim() || undefined,
      sourceBatchId: selectedIncaLot.sourceBatchId,
      templateMode: lotTemplateMode,
      aspectRatio: '4:3',
      almacenFallback: {
        farmerName: selectedIncaLot.farmerName,
        community: selectedIncaLot.community,
        region: selectedIncaLot.region,
        altitude: altitudeText,
        harvestDate: selectedIncaLot.harvestDate,
        thermalShockTempC: selectedIncaLot.thermalShockTempC,
        secondaryDryingTempC: selectedIncaLot.secondaryDryingTempC,
        finalMoisturePercent: selectedIncaLot.finalMoisturePercent,
        variety: selectedIncaLot.variety,
        mucilageBrix: selectedIncaLot.mucilageBrix,
        buyerStory: selectedIncaLot.buyerStory,
        notes: selectedIncaLot.notes,
      },
      adminToken: readStoredAdminToken() || undefined,
    });
  };

  const handleGeneratePreviewImage = async () => {
    if (!selectedIncaLot || !recipeText.trim()) return;
    setImageGenBusy(true);
    setImageGenError('');
    try {
      const lotTitle = customTitle.trim() || selectedIncaLot.title;
      const altitudeText = formatAltitudeFromMeters(selectedIncaLot.altitudeM);
      const res = await requestDraftLotImage(lotTitle, altitudeText);
      if (res?.ok && res.imageUrl) {
        setPreviewImageUrl(res.imageUrl);
        setPreviewPromptSummary(res.promptSummary || '');
      } else {
        setImageGenError(res?.error || 'No se pudo generar la imagen con IA');
      }
    } finally {
      setImageGenBusy(false);
    }
  };

  const handleRegenerateExistingLotImage = async (lot: InventoryLot) => {
    setRegenLotId(lot.lotId);
    setImageGenError('');
    try {
      const lotPricePerKg = resolveLotPricePerKg(lot, inventory.config);
      const cat = resolveLotCategory(lot, inventory.config);
      const harvestStr =
        typeof lot.harvestDate === 'string' ? lot.harvestDate : lot.harvestDate.es;
      const res = await generateOroLotImage({
        lotId: lot.lotId,
        title: lot.title.es,
        categoryId: cat.id,
        categoryLabel: cat.name.es,
        pricePerKgUsd: lotPricePerKg,
        formula: lot.formula.es,
        tastingNotes: lot.tastingNotes.es,
        sourceBatchId: lot.incaTrailLot?.sourceBatchId,
        templateMode: 'lot_card',
        aspectRatio: '4:3',
        almacenFallback: {
          farmerName: lot.incaTrailLot?.farmerName,
          community: lot.incaTrailLot?.community || lot.origin.es,
          region: lot.incaTrailLot?.region || 'Zamora-Chinchipe, Ecuador',
          altitude: lot.altitude,
          harvestDate: lot.incaTrailLot?.harvestDate || harvestStr,
          thermalShockTempC: lot.incaTrailLot?.thermalShockTempC,
          secondaryDryingTempC: lot.incaTrailLot?.secondaryDryingTempC,
          finalMoisturePercent: lot.incaTrailLot?.finalMoisturePercent,
          variety: lot.incaTrailLot?.variety,
          mucilageBrix: lot.incaTrailLot?.mucilageBrix,
          buyerStory: lot.incaTrailLot?.buyerStory,
          notes: lot.incaTrailLot?.notes,
        },
        adminToken: readStoredAdminToken() || undefined,
      });

      if (res.ok && res.imageUrl) {
        const nextUrl = res.imageUrl;
        const nextSummary =
          res.promptSummary || `equatorial-helio-realism · ${cat.id} · ${lot.lotId}`;
        const saveRes = await onSaveInventory((prev) => ({
          ...prev,
          lots: prev.lots.map((item) =>
            item.lotId === lot.lotId
              ? {
                  ...item,
                  imageUrl: nextUrl,
                  imagePromptSummary: nextSummary,
                }
              : item,
          ),
        }));
        if (saveRes && !saveRes.ok) {
          setFeedbackMsg(
            `⚠️ Imagen IA generada para ${lot.lotId}, pero falló al sincronizar en la nube: ${saveRes.error || 'Error de red'}.`,
          );
        } else {
          setFeedbackMsg(`✓ Imagen IA actualizada y guardada en la nube para ${lot.lotId}.`);
        }
        window.setTimeout(() => setFeedbackMsg(''), 5500);
      } else {
        setImageGenError(`${lot.lotId}: ${res.error || 'Error al generar imagen'}`);
      }
    } finally {
      setRegenLotId('');
    }
  };

  const handleAddProduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncaLot || parsedWeights.length === 0 || !recipeText.trim() || creatingLotBusy) {
      return;
    }

    setCreatingLotBusy(true);
    setImageGenError('');

    const lotTitle = customTitle.trim() || selectedIncaLot.title;
    const lotShortNum = String(nextLotNumber).padStart(2, '0');
    const altitudeText = formatAltitudeFromMeters(selectedIncaLot.altitudeM);

    let finalImageUrl = previewImageUrl.trim();
    let finalPromptSummary = previewPromptSummary;
    let imageNote = '';

    if (!finalImageUrl && autoGenerateImage) {
      const gen = await requestDraftLotImage(lotTitle, altitudeText);
      if (gen?.ok && gen.imageUrl) {
        finalImageUrl = gen.imageUrl;
        finalPromptSummary = gen.promptSummary || '';
        imageNote = ' · imagen IA generada';
      } else {
        imageNote = ' · imagen por defecto (puedes regenerarla con IA en Stock & Ventas)';
        if (gen?.error) setImageGenError(gen.error);
      }
    }

    const newBlocks: InventoryBlock[] = parsedWeights.map((w, idx) => ({
      blockId: `#${lotShortNum}-${String(idx + 1).padStart(2, '0')}`,
      weight_g: w,
      status: 'disponible',
    }));

    const notesEs =
      tastingNotesInput.trim() || 'Cacao púrpura vivo sin fermentar ni tostar';
    const notesEn =
      tastingNotesEnInput.trim() ||
      tastingNotesInput.trim() ||
      'Unfermented, unroasted living purple cacao';
    const formulaEs = recipeText.trim();
    const formulaEn = recipeTextEn.trim() || formulaEs;
    const descEs = descriptionEsInput.trim();
    const descEn = descriptionEnInput.trim() || descEs;

    const newLot: InventoryLot = {
      lotId: nextLotId,
      active: true,
      pricePerKgUsd: parsedLotPricePerKg,
      productionCostUsd: parsedDraftCost,
      costNotes: lotCostNotesInput.trim() || undefined,
      category: resolvedCategoryId,
      imageUrl: finalImageUrl || undefined,
      imagePromptSummary: finalPromptSummary || undefined,
      title: {
        es: lotTitle,
        en: lotTitle,
      },
      origin: {
        es: selectedIncaLot.community || 'Zamora-Chinchipe, Ecuador',
        en: selectedIncaLot.community || 'Zamora-Chinchipe, Ecuador',
      },
      altitude: altitudeText,
      harvestDate: selectedIncaLot.harvestDate || 'Noviembre 2026',
      tastingNotes: {
        es: notesEs,
        en: notesEn,
      },
      formula: {
        es: formulaEs,
        en: formulaEn,
      },
      ...(descEs || descEn
        ? { description: { es: descEs || descEn, en: descEn || descEs } }
        : {}),
      ...(labTransferPayload?.ingredientTags?.length
        ? { ingredientTags: labTransferPayload.ingredientTags }
        : {}),
      ...(labTransferPayload?.nutritionPer100g
        ? { nutritionPer100g: labTransferPayload.nutritionPer100g }
        : {}),
      ...(labTransferPayload?.nutritionPer20g
        ? { nutritionPer20g: labTransferPayload.nutritionPer20g }
        : {}),
      ...(labTransferPayload?.sourceRecipeId
        ? { sourceRecipeId: labTransferPayload.sourceRecipeId }
        : {}),
      ...(labTransferPayload?.cogsPerKgUsd !== undefined
        ? { cogsPerKgUsd: labTransferPayload.cogsPerKgUsd }
        : {}),
      tznk: {
        badge: 'VERIFICADO • INCA TRAIL FOODS',
        url: selectedIncaLot.traceUrl || 'https://www.incatrailfoods.com/products',
      },
      incaTrailLot: selectedIncaLot,
      blocks: newBlocks,
    };

    await onSaveInventory((prev) => ({
      ...prev,
      lots: [newLot, ...prev.lots],
    }));

    let labLinkNote = '';
    if (labTransferPayload?.sourceRecipeId) {
      await linkLabRecipeToLotApi(labTransferPayload.sourceRecipeId, newLot.lotId);
      setLabRefreshSignal((n) => n + 1);
      labLinkNote = ' · vinculado al diario Lab';
    }

    setWeightsCsv('');
    setExtraWeights([]);
    setCustomTitle('');
    setLotProductionCostInput('');
    setLotCostNotesInput('');
    setTastingNotesInput('');
    setTastingNotesEnInput('');
    setRecipeTextEn('');
    setDescriptionEsInput('');
    setDescriptionEnInput('');
    setLabTransferPayload(null);
    setPreviewImageUrl('');
    setPreviewPromptSummary('');
    setCategoryOverride('auto');
    setCreatingLotBusy(false);
    setFeedbackMsg(
      `✓ ${newLot.lotId} (${resolvedCategoryMeta.name.es} · $${parsedLotPricePerKg}/kg) creado con ${newBlocks.length} bloques${imageNote}${labLinkNote}.`,
    );
    window.setTimeout(() => setFeedbackMsg(''), 6000);
  };

  const handleToggleBlockStatus = (lotId: string, blockId: string) => {
    onSaveInventory((prev) => ({
      ...prev,
      lots: prev.lots.map((lot) => {
        if (lot.lotId !== lotId) return lot;
        return {
          ...lot,
          blocks: lot.blocks.map((b) =>
            b.blockId === blockId
              ? {
                  ...b,
                  status: (b.status === 'disponible' ? 'vendido' : 'disponible') as
                    | 'disponible'
                    | 'vendido',
                }
              : b,
          ),
        };
      }),
    }));
  };

  const handleDeleteLot = (lotId: string) => {
    onSaveInventory((prev) => ({
      ...prev,
      lots: prev.lots.filter((l) => l.lotId !== lotId),
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(inventory, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oro-purpura-inventory-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataNoticeMsg('✓ Respaldo inventory.json descargado (incluye costos y bloques).');
    window.setTimeout(() => setDataNoticeMsg(''), 4000);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as InventoryData;
      if (!parsed || !Array.isArray(parsed.lots) || !parsed.config) {
        setDataNoticeMsg('Archivo inválido: debe tener estructura { config, lots }.');
        return;
      }
      onSaveInventory(parsed);
      setDataNoticeMsg(`✓ Inventario importado (${parsed.lots.length} lotes restaurados).`);
      window.setTimeout(() => setDataNoticeMsg(''), 4500);
    } catch {
      setDataNoticeMsg('No se pudo leer el archivo JSON.');
    } finally {
      if (importFileRef.current) importFileRef.current.value = '';
    }
  };

  const filteredStockLots = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return inventory.lots.filter((lot) => {
      const avail = lot.blocks.filter((b) => b.status === 'disponible').length;
      if (stockFilter === 'available' && avail === 0) return false;
      if (stockFilter === 'soldout' && avail > 0) return false;
      if (!q) return true;
      const inLot =
        lot.lotId.toLowerCase().includes(q) ||
        lot.title.es.toLowerCase().includes(q) ||
        lot.origin.es.toLowerCase().includes(q) ||
        lot.formula.es.toLowerCase().includes(q);
      const inBlocks = lot.blocks.some(
        (b) => b.blockId.toLowerCase().includes(q) || String(b.weight_g).includes(q),
      );
      return inLot || inBlocks;
    });
  }, [inventory.lots, stockFilter, stockSearch]);

  if (authChecking || !sessionWallet) {
    return (
      <section className="section admin-page">
        <div className="container">
          <div className="storefront-page-bar">
            <button type="button" className="btn-back-home mono" onClick={onBackToHome}>
              ← Volver al inicio
            </button>
            <button type="button" className="btn-back-home mono" onClick={onGoToShop}>
              Ver tienda (/bloques) →
            </button>
          </div>

          <div
            className="admin-card"
            style={{
              maxWidth: '520px',
              margin: '48px auto',
              textAlign: 'center',
              padding: '36px 28px',
            }}
          >
            <span className="mono admin-step-tag">UNIFIED BASE L2 ADMIN AUTH</span>
            <h1 className="admin-card-title" style={{ marginTop: '10px', fontSize: '1.6rem' }}>
              Acceso restringido · Oficina Oro Púrpura
            </h1>
            <p className="section-subtitle" style={{ margin: '12px auto 24px', maxWidth: '420px' }}>
              {authChecking
                ? 'Verificando sesión administrativa de Base L2...'
                : 'Conecta la misma billetera administrativa de Base L2 usada en Campo y Tzunki (rol creador o administrador) para abrir tu oficina diaria.'}
            </p>

            {!authChecking && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                {walletDetected ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={authBusy}
                    onClick={() => void handleWalletSignIn()}
                    style={{ width: '100%' }}
                  >
                    {authBusy
                      ? 'Esperando firma de billetera...'
                      : 'Conectar y firmar con billetera Base L2'}
                  </button>
                ) : null}

                <button
                  type="button"
                  className={walletDetected ? 'btn btn-secondary' : 'btn btn-primary'}
                  disabled={authBusy}
                  onClick={() => openBaseAdminSso('/admin')}
                  style={{ width: '100%' }}
                >
                  {walletDetected
                    ? 'Entrar vía Base SSO (Tzunki) ↗'
                    : 'Iniciar sesión con Base SSO (Tzunki) ↗'}
                </button>

                {authError && (
                  <p
                    className="mono"
                    style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '4px' }}
                  >
                    {authError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  const handleSelectTab = (tab: AdminTabId) => {
    if (tab === 'lab' && onOpenStandaloneLab) {
      onOpenStandaloneLab();
      return;
    }
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const targetPath = tab === 'lab' ? '/admin/lab' : '/admin';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
      if (window.scrollY > 140) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleTransferRecipeToSection01 = (payload: RecipeToLotPayload) => {
    setLabTransferPayload(payload);
    setCustomTitle(payload.sourceRecipeName);
    setLotPricePerKgInput(String(payload.suggestedPricePerKgUsd));
    setCategoryOverride(payload.rarityTier);
    setRecipeText(payload.ingredientsEs);
    setRecipeTextEn(payload.ingredientsEn);
    setTastingNotesInput(payload.tastingNotesEs);
    setTastingNotesEnInput(payload.tastingNotesEn);
    setDescriptionEsInput(payload.descriptionEs);
    setDescriptionEnInput(payload.descriptionEn);
    setLotProductionCostInput(String(payload.batchCogsUsd));
    setLotCostNotesInput(
      `COGS Lab: $${payload.cogsPerKgUsd.toFixed(2)}/kg (${payload.cacaoPercentage.toFixed(1)}% cacao · ${Math.round(payload.totalMassG)} g)`,
    );
    if (
      payload.almacenBatchId &&
      incaLots.some((lot) => lot.sourceBatchId === payload.almacenBatchId)
    ) {
      setSelectedIncaId(payload.almacenBatchId);
    }
    setFeedbackMsg(
      `✓ Рецепт «${payload.sourceRecipeName}» перенесён из Лаборатории. Укажите фактические веса блоков ниже и сохраните лот.`,
    );
    handleSelectTab('produccion');
  };

  return (
    <section className="section admin-page office-page">
      <div className="container">
        {/* Top utility bar (hidden when inside Lab on mobile to maximize workshop screen space) */}
        {activeTab !== 'lab' && (
          <div className="storefront-page-bar office-utility-bar">
            <button type="button" className="btn-back-home mono" onClick={onBackToHome}>
              ← Inicio
            </button>
            <div className="office-utility-right">
              {cloudSyncState && (
                <span
                  className={`mono admin-cloud-pill is-${cloudSyncState}`}
                  title={
                    cloudSyncError ||
                    (cloudUpdatedAt ? `Última sincronización: ${cloudUpdatedAt}` : undefined)
                  }
                >
                  {cloudSyncState === 'saving'
                    ? '☁ Guardando...'
                    : cloudSyncState === 'synced'
                      ? '☁ Nube al día'
                      : cloudSyncState === 'loading'
                        ? '☁ Cargando...'
                        : cloudSyncState === 'empty'
                          ? '☁ Sin publicar'
                          : '⚠ Sin nube'}
                </span>
              )}
              {(cloudSyncState === 'empty' || cloudSyncState === 'error') && onPushToCloud && (
                <button
                  type="button"
                  className="btn-back-home mono"
                  onClick={onPushToCloud}
                >
                  Publicar ↑
                </button>
              )}
              {cloudSyncState === 'synced' && onPullFromCloud && (
                <button
                  type="button"
                  className="btn-back-home mono"
                  onClick={onPullFromCloud}
                  title="Actualizar desde la nube"
                >
                  ↻
                </button>
              )}
              <span className="mono admin-source-pill">
                ● {sessionWallet.slice(0, 6)}…{sessionWallet.slice(-4)}
              </span>
              <button
                type="button"
                className="btn-back-home mono"
                onClick={() => void handleWalletSignOut()}
              >
                Salir
              </button>
              <button type="button" className="btn-back-home mono" onClick={onGoToShop}>
                Tienda ↗
              </button>
            </div>
          </div>
        )}

        {/* Office Header + Always-Visible Live Pulse Strip */}
        {activeTab !== 'lab' && (
          <header className="office-hero-bar">
            <div>
              <p className="eyebrow" style={{ marginBottom: '4px' }}>
                OFICINA DIARIA • ORO PÚRPURA
              </p>
              <h1 className="office-h1">Centro de Control Comercial y Producción</h1>
            </div>

            <div className="office-pulse-strip mono">
              <div className="office-pulse-pill">
                <span className="office-pulse-k">DISPONIBLE</span>
                <strong className="office-pulse-v">
                  {businessSummary.availableBlocks} blq ·{' '}
                  {formatUsd(businessSummary.availableStockValueUsd)}
                </strong>
              </div>
              <div className="office-pulse-pill">
                <span className="office-pulse-k">VENDIDO</span>
                <strong className="office-pulse-v is-emerald">
                  {formatUsd(businessSummary.soldRevenueUsd)}
                </strong>
              </div>
              <div className="office-pulse-pill">
                <span className="office-pulse-k">MARGEN EST.</span>
                <strong className="office-pulse-v is-purple">
                  {businessSummary.costedProjectedMarginPct !== null
                    ? `${businessSummary.costedProjectedMarginPct}%`
                    : 'Sin costos'}
                </strong>
              </div>
            </div>
          </header>
        )}

        {/* Office Tab Navigation (Desktop / Tablet) */}
        <nav className="office-tabs" role="tablist" aria-label="Secciones de oficina">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'resumen'}
            className={`office-tab mono ${activeTab === 'resumen' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('resumen')}
          >
            <span>📊 Resumen &amp; Finanzas</span>
            {businessSummary.lotsMissingCost > 0 && (
              <span className="office-tab-badge is-warn">
                {businessSummary.lotsMissingCost} sin costo
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stock'}
            className={`office-tab mono ${activeTab === 'stock' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('stock')}
          >
            <span>📦 Stock &amp; Ventas</span>
            <span className="office-tab-badge">{businessSummary.availableBlocks} disp.</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'marketing'}
            className={`office-tab mono ${activeTab === 'marketing' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('marketing')}
          >
            <span>📲 Marketing WA</span>
            <span className="office-tab-badge">9:16</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'comunidad'}
            className={`office-tab mono ${activeTab === 'comunidad' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('comunidad')}
          >
            <span>🔁 QR &amp; Retención</span>
            <span className="office-tab-badge">CRM</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'produccion'}
            className={`office-tab mono ${activeTab === 'produccion' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('produccion')}
          >
            <span>🏭 Producción (+ Lote)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lab'}
            className={`office-tab mono ${activeTab === 'lab' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('lab')}
          >
            <span>🧪 Лаборатория (Lab)</span>
            <span className="office-tab-badge">3.0 R&amp;D</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ajustes'}
            className={`office-tab mono ${activeTab === 'ajustes' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('ajustes')}
          >
            <span>⚙️ Ajustes &amp; Datos</span>
          </button>
        </nav>

        {/* TAB 1: RESUMEN & FINANZAS */}
        {activeTab === 'resumen' && (
          <AdminAnalyticsTab
            summary={businessSummary}
            config={inventory.config}
            onUpdateLotCost={handleUpdateLotCost}
            onNavigateTab={handleSelectTab}
            onOpenDailyStatuses={() => {
              setDailyStatusFeaturedLotId('');
              setDailyStatusOpen(true);
            }}
          />
        )}

        {/* TAB 2: STOCK & VENTAS */}
        {activeTab === 'stock' && (
          <div className="admin-card">
            <div className="admin-card-head">
              <div>
                <span className="mono admin-step-tag">
                  GESTIÓN DIARIA · BLOQUES, COSTOS, TARJETAS WA Y ETIQUETAS 10×10
                </span>
                <h2 className="admin-card-title">Stock y control de ventas por lote</h2>
              </div>
              <div className="admin-tools-row">
                <button
                  type="button"
                  className="btn-print-label mono"
                  onClick={() => {
                    setLabelPreviewTarget(null);
                    setUsageLabelOpen(true);
                  }}
                >
                  📋 Instrucción 10×10
                </button>
                <button
                  type="button"
                  className="btn-wa-card mono"
                  disabled={
                    waBulkBusy ||
                    !inventory.lots.some((l) => l.blocks.some((b) => b.status === 'disponible'))
                  }
                  onClick={() => void handleDownloadAllWaCards()}
                >
                  {waBulkBusy ? 'Generando tarjetas...' : '📲 Descargar todas WA ↓'}
                </button>
                <button
                  type="button"
                  className="btn-back-home mono"
                  onClick={() => setActiveTab('produccion')}
                >
                  + Nuevo lote
                </button>
              </div>
            </div>

            {/* Search & Availability Filter Bar */}
            <div className="office-stock-filters">
              <input
                type="search"
                className="admin-input office-search-input"
                placeholder="Buscar lote, bloque (#01-02), comunidad o ingrediente..."
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
              />
              <div className="office-filter-pills" role="group" aria-label="Filtrar lotes">
                <button
                  type="button"
                  className={`office-filter-pill mono ${stockFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setStockFilter('all')}
                >
                  Todos ({inventory.lots.length})
                </button>
                <button
                  type="button"
                  className={`office-filter-pill mono ${stockFilter === 'available' ? 'is-active' : ''}`}
                  onClick={() => setStockFilter('available')}
                >
                  Con disponibles
                </button>
                <button
                  type="button"
                  className={`office-filter-pill mono ${stockFilter === 'soldout' ? 'is-active' : ''}`}
                  onClick={() => setStockFilter('soldout')}
                >
                  Agotados
                </button>
              </div>
            </div>

            {feedbackMsg && (
              <p className="admin-feedback mono" style={{ marginBottom: '14px' }}>
                {feedbackMsg}
              </p>
            )}
            {imageGenError && (
              <p className="mono admin-artwork-error" style={{ marginBottom: '14px' }}>
                {imageGenError}
              </p>
            )}

            <div className="admin-lots-list">
              {filteredStockLots.length === 0 ? (
                <p className="mono" style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  No se encontraron lotes con ese filtro.
                </p>
              ) : (
                filteredStockLots.map((lot) => {
                  const econ = computeLotEconomics(lot, inventory.config);
                  const lotCat = resolveLotCategory(lot, inventory.config);
                  const lotImg = resolveLotImageUrl(lot, inventory.config);
                  const isRegenerating = regenLotId === lot.lotId;
                  const isWaBusy = waCardBusyKey === `${lot.lotId}-es`;
                  const costInputVal =
                    lot.lotId in lotCostDrafts
                      ? lotCostDrafts[lot.lotId]
                      : lot.productionCostUsd !== undefined
                        ? String(lot.productionCostUsd)
                        : '';
                  const noteInputVal =
                    lot.lotId in lotCostNoteDrafts
                      ? lotCostNoteDrafts[lot.lotId]
                      : lot.costNotes || '';
                  const isCostDirty =
                    lot.lotId in lotCostDrafts || lot.lotId in lotCostNoteDrafts;
                  const costSaved = lotCostSavedId === lot.lotId;

                  return (
                    <div key={lot.lotId} className="admin-lot-group">
                      <div className="admin-lot-header">
                        <div className="admin-lot-title-wrap">
                          <img
                            key={`${lot.lotId}-${lotImg}`}
                            src={lotImg}
                            alt={lot.title.es}
                            className="admin-lot-mini-thumb"
                          />
                          <div>
                            <div className="admin-lot-badges-inline">
                              <span className="lot-id-badge">{lot.lotId}</span>
                              <span
                                className="admin-category-pill mono"
                                style={{
                                  background: lotCat.gradient,
                                  color: lotCat.textOnGradient,
                                }}
                              >
                                {lotCat.stars} {lotCat.name.es} · ${econ.pricePerKgUsd}/kg
                              </span>
                              <span className="mono admin-lot-count">
                                ({econ.availableBlocks}/{econ.totalBlocks} disp. ·{' '}
                                {formatKg(econ.availableGrams)})
                              </span>
                            </div>
                            <strong className="admin-lot-title">{lot.title.es}</strong>
                          </div>
                        </div>
                        <div className="admin-lot-header-actions">
                          <button
                            type="button"
                            className="btn-wa-card mono"
                            disabled={Boolean(waCardBusyKey) || waBulkBusy}
                            title="Descargar imagen vertical 9:16 lista para enviar por WhatsApp"
                            onClick={() => void handleDownloadLotWaCard(lot, 'es')}
                          >
                            {isWaBusy ? 'Generando PNG...' : '📲 Tarjeta WA ↓'}
                          </button>
                          <button
                            type="button"
                            className="btn-wa-preview mono"
                            title="Ver vista previa, cambiar ES/EN o copiar para WhatsApp Web"
                            onClick={() => setWaPreviewLotId(lot.lotId)}
                          >
                            👁 Vista previa WA
                          </button>
                          <button
                            type="button"
                            className="btn-regen-img mono"
                            disabled={Boolean(regenLotId)}
                            onClick={() => void handleRegenerateExistingLotImage(lot)}
                          >
                            {isRegenerating ? 'Generando IA...' : '✨ Imagen IA'}
                          </button>
                          <button
                            type="button"
                            className="btn-delete-lot mono"
                            onClick={() => handleDeleteLot(lot.lotId)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>

                      <p className="admin-lot-formula">{lot.formula.es}</p>

                      {/* Per-lot Cost & Margin Bar */}
                      <div className="lot-cost-bar">
                        <div className="lot-cost-editor-group">
                          <label
                            htmlFor={`stock-cost-${lot.lotId}`}
                            className="mono lot-cost-label"
                          >
                            COSTO DEL LOTE ($ USD)
                          </label>
                          <div className="lot-cost-inputs">
                            <input
                              id={`stock-cost-${lot.lotId}`}
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min="0"
                              className="admin-input lot-cost-num mono"
                              placeholder="Ej. 120.00"
                              value={costInputVal}
                              onChange={(e) =>
                                setLotCostDrafts((prev) => ({
                                  ...prev,
                                  [lot.lotId]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCommitInlineStockCost(lot);
                                }
                              }}
                            />
                            <input
                              type="text"
                              className="admin-input lot-cost-note"
                              placeholder="Nota opcional (cacao + envases + labor)"
                              value={noteInputVal}
                              onChange={(e) =>
                                setLotCostNoteDrafts((prev) => ({
                                  ...prev,
                                  [lot.lotId]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCommitInlineStockCost(lot);
                                }
                              }}
                            />
                            <button
                              type="button"
                              className={`office-cost-save mono ${isCostDirty ? 'is-dirty' : ''}`}
                              onClick={() => handleCommitInlineStockCost(lot)}
                            >
                              {costSaved ? '✓ Guardado' : 'Guardar costo'}
                            </button>
                          </div>
                        </div>

                        <div className="lot-cost-kpis mono">
                          <div>
                            <span>VENDIDO</span>
                            <strong className="is-emerald">
                              {formatUsd(econ.soldRevenueUsd)}
                            </strong>
                          </div>
                          <div>
                            <span>STOCK</span>
                            <strong>{formatUsd(econ.availableStockValueUsd)}</strong>
                          </div>
                          <div>
                            <span>COSTO/KG</span>
                            <strong>
                              {econ.costPerKgUsd !== null ? formatUsd(econ.costPerKgUsd) : '-'}
                            </strong>
                          </div>
                          <div>
                            <span>MARGEN PROY.</span>
                            <strong
                              className={
                                econ.projectedMarginPct !== null
                                  ? econ.projectedMarginPct >= 0
                                    ? 'is-purple'
                                    : 'is-danger'
                                  : ''
                              }
                            >
                              {econ.projectedMarginPct !== null
                                ? `${econ.projectedMarginPct}% (${formatUsd(econ.projectedProfitUsd ?? 0)})`
                                : '-'}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Blocks table */}
                      <div className="admin-blocks-table">
                        {lot.blocks.map((block) => {
                          const isAvail = block.status === 'disponible';
                          return (
                            <div
                              key={`${lot.lotId}-${block.blockId}`}
                              className={`admin-block-row ${isAvail ? '' : 'is-sold'}`}
                            >
                              <div className="admin-block-info">
                                <span className="mono admin-block-id">{block.blockId}</span>
                                <span className="admin-block-weight">{block.weight_g} g</span>
                                <span className="mono admin-block-price">
                                  {formatBlockPrice(block.weight_g, econ.pricePerGramUsd)}
                                </span>
                                <span
                                  className={`block-status-badge mono ${
                                    isAvail ? 'status-available' : 'status-sold'
                                  }`}
                                >
                                  {isAvail ? 'DISPONIBLE' : 'VENDIDO'}
                                </span>
                              </div>

                              <div className="admin-block-actions">
                                <button
                                  type="button"
                                  className={`btn-toggle-status mono ${isAvail ? '' : 'is-sold'}`}
                                  onClick={() => handleToggleBlockStatus(lot.lotId, block.blockId)}
                                >
                                  {isAvail ? 'Marcar vendido' : 'Marcar disponible'}
                                </button>
                                <button
                                  type="button"
                                  className="btn-preview-label mono"
                                  onClick={() => {
                                    setUsageLabelOpen(false);
                                    setLabelPreviewTarget({
                                      lotId: lot.lotId,
                                      blockId: block.blockId,
                                    });
                                  }}
                                >
                                  🖨️ Ver / Imprimir
                                </button>
                                <button
                                  type="button"
                                  className="btn-print-label mono"
                                  disabled={pngBusyKey === `${lot.lotId}-${block.blockId}`}
                                  onClick={() => void handleSaveBlockPng(lot, block)}
                                >
                                  {pngBusyKey === `${lot.lotId}-${block.blockId}`
                                    ? 'Guardando...'
                                    : 'Etiqueta 10×10 ↓'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MARKETING WHATSAPP */}
        {activeTab === 'marketing' && (
          <div className="office-marketing-stack">
            {/* Daily 3-Status Studio Card */}
            <section className="admin-card office-marketing-hero">
              <div className="office-marketing-hero-copy">
                <span className="mono admin-step-tag">ESTADOS DIARIOS DE WHATSAPP · 9:16</span>
                <h2 className="admin-card-title">3 estados listos en un clic</h2>
                <p className="office-marketing-desc">
                  Aleatoriza 3 estados distintos (Producto, Beneficio y Zamora) con mensajes breves
                  para clientes nuevos y actuales, jerarquía tipográfica editorial e imágenes
                  validadas sin errores fácticos.
                </p>
              </div>
              <button
                type="button"
                className="btn-daily-status mono"
                onClick={() => {
                  setDailyStatusFeaturedLotId('');
                  setDailyStatusOpen(true);
                }}
              >
                🎲 Generar 3 estados diarios →
              </button>
            </section>

            {/* Equatorial Helio-Realism Social Media Photo Studio */}
            <SocialImageStudio
              lots={inventory.lots}
              config={inventory.config}
              onApplyToLot={async (lotId, imageUrl, promptSummary) => {
                const saveRes = await onSaveInventory((prev) => ({
                  ...prev,
                  lots: prev.lots.map((item) =>
                    item.lotId === lotId
                      ? {
                          ...item,
                          imageUrl,
                          imagePromptSummary: promptSummary || item.imagePromptSummary,
                        }
                      : item,
                  ),
                }));
                return saveRes ? saveRes.ok : true;
              }}
              onSendToDailyStatus={(pillar, imageUrl) => {
                setDailyStatusCustomImages((prev) => ({ ...prev, [pillar]: imageUrl }));
                setDailyStatusOpen(true);
              }}
            />

            {/* Per-lot Vertical Price Cards Grid */}
            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <span className="mono admin-step-tag">
                    TARJETAS VERTICALES DE VENTA DIRECTA POR LOTE (9:16)
                  </span>
                  <h2 className="admin-card-title">
                    Resumen visual + lista con precios de bloques disponibles
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn-wa-card mono"
                  disabled={
                    waBulkBusy ||
                    !inventory.lots.some((l) => l.blocks.some((b) => b.status === 'disponible'))
                  }
                  onClick={() => void handleDownloadAllWaCards()}
                >
                  {waBulkBusy ? 'Generando...' : '📲 Descargar todas las tarjetas ↓'}
                </button>
              </div>

              <div className="office-wa-lots-grid">
                {inventory.lots.map((lot) => {
                  const econ = computeLotEconomics(lot, inventory.config);
                  const lotCat = resolveLotCategory(lot, inventory.config);
                  const lotImg = resolveLotImageUrl(lot, inventory.config);
                  const isWaBusy = waCardBusyKey === `${lot.lotId}-es`;

                  return (
                    <article key={lot.lotId} className="office-wa-lot-card">
                      <div className="office-wa-lot-top">
                        <img
                          key={`${lot.lotId}-${lotImg}`}
                          src={lotImg}
                          alt={lot.title.es}
                          className="office-wa-lot-thumb"
                        />
                        <div className="office-wa-lot-meta">
                          <div className="admin-lot-badges-inline">
                            <span className="lot-id-badge">{lot.lotId}</span>
                            <span
                              className="admin-category-pill mono"
                              style={{
                                background: lotCat.gradient,
                                color: lotCat.textOnGradient,
                              }}
                            >
                              {lotCat.stars} ${econ.pricePerKgUsd}/kg
                            </span>
                          </div>
                          <strong className="office-wa-lot-title">{lot.title.es}</strong>
                          <span className="mono office-wa-lot-stock">
                            {econ.availableBlocks} disp. ({formatKg(econ.availableGrams)}) ·{' '}
                            {formatUsd(econ.availableStockValueUsd)}
                          </span>
                        </div>
                      </div>

                      <div className="office-wa-lot-actions">
                        <button
                          type="button"
                          className="btn-wa-card mono"
                          style={{ flex: 1 }}
                          disabled={Boolean(waCardBusyKey) || waBulkBusy}
                          onClick={() => void handleDownloadLotWaCard(lot, 'es')}
                        >
                          {isWaBusy ? 'Generando PNG...' : '📲 Tarjeta PNG (ES) ↓'}
                        </button>
                        <button
                          type="button"
                          className="btn-wa-preview mono"
                          onClick={() => setWaPreviewLotId(lot.lotId)}
                        >
                          👁 Vista previa
                        </button>
                        <button
                          type="button"
                          className="btn-regen-img mono"
                          onClick={() => {
                            setDailyStatusFeaturedLotId(lot.lotId);
                            setDailyStatusOpen(true);
                          }}
                          title={`Abrir estados diarios con ${lot.lotId}`}
                        >
                          ✨ Estado Diario
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: PRODUCCIÓN (+ NUEVO LOTE) */}
        {activeTab === 'produccion' && (
          <form className="admin-card" onSubmit={handleAddProduction}>
            <div className="admin-card-head">
              <div>
                <span className="mono admin-step-tag">NUEVA PRODUCCIÓN AL STOCK · SECCIÓN 01</span>
                <h2 className="admin-card-title">Crear nuevo lote de bloques ({nextLotId})</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-back-home mono"
                  onClick={() => handleSelectTab('lab')}
                >
                  🧪 Лаборатория (Lab)
                </button>
                <span className="mono admin-source-pill">
                  {lotsSource === 'api'
                    ? `● ${incaLots.length} lotes publicados con NFT (Almacén)`
                    : lotsSource === 'loading'
                      ? 'Cargando lotes con NFT...'
                      : lotsSource === 'empty'
                        ? 'Sin lotes publicados con NFT'
                        : 'Error al conectar con Inca Trail'}
                </span>
                <button
                  type="button"
                  className="btn-back-home mono"
                  onClick={handleRefreshIncaLots}
                  disabled={lotsSource === 'loading'}
                >
                  ↻ Actualizar
                </button>
              </div>
            </div>

            {labTransferPayload && (
              <div className="lab-transfer-banner">
                <div className="lab-transfer-head">
                  <span className="lab-transfer-tag mono">
                    🧪 ПРЕДЗАПОЛНЕНО ИЗ ЛАБОРАТОРИИ · {labTransferPayload.sourceRecipeName}
                  </span>
                  <button
                    type="button"
                    className="btn-back-home mono"
                    onClick={() => setLabTransferPayload(null)}
                  >
                    ✕ Отвязать рецепт
                  </button>
                </div>
                <div className="lab-transfer-meta mono">
                  <span>Какао: {labTransferPayload.cacaoPercentage.toFixed(1)}%</span>
                  <span>COGS: ${labTransferPayload.cogsPerKgUsd.toFixed(2)}/кг</span>
                  <span>
                    КБЖУ 100г: {labTransferPayload.nutritionPer100g.kcal} kcal · Ж{' '}
                    {labTransferPayload.nutritionPer100g.fat}g · Б{' '}
                    {labTransferPayload.nutritionPer100g.protein}g
                  </span>
                  <span>
                    Порция 20г: {labTransferPayload.nutritionPer20g.kcal} kcal · Na{' '}
                    {labTransferPayload.nutritionPer20g.sodiumMg}mg
                  </span>
                </div>
                {labTransferPayload.ingredientTags.length > 0 && (
                  <div className="lab-tags-row" style={{ marginTop: '8px' }}>
                    {labTransferPayload.ingredientTags.map((tag) => (
                      <span key={tag} className="lab-tag-pill mono">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {draftTotalGrams > 0 && (
                  <div style={{ marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn-back-home mono"
                      onClick={() => {
                        const synced =
                          Math.round(
                            labTransferPayload.cogsPerKgUsd * (draftTotalGrams / 1000) * 100,
                          ) / 100;
                        setLotProductionCostInput(String(synced));
                      }}
                    >
                      ↻ Пересчитать стоимость по весу блоков ({formatKg(draftTotalGrams)} → $
                      {(
                        labTransferPayload.cogsPerKgUsd *
                        (draftTotalGrams / 1000)
                      ).toFixed(2)}
                      )
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="admin-form-grid">
              <div className="admin-field">
                <label htmlFor="inca-lot-select" className="mono admin-label">
                  1. Lote publicado con NFT (Almacén / Inca Trail Foods)
                </label>
                <select
                  id="inca-lot-select"
                  className="admin-input"
                  value={selectedIncaId}
                  onChange={(e) => setSelectedIncaId(e.target.value)}
                  disabled={incaLots.length === 0}
                  required
                >
                  {incaLots.length === 0 ? (
                    <option value="">
                      {lotsSource === 'loading'
                        ? 'Cargando lotes publicados con NFT...'
                        : lotsSource === 'error'
                          ? 'Error al cargar lotes desde Inca Trail / Almacén'
                          : 'No hay lotes publicados con NFT en Almacén'}
                    </option>
                  ) : (
                    incaLots.map((lot) => {
                      const stockTag =
                        typeof lot.availableKg === 'number'
                          ? lot.availableKg > 0
                            ? ` · ${lot.availableKg} kg disp.`
                            : ' · Distribuido (0 kg)'
                          : '';
                      return (
                        <option key={lot.sourceBatchId} value={lot.sourceBatchId}>
                          {lot.sourceBatchId} • NFT #{lot.nftTokenId} - {lot.title}
                          {lot.community ? ` (${lot.community})` : ''}
                          {stockTag}
                        </option>
                      );
                    })
                  )}
                </select>

                {selectedIncaLot && (
                  <div
                    className="mono"
                    style={{
                      marginTop: '6px',
                      fontSize: '0.75rem',
                      color: 'var(--ink-muted)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <span>NFT #{selectedIncaLot.nftTokenId}</span>
                    {selectedIncaLot.farmerName && <span>· {selectedIncaLot.farmerName}</span>}
                    {selectedIncaLot.community && <span>· {selectedIncaLot.community}</span>}
                    <a
                      href={selectedIncaLot.traceUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--purple-raw)', textDecoration: 'underline' }}
                    >
                      Ver en Inca Trail ↗
                    </a>
                  </div>
                )}

                {lotsSource === 'empty' && (
                  <p
                    className="mono"
                    style={{ marginTop: '6px', fontSize: '0.75rem', color: 'var(--ink-muted)' }}
                  >
                    Solo aparecen lotes cerrados con NFT acuñado en Almacén y publicados en Inca
                    Trail Foods.
                  </p>
                )}
                {lotsSource === 'error' && (
                  <p
                    className="mono"
                    style={{ marginTop: '6px', fontSize: '0.75rem', color: '#B91C1C' }}
                  >
                    No se pudo cargar /api/itf/showcase ({lotsError || 'error de red'}). Pulsa
                    Actualizar.
                  </p>
                )}
              </div>

              <div className="admin-field">
                <label htmlFor="lot-price-kg" className="mono admin-label">
                  2. Precio de venta por kg ($ USD / kg)
                </label>
                <input
                  id="lot-price-kg"
                  type="number"
                  inputMode="decimal"
                  step="1"
                  min="1"
                  className="admin-input mono"
                  value={lotPricePerKgInput}
                  onChange={(e) => setLotPricePerKgInput(e.target.value)}
                  placeholder="100"
                  required
                />
                <p className="mono admin-price-internal-hint">
                  Uso interno para auto-calcular bloques (el sitio público oculta $/kg) · Ref.
                  cliente: ${(parsedLotPricePerKg / 10).toFixed(2)}/100 g · $
                  {(parsedLotPricePerKg / 50).toFixed(2)}/taza (20 g)
                </p>
                <div className="admin-category-row">
                  <span
                    className="admin-category-pill mono"
                    style={{
                      background: resolvedCategoryMeta.gradient,
                      color: resolvedCategoryMeta.textOnGradient,
                    }}
                  >
                    {resolvedCategoryMeta.stars} {resolvedCategoryMeta.name.es} · $
                    {parsedLotPricePerKg}/kg
                  </span>
                  <select
                    aria-label="Categoría de rareza"
                    className="admin-input admin-category-select mono"
                    value={categoryOverride}
                    onChange={(e) =>
                      setCategoryOverride(e.target.value as LotCategoryId | 'auto')
                    }
                  >
                    <option value="auto">Auto según $/kg</option>
                    {LOT_CATEGORY_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {LOT_CATEGORIES[id].stars} {LOT_CATEGORIES[id].name.es} (
                        {LOT_CATEGORIES[id].priceRangeLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cost of Goods / Production Cost for the new lot */}
              <div className="admin-field">
                <label htmlFor="lot-prod-cost" className="mono admin-label">
                  3. Costo total de producción del lote ($ USD, opcional)
                </label>
                <input
                  id="lot-prod-cost"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  className="admin-input mono"
                  placeholder="Ej. 115.00 (cacao + ingredientes + envases + labor)"
                  value={lotProductionCostInput}
                  onChange={(e) => setLotProductionCostInput(e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label htmlFor="lot-cost-notes" className="mono admin-label">
                  Detalle del costo (opcional)
                </label>
                <input
                  id="lot-cost-notes"
                  type="text"
                  className="admin-input"
                  placeholder="Ej. 2 kg cacao + panela + bolsas vacío + mano de obra"
                  value={lotCostNotesInput}
                  onChange={(e) => setLotCostNotesInput(e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label htmlFor="lot-custom-title" className="mono admin-label">
                  Nombre de la partida (opcional)
                </label>
                <input
                  id="lot-custom-title"
                  type="text"
                  className="admin-input"
                  placeholder={selectedIncaLot?.title || 'Ej. Cosecha Napurak - Sinergia INCA'}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label htmlFor="lot-tasting-notes" className="mono admin-label">
                  Notas de cata / Perfil de sabor (ES)
                </label>
                <input
                  id="lot-tasting-notes"
                  type="text"
                  className="admin-input"
                  placeholder="Ej. Mora silvestre, flores blancas, vainilla amazónica y sal marina"
                  value={tastingNotesInput}
                  onChange={(e) => setTastingNotesInput(e.target.value)}
                />
              </div>

              <div className="admin-field admin-field-full">
                <label htmlFor="recipe-input" className="mono admin-label">
                  4. Receta / Fórmula ES (etiqueta limpia - se usa también para la imagen IA)
                </label>
                <textarea
                  id="recipe-input"
                  rows={3}
                  className="admin-input"
                  value={recipeText}
                  onChange={(e) => setRecipeText(e.target.value)}
                  placeholder="Pega aquí la receta exacta de la calculadora..."
                  required
                />
              </div>

              {(labTransferPayload ||
                recipeTextEn ||
                tastingNotesEnInput ||
                descriptionEsInput ||
                descriptionEnInput) && (
                <>
                  <div className="admin-field admin-field-full">
                    <label htmlFor="recipe-input-en" className="mono admin-label">
                      4b. Formula / Ingredients (EN - Clean Label)
                    </label>
                    <textarea
                      id="recipe-input-en"
                      rows={2}
                      className="admin-input"
                      value={recipeTextEn}
                      onChange={(e) => setRecipeTextEn(e.target.value)}
                      placeholder="Peeled unfermented raw purple cacao nibs..."
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="lot-tasting-notes-en" className="mono admin-label">
                      Tasting notes (EN)
                    </label>
                    <input
                      id="lot-tasting-notes-en"
                      type="text"
                      className="admin-input"
                      value={tastingNotesEnInput}
                      onChange={(e) => setTastingNotesEnInput(e.target.value)}
                    />
                  </div>

                  <div className="admin-field">
                    <label htmlFor="lot-desc-es" className="mono admin-label">
                      Descripción vitrina / WhatsApp (ES)
                    </label>
                    <textarea
                      id="lot-desc-es"
                      rows={2}
                      className="admin-input"
                      value={descriptionEsInput}
                      onChange={(e) => setDescriptionEsInput(e.target.value)}
                    />
                  </div>

                  <div className="admin-field admin-field-full">
                    <label htmlFor="lot-desc-en" className="mono admin-label">
                      Storefront / WhatsApp description (EN)
                    </label>
                    <textarea
                      id="lot-desc-en"
                      rows={2}
                      className="admin-input"
                      value={descriptionEnInput}
                      onChange={(e) => setDescriptionEnInput(e.target.value)}
                    />
                  </div>
                </>
              )}

              {/* Artwork generation block */}
              <div className="admin-field admin-field-full">
                <div className="admin-artwork-box">
                  <div className="admin-artwork-head">
                    <div>
                      <span className="mono admin-label">
                        5. Imagen Equatorial Helio-Realism del lote (IA · categoría + botánicos + datos Almacén)
                      </span>
                      <label className="admin-checkbox-label">
                        <input
                          type="checkbox"
                          checked={autoGenerateImage}
                          onChange={(e) => setAutoGenerateImage(e.target.checked)}
                        />
                        <span>
                          Generar automáticamente al crear el lote si no hay vista previa
                        </span>
                      </label>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <select
                        aria-label="Estilo visual Equatorial Helio-Realism"
                        className="admin-input mono"
                        style={{ width: 'auto', minWidth: '210px' }}
                        value={lotTemplateMode}
                        onChange={(e) =>
                          setLotTemplateMode(e.target.value as EquatorialTemplateMode)
                        }
                      >
                        <option value="lot_card">Producto (Piedra Andina + Porcelana)</option>
                        <option value="hero_scroll">Hero &amp; Scroll-Stopper (Vaso + Cáustica)</option>
                        <option value="ritual_lifestyle">Ritual Lifestyle (Manos + Cuchillo)</option>
                      </select>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={
                          !selectedIncaLot || !recipeText.trim() || imageGenBusy || creatingLotBusy
                        }
                        onClick={() => void handleGeneratePreviewImage()}
                      >
                        {imageGenBusy
                          ? 'Generando imagen IA...'
                          : previewImageUrl
                            ? '↻ Regenerar vista previa IA'
                            : '✨ Generar vista previa ahora'}
                      </button>
                    </div>
                  </div>

                  <div className="admin-artwork-preview-row">
                    <div className="admin-artwork-thumb-box">
                      <img
                        src={previewImageUrl || resolvedCategoryMeta.fallbackImage}
                        alt="Vista previa de imagen del lote"
                        className="admin-artwork-thumb"
                      />
                      <span className="admin-artwork-thumb-tag mono">
                        {previewImageUrl ? 'IMAGEN IA LISTA' : 'FALLBACK CATEGORÍA'}
                      </span>
                    </div>
                    <div className="admin-artwork-meta">
                      <label htmlFor="lot-image-url" className="mono admin-label">
                        URL de imagen (se llena automáticamente con IA o pega una URL propia)
                      </label>
                      <input
                        id="lot-image-url"
                        type="url"
                        className="admin-input mono"
                        placeholder="Se generará automáticamente al crear el lote..."
                        value={previewImageUrl}
                        onChange={(e) => setPreviewImageUrl(e.target.value)}
                      />
                      {previewPromptSummary && (
                        <p className="mono admin-artwork-summary">
                          Contexto usado: {previewPromptSummary}
                        </p>
                      )}
                      {imageGenError && (
                        <p className="mono admin-artwork-error">{imageGenError}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="admin-field admin-field-full">
                <label htmlFor="weights-csv" className="mono admin-label">
                  6. Gramaje de los bloques (separados por coma, ej: 178, 186, 150)
                </label>
                <div className="admin-weights-row">
                  <input
                    id="weights-csv"
                    type="text"
                    className="admin-input"
                    placeholder="178, 186, 150, 340"
                    value={weightsCsv}
                    onChange={(e) => setWeightsCsv(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setExtraWeights((prev) => [...prev, ''])}
                  >
                    + Campo individual
                  </button>
                </div>

                {extraWeights.length > 0 && (
                  <div className="admin-extra-weights">
                    {extraWeights.map((val, i) => (
                      <div key={i} className="admin-extra-weight-chip">
                        <input
                          type="number"
                          min={1}
                          className="admin-input admin-input-sm"
                          placeholder="g"
                          value={val}
                          onChange={(e) => {
                            const next = [...extraWeights];
                            next[i] = e.target.value;
                            setExtraWeights(next);
                          }}
                        />
                        <button
                          type="button"
                          className="btn-remove-sm"
                          aria-label="Quitar"
                          onClick={() =>
                            setExtraWeights((prev) => prev.filter((_, idx) => idx !== i))
                          }
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {parsedWeights.length > 0 && (
                  <>
                    <div className="admin-preview-chips">
                      {parsedWeights.map((w, idx) => (
                        <span key={`${w}-${idx}`} className="admin-preview-chip mono">
                          #{String(nextLotNumber).padStart(2, '0')}-
                          {String(idx + 1).padStart(2, '0')} • {w} g •{' '}
                          {formatBlockPrice(w, lotPricePerGramPreview)}
                        </span>
                      ))}
                    </div>

                    <div className="office-draft-econ mono">
                      <span>
                        Total: <strong>{formatKg(draftTotalGrams)}</strong> ({parsedWeights.length}{' '}
                        bloques)
                      </span>
                      <span>
                        Ingreso potencial: <strong>{formatUsd(draftPotentialRevenue)}</strong>
                      </span>
                      {draftCostPerKg !== null && (
                        <span>
                          Costo/kg: <strong>{formatUsd(draftCostPerKg)}</strong>
                        </span>
                      )}
                      {draftProjectedProfit !== null && draftMarginPct !== null && (
                        <span className={draftProjectedProfit >= 0 ? 'is-emerald' : 'is-danger'}>
                          Ganancia est.:{' '}
                          <strong>
                            {formatUsd(draftProjectedProfit)} ({draftMarginPct}%)
                          </strong>
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="admin-form-footer">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  !selectedIncaLot ||
                  parsedWeights.length === 0 ||
                  !recipeText.trim() ||
                  creatingLotBusy ||
                  imageGenBusy
                }
              >
                {creatingLotBusy
                  ? autoGenerateImage && !previewImageUrl
                    ? 'Generando imagen IA y creando lote...'
                    : 'Creando lote...'
                  : `Agregar ${parsedWeights.length || ''} bloques al stock →`}
              </button>
              {feedbackMsg && <span className="admin-feedback mono">{feedbackMsg}</span>}
            </div>
          </form>
        )}

        {/* TAB: QR & RETENCIÓN (CRM) */}
        {activeTab === 'comunidad' && (
          <AdminRetentionTab inventory={inventory} />
        )}

        {/* TAB 5: ЛАБОРАТОРИЯ РЕЦЕПТОВ (LAB 3.0 R&D) */}
        {activeTab === 'lab' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {onOpenStandaloneLab && (
              <div className="admin-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong className="mono" style={{ fontSize: '0.82rem' }}>ORO PÚRPURA · FLAVOR LAB OS 3.0</strong>
                  <div style={{ fontSize: '0.88rem', color: '#524B5E' }}>
                    Отдельное R&amp;D-приложение на <code>/lab</code> с 4 фракциями FMAD, ИИ-собеседником, библиотекой знаний и голосовой оценкой.
                  </div>
                </div>
                <button type="button" className="btn btn-primary mono" onClick={onOpenStandaloneLab}>
                  Открыть /lab →
                </button>
              </div>
            )}
            <LabModule
              almacenLots={incaLots}
              refreshSignal={labRefreshSignal}
              onExitToOffice={() => handleSelectTab('resumen')}
              onTransferToSection01={handleTransferRecipeToSection01}
            />
          </div>
        )}

        {/* TAB 6: AJUSTES & DATOS */}
        {activeTab === 'ajustes' && (
          <div className="office-settings-stack">
            {/* Backup & Restore Data Card */}
            <section className="admin-card">
              <div className="admin-card-head">
                <div>
                  <span className="mono admin-step-tag">RESPALDO Y SINCRONIZACIÓN LOCAL</span>
                  <h2 className="admin-card-title">Exportar, importar o restaurar inventario</h2>
                </div>
              </div>

              <div className="office-backup-row">
                <button type="button" className="btn btn-primary" onClick={handleExportJson}>
                  ⬇ Exportar respaldo inventory.json
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => importFileRef.current?.click()}
                >
                  ⬆ Importar inventory.json
                </button>
                <input
                  ref={importFileRef}
                  type="file"
                  accept="application/json,.json"
                  style={{ display: 'none' }}
                  onChange={(e) => void handleImportJsonFile(e)}
                />

                {!confirmReset ? (
                  <button
                    type="button"
                    className="btn-delete-lot mono"
                    onClick={() => setConfirmReset(true)}
                  >
                    Restaurar inventario base
                  </button>
                ) : (
                  <div className="office-reset-confirm">
                    <span className="mono" style={{ fontSize: '0.74rem', color: '#991B1B' }}>
                      ¿Seguro? Se borrarán cambios locales:
                    </span>
                    <button
                      type="button"
                      className="btn-delete-lot mono"
                      style={{ borderColor: '#991B1B', color: '#991B1B', fontWeight: 700 }}
                      onClick={() => {
                        onResetToDefault();
                        setConfirmReset(false);
                        setDataNoticeMsg('✓ Inventario restaurado al estado base.');
                        window.setTimeout(() => setDataNoticeMsg(''), 3500);
                      }}
                    >
                      Sí, restaurar
                    </button>
                    <button
                      type="button"
                      className="btn-back-home mono"
                      onClick={() => setConfirmReset(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              {dataNoticeMsg && (
                <p className="admin-feedback mono" style={{ marginTop: '12px', marginBottom: 0 }}>
                  {dataNoticeMsg}
                </p>
              )}
            </section>

            {/* Site Commercial Variables Form */}
            <form
              className="admin-card"
              onSubmit={async (e) => {
                e.preventDefault();
                const parsedGram = Number.parseFloat(pricePerGram);
                const parsedDiscount = Number.parseFloat(b2bDiscount);
                const parsedMin = Number.parseFloat(b2bMinKg);

                const cleanGa4 = sanitizeGa4Id(ga4MeasurementId);
                const cleanMeta = sanitizeMetaPixelId(metaPixelId);
                const cleanTiktok = sanitizeTikTokPixelId(tiktokPixelId);
                setGa4Draft(null);
                setMetaPixelDraft(null);
                setTiktokPixelDraft(null);
                setAppendUtmDraft(null);

                const saveRes = await onSaveInventory((prev) => ({
                  ...prev,
                  config: {
                    ...prev.config,
                    whatsappPhone: resolveActiveWhatsAppPhone(whatsappPhone),
                    pricePerGramUsd:
                      Number.isFinite(parsedGram) && parsedGram > 0 ? parsedGram : 0.1,
                    b2bDiscountPercent:
                      Number.isFinite(parsedDiscount) && parsedDiscount > 0 ? parsedDiscount : 40,
                    b2bMinKgPerMonth:
                      Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : 3,
                    googleSheetsCsvUrl: sheetsUrl.trim(),
                    whatsappTemplates: {
                      ...prev.config.whatsappTemplates,
                      blockEs: tplBlockEs,
                      blockEn: tplBlockEn,
                      b2bEs: tplB2bEs,
                      generalEs: tplGeneralEs,
                    },
                    logistics: {
                      ...prev.config.logistics,
                      shippingTitleEs,
                      shippingBodyEs,
                      paymentsTitleEs,
                      paymentsSummaryEs,
                      paymentsSummaryEn,
                    },
                    marketing: {
                      ga4MeasurementId: cleanGa4 || undefined,
                      metaPixelId: cleanMeta || undefined,
                      tiktokPixelId: cleanTiktok || undefined,
                      appendUtmToWhatsApp,
                    },
                  },
                }));
                if (saveRes && !saveRes.ok) {
                  setSettingsSavedMsg(
                    `⚠️ Guardado localmente, pero falló la sincronización en la nube: ${saveRes.error || 'Error de red'}.`,
                  );
                } else {
                  setSettingsSavedMsg('✓ Variables guardadas y sincronizadas en la nube.');
                }
                window.setTimeout(() => setSettingsSavedMsg(''), 4500);
              }}
            >
              <div className="admin-card-head">
                <div>
                  <span className="mono admin-step-tag">
                    EDITOR DE VARIABLES (WHATSAPP, PAGOS, PRECIOS Y MENSAJES)
                  </span>
                  <h2 className="admin-card-title">Configuración comercial del sitio</h2>
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="cfg-wa-phone" className="mono admin-label">
                    Teléfono WhatsApp Business (sin +)
                  </label>
                  <input
                    id="cfg-wa-phone"
                    type="text"
                    className="admin-input mono"
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    placeholder="593989857135"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-price-g" className="mono admin-label">
                    Tarifa base por defecto ($ USD por gramo - ej: 0.10 = $100/kg)
                  </label>
                  <input
                    id="cfg-price-g"
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="admin-input mono"
                    value={pricePerGram}
                    onChange={(e) => setPricePerGram(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-b2b-discount" className="mono admin-label">
                    Descuento B2B (%)
                  </label>
                  <input
                    id="cfg-b2b-discount"
                    type="number"
                    min="1"
                    max="90"
                    className="admin-input mono"
                    value={b2bDiscount}
                    onChange={(e) => setB2bDiscount(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-b2b-min" className="mono admin-label">
                    Pedido mínimo B2B (kg / mes)
                  </label>
                  <input
                    id="cfg-b2b-min"
                    type="number"
                    min="1"
                    className="admin-input mono"
                    value={b2bMinKg}
                    onChange={(e) => setB2bMinKg(e.target.value)}
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="cfg-sheets-url" className="mono admin-label">
                    Google Sheets CSV URL (opcional para sincronizar stock externo)
                  </label>
                  <input
                    id="cfg-sheets-url"
                    type="url"
                    className="admin-input mono"
                    value={sheetsUrl}
                    onChange={(e) => setSheetsUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="cfg-tpl-block-es" className="mono admin-label">
                    Mensaje WhatsApp al reservar bloque (ES) - Variables: {'{blockId}'},{' '}
                    {'{weight_g}'}, {'{price}'}, {'{lotId}'}, {'{lotTitle}'}
                  </label>
                  <textarea
                    id="cfg-tpl-block-es"
                    rows={2}
                    className="admin-input"
                    value={tplBlockEs}
                    onChange={(e) => setTplBlockEs(e.target.value)}
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="cfg-tpl-block-en" className="mono admin-label">
                    Mensaje WhatsApp al reservar bloque (EN)
                  </label>
                  <textarea
                    id="cfg-tpl-block-en"
                    rows={2}
                    className="admin-input"
                    value={tplBlockEn}
                    onChange={(e) => setTplBlockEn(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-tpl-b2b-es" className="mono admin-label">
                    Mensaje WhatsApp B2B (ES) - {'{b2bDiscount}'}, {'{b2bMin}'}
                  </label>
                  <textarea
                    id="cfg-tpl-b2b-es"
                    rows={2}
                    className="admin-input"
                    value={tplB2bEs}
                    onChange={(e) => setTplB2bEs(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-tpl-gen-es" className="mono admin-label">
                    Mensaje WhatsApp general (Header / Footer, ES)
                  </label>
                  <textarea
                    id="cfg-tpl-gen-es"
                    rows={2}
                    className="admin-input"
                    value={tplGeneralEs}
                    onChange={(e) => setTplGeneralEs(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-ship-title" className="mono admin-label">
                    Título de envío (ES)
                  </label>
                  <input
                    id="cfg-ship-title"
                    type="text"
                    className="admin-input"
                    value={shippingTitleEs}
                    onChange={(e) => setShippingTitleEs(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-pay-title" className="mono admin-label">
                    Título de pagos (ES)
                  </label>
                  <input
                    id="cfg-pay-title"
                    type="text"
                    className="admin-input"
                    value={paymentsTitleEs}
                    onChange={(e) => setPaymentsTitleEs(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-ship-body" className="mono admin-label">
                    Condiciones de envío Servientrega (ES)
                  </label>
                  <textarea
                    id="cfg-ship-body"
                    rows={2}
                    className="admin-input"
                    value={shippingBodyEs}
                    onChange={(e) => setShippingBodyEs(e.target.value)}
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="cfg-pay-summary-es" className="mono admin-label">
                    Tipos de pago aceptados (ES)
                  </label>
                  <textarea
                    id="cfg-pay-summary-es"
                    rows={2}
                    className="admin-input"
                    value={paymentsSummaryEs}
                    onChange={(e) => setPaymentsSummaryEs(e.target.value)}
                  />
                </div>

                <div className="admin-field admin-field-full">
                  <label htmlFor="cfg-pay-summary-en" className="mono admin-label">
                    Tipos de pago aceptados (EN)
                  </label>
                  <input
                    id="cfg-pay-summary-en"
                    type="text"
                    className="admin-input"
                    value={paymentsSummaryEn}
                    onChange={(e) => setPaymentsSummaryEn(e.target.value)}
                  />
                </div>

                <div className="admin-pixel-panel">
                  <div className="admin-pixel-panel-head">
                    <div>
                      <h3 className="admin-pixel-panel-title">
                        Analítica, Píxeles de Anuncios &amp; Atribución UTM
                      </h3>
                      <p className="admin-pixel-panel-sub">
                        Pega tus IDs oficiales para medir visitas, selección de lotes y clics a WhatsApp (no se cargan en /admin).
                      </p>
                    </div>
                    <div className="admin-pixel-status-row">
                      <span
                        className={`admin-pixel-pill mono ${sanitizeGa4Id(ga4MeasurementId) ? 'is-active' : ''}`}
                      >
                        GA4: {sanitizeGa4Id(ga4MeasurementId) ? 'Activo' : 'Inactivo'}
                      </span>
                      <span
                        className={`admin-pixel-pill mono ${sanitizeMetaPixelId(metaPixelId) ? 'is-active' : ''}`}
                      >
                        Meta: {sanitizeMetaPixelId(metaPixelId) ? 'Activo' : 'Inactivo'}
                      </span>
                      <span
                        className={`admin-pixel-pill mono ${sanitizeTikTokPixelId(tiktokPixelId) ? 'is-active' : ''}`}
                      >
                        TikTok: {sanitizeTikTokPixelId(tiktokPixelId) ? 'Activo' : 'Inactivo'}
                      </span>
                      <span
                        className={`admin-pixel-pill mono ${appendUtmToWhatsApp ? 'is-active' : ''}`}
                      >
                        UTM → WA: {appendUtmToWhatsApp ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>

                  <div className="admin-pixel-grid">
                    <div className="admin-field">
                      <label htmlFor="cfg-ga4-id" className="mono admin-label">
                        Google Analytics 4 (Measurement ID)
                      </label>
                      <input
                        id="cfg-ga4-id"
                        type="text"
                        className="admin-input mono"
                        value={ga4MeasurementId}
                        onChange={(e) => setGa4Draft(e.target.value)}
                        placeholder="G-XXXXXXXXXX"
                      />
                    </div>

                    <div className="admin-field">
                      <label htmlFor="cfg-meta-pixel" className="mono admin-label">
                        Meta / Facebook Pixel ID
                      </label>
                      <input
                        id="cfg-meta-pixel"
                        type="text"
                        inputMode="numeric"
                        className="admin-input mono"
                        value={metaPixelId}
                        onChange={(e) => setMetaPixelDraft(e.target.value)}
                        placeholder="123456789012345"
                      />
                    </div>

                    <div className="admin-field">
                      <label htmlFor="cfg-tiktok-pixel" className="mono admin-label">
                        TikTok Pixel ID
                      </label>
                      <input
                        id="cfg-tiktok-pixel"
                        type="text"
                        className="admin-input mono"
                        value={tiktokPixelId}
                        onChange={(e) => setTiktokPixelDraft(e.target.value)}
                        placeholder="CXXXXXXXXXXXXXXX"
                      />
                    </div>
                  </div>

                  <label className="admin-checkbox-row" htmlFor="cfg-append-utm">
                    <input
                      id="cfg-append-utm"
                      type="checkbox"
                      checked={appendUtmToWhatsApp}
                      onChange={(e) => setAppendUtmDraft(e.target.checked)}
                    />
                    <span>
                      Adjuntar etiqueta corta de origen/campaña (<code>[Ref: utm_source · utm_campaign]</code>) al mensaje de WhatsApp cuando el cliente llegue desde un anuncio
                    </span>
                  </label>
                </div>
              </div>

              <div className="admin-form-footer">
                <button type="submit" className="btn btn-primary">
                  Guardar variables del sitio
                </button>
                {settingsSavedMsg && (
                  <span className="admin-feedback mono">{settingsSavedMsg}</span>
                )}
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (hidden inside Lab where Lab's own 5-tab Bottom Bar takes over) */}
      {activeTab !== 'lab' && (
        <nav className="office-mobile-dock" aria-label="Navegación móvil de oficina">
          <button
            type="button"
            className={`office-dock-btn ${activeTab === 'resumen' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('resumen')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              📊
            </span>
            <span className="office-dock-label mono">Resumen</span>
            {businessSummary.lotsMissingCost > 0 && (
              <span className="office-dock-dot is-warn" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className={`office-dock-btn ${activeTab === 'stock' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('stock')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              📦
            </span>
            <span className="office-dock-label mono">Stock</span>
            <span className="office-dock-count mono">{businessSummary.availableBlocks}</span>
          </button>

          <button
            type="button"
            className={`office-dock-btn ${activeTab === 'marketing' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('marketing')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              📲
            </span>
            <span className="office-dock-label mono">WA</span>
          </button>

          <button
            type="button"
            className={`office-dock-btn ${activeTab === 'comunidad' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('comunidad')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              🔁
            </span>
            <span className="office-dock-label mono">QR</span>
          </button>

          <button
            type="button"
            className={`office-dock-btn ${activeTab === 'produccion' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('produccion')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              🏭
            </span>
            <span className="office-dock-label mono">+ Lote</span>
          </button>

          <button
            type="button"
            className="office-dock-btn"
            onClick={() => handleSelectTab('lab')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              🧪
            </span>
            <span className="office-dock-label mono">Lab</span>
          </button>

          <button
            type="button"
            className={`office-dock-btn ${activeTab === 'ajustes' ? 'is-active' : ''}`}
            onClick={() => handleSelectTab('ajustes')}
          >
            <span className="office-dock-icon" aria-hidden="true">
              ⚙️
            </span>
            <span className="office-dock-label mono">Ajustes</span>
          </button>
        </nav>
      )}

      {previewLot && (
        <LotWhatsAppCardModal
          lot={previewLot}
          config={inventory.config}
          onClose={() => setWaPreviewLotId('')}
        />
      )}

      {dailyStatusOpen && (
        <DailyStatusModal
          config={inventory.config}
          lots={inventory.lots}
          initialCustomImages={dailyStatusCustomImages}
          initialFeaturedLotId={dailyStatusFeaturedLotId || undefined}
          onClose={() => setDailyStatusOpen(false)}
        />
      )}

      {usageLabelOpen && (
        <UsageGuideLabelModal
          whatsappPhone={inventory.config.whatsappPhone}
          onClose={() => setUsageLabelOpen(false)}
        />
      )}

      {labelPreviewLot && labelPreviewBlock && (
        <LabelPrintModal
          lot={labelPreviewLot}
          block={labelPreviewBlock}
          config={inventory.config}
          onClose={() => setLabelPreviewTarget(null)}
        />
      )}
    </section>
  );
}
