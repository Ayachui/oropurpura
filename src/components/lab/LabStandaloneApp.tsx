import { useCallback, useEffect, useMemo, useState } from 'react';
import type { IncaTrailLotLink } from '../../types/inventory';
import type {
  LabBaseFractionId,
  LabBatchMode,
  LabChatProposedAction,
  LabChatSessionRecord,
  LabDraftInput,
  LabEvaluationRecord,
  LabHypothesisRecord,
  LabIngredient,
  LabKnowledgeEntry,
  LabProductFormat,
  LabProductionLog,
  LabRecipe,
  LabRecipeItemInput,
  LabRecipeStatus,
  LabRulePatchRecord,
  LabSettings,
  LabTriggerSource,
  RecipeToLotPayload,
} from '../../types/lab';
import { DEFAULT_LAB_SETTINGS } from '../../types/lab';
import {
  buildComputedSnapshot,
  buildRecipeToLotPayload,
  evaluateLabRecipe,
  scaleRecipeToTargetBatch,
} from '../../lib/labEngine';
import {
  buildTemplateItemsFromNibs,
  LAB_QUICK_TEMPLATES,
  SEED_INGREDIENTS,
  type LabTemplateId,
} from '../../lib/seedIngredients';
import { SEED_KNOWLEDGE } from '../../lib/seedKnowledge';
import {
  checkAdminSession,
  consumeAdminHashToken,
  hasInjectedWallet,
  openBaseAdminSso,
  readStoredAdminToken,
  signInAdminWithWallet,
  signOutAdminSession,
} from '../../utils/adminAuth';
import { fetchIncaTrailLots } from '../../utils/incaTrailLots';
import {
  createLabHypothesisApi,
  createLabIngredientApi,
  createLabKnowledgeApi,
  createLabPatchApi,
  deleteLabIngredientApi,
  deleteLabRecipeApi,
  fetchLabBootstrap,
  fetchLabRdBootstrap,
  proposeLabResearchApi,
  saveLabRecipeApi,
  saveLabSettingsApi,
  updateLabIngredientApi,
} from '../../utils/labApi';
import { copyOrderText } from '../../utils/whatsapp';
import { LabAiChatPanel } from './LabAiChatPanel';
import { LabEvaluationTab } from './LabEvaluationTab';
import { LabHypothesesTab } from './LabHypothesesTab';
import { LabIngredientModal } from './LabIngredientModal';
import { LabJournalTab } from './LabJournalTab';
import { LabKnowledgeTab } from './LabKnowledgeTab';
import { LabLabelStudioModal } from './LabLabelStudioModal';
import { LabOutputTab } from './LabOutputTab';
import { LabPhysicsAnalysisPanel } from './LabPhysicsAnalysisPanel';
import { LabPresentationStudio } from './LabPresentationStudio';
import { LabProductionMode } from './LabProductionMode';
import { LabRawMaterialTab } from './LabRawMaterialTab';
import { LabRecipeTab } from './LabRecipeTab';
import './lab.css';

export type Lab3TabId =
  | 'formulator'
  | 'physics'
  | 'evaluate'
  | 'hypotheses'
  | 'knowledge'
  | 'output';

interface LabStandaloneAppProps {
  onExitToAdmin: () => void;
  onTransferToSection01: (payload: RecipeToLotPayload) => void;
}

const FORMAT_CARDS: Array<{
  format: LabProductFormat;
  defaultFraction: LabBaseFractionId;
  defaultServingG: number;
  titleRu: string;
  subtitleRu: string;
  badgeRu: string;
}> = [
  {
    format: 'paste_raw',
    defaultFraction: 'purple_nibs',
    defaultServingG: 20,
    titleRu: 'Очищенная крупка',
    subtitleRu: 'Без веллы · ~53% жира · 0% масла',
    badgeRu: 'CLASSIC',
  },
  {
    format: 'paste_whole',
    defaultFraction: 'purple_whole_paste',
    defaultServingG: 20,
    titleRu: 'Цельный боб (с веллой)',
    subtitleRu: '18 µm паста · ~47% жира · клетчатка',
    badgeRu: 'WHOLE',
  },
  {
    format: 'chocolate_butter',
    defaultFraction: 'purple_whole_paste',
    defaultServingG: 20,
    titleRu: 'Плитка + Golden FMAD',
    subtitleRu: 'Spice Blooming 60 °C · Silk темпер.',
    badgeRu: 'SILK',
  },
  {
    format: 'powder_blend',
    defaultFraction: 'fmad_powder_12',
    defaultServingG: 15,
    titleRu: 'Порошковый бленд FMAD',
    subtitleRu: '10–12% / 16–20% жира · FFCS + pH',
    badgeRu: 'POWDER',
  },
];

function createInitialDraft(settings: LabSettings): LabDraftInput {
  const nibsMassG = 2100;
  return {
    name: 'Новый замес — Терруар + Ваниль',
    status: 'draft',
    linkedLotId: null,
    almacenBatchId: null,
    productFormat: 'paste_raw',
    baseFractionId: 'purple_nibs',
    powderFatOverridePct: null,
    servingSizeG: 20,
    nibsMassG,
    nibsPriceInputUsd: 22.0,
    nibsPriceIsWholeBean: true,
    rarityTier: 'clasico',
    nibsSensory: { bitterness: 3, astringency: 3, acidity: 3 },
    items: buildTemplateItemsFromNibs('edicion_pura', nibsMassG, settings),
    targetD2cPricePerKgUsd: 100,
    productionLog: {
      checkedIngredientIds: [],
      completedSteps: [],
      operatorNotes: '',
    },
  };
}

function recipeToDraft(rec: LabRecipe): LabDraftInput {
  const productFormat = rec.product_format ?? 'paste_raw';
  const baseFractionId =
    rec.base_fraction_id ??
    (productFormat === 'powder_blend'
      ? 'fmad_powder_12'
      : productFormat === 'paste_whole' || productFormat === 'chocolate_butter'
        ? 'purple_whole_paste'
        : 'purple_nibs');
  return {
    id: rec.id,
    name: rec.name,
    status: rec.status,
    linkedLotId: rec.linked_lot_id,
    almacenBatchId: rec.almacen_batch_id ?? null,
    productFormat,
    baseFractionId,
    powderFatOverridePct: rec.powder_fat_override_pct ?? null,
    servingSizeG: rec.serving_size_g ?? (productFormat === 'powder_blend' ? 15 : 20),
    researchNotes: rec.research_notes,
    nibsMassG: rec.nibs_mass_g,
    nibsPriceInputUsd: rec.nibs_price_input_usd,
    nibsPriceIsWholeBean: rec.nibs_price_is_whole_bean,
    rarityTier: rec.rarity_tier,
    nibsSensory: rec.nibs_sensory,
    items: rec.items,
    targetD2cPricePerKgUsd: rec.target_d2c_price_per_kg_usd,
    productionLog: rec.production_log ?? {
      checkedIngredientIds: [],
      completedSteps: [],
      operatorNotes: '',
    },
  };
}

const DEFAULT_KNOWLEDGE_LIST: LabKnowledgeEntry[] = SEED_KNOWLEDGE.map((k) => ({
  ...k,
  created_at: 0,
  updated_at: 0,
}));

const WORKSPACE_TABS: Array<{ id: Lab3TabId; icon: string; label: string }> = [
  { id: 'formulator', icon: '⚗️', label: 'Формулятор' },
  { id: 'physics', icon: '🧬', label: 'Физика и Синергия' },
  { id: 'evaluate', icon: '🎙️', label: 'Оценка и Обучение' },
  { id: 'hypotheses', icon: '🔬', label: 'Исследования' },
  { id: 'knowledge', icon: '📚', label: 'Библиотека' },
  { id: 'output', icon: '🏷️', label: 'Выход и Журнал' },
];

function shortFractionLabel(id: LabBaseFractionId): string {
  switch (id) {
    case 'purple_whole_paste':
      return 'Цельный 47%';
    case 'fmad_powder_12':
      return 'Порошок 12%';
    case 'fmad_powder_18':
      return 'Порошок 18%';
    default:
      return 'Крупка 53%';
  }
}

export function LabStandaloneApp({
  onExitToAdmin,
  onTransferToSection01,
}: LabStandaloneAppProps) {
  // Auth state
  const [authChecking, setAuthChecking] = useState(true);
  const [sessionWallet, setSessionWallet] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [walletDetected] = useState(() => hasInjectedWallet());

  // Navigation & Layout
  const [activeTab, setActiveTab] = useState<Lab3TabId>('formulator');
  const [formulatorSub, setFormulatorSub] = useState<'all' | 'raw' | 'recipe'>('all');
  const [outputSub, setOutputSub] = useState<'outputs' | 'journal'>('outputs');
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [productionOpen, setProductionOpen] = useState(false);
  const [labelModalOpen, setLabelModalOpen] = useState(false);
  const [ingredientModalState, setIngredientModalState] = useState<{
    open: boolean;
    editing: LabIngredient | null;
  }>({ open: false, editing: null });

  // Data state
  const [ingredients, setIngredients] = useState<LabIngredient[]>([...SEED_INGREDIENTS]);
  const [recipes, setRecipes] = useState<LabRecipe[]>([]);
  const [settings, setSettings] = useState<LabSettings>({ ...DEFAULT_LAB_SETTINGS });
  const [almacenLots, setAlmacenLots] = useState<IncaTrailLotLink[]>([]);
  const [knowledge, setKnowledge] = useState<LabKnowledgeEntry[]>(DEFAULT_KNOWLEDGE_LIST);
  const [hypotheses, setHypotheses] = useState<LabHypothesisRecord[]>([]);
  const [evaluations, setEvaluations] = useState<LabEvaluationRecord[]>([]);
  const [patches, setPatches] = useState<LabRulePatchRecord[]>([]);
  const [chatSessions, setChatSessions] = useState<LabChatSessionRecord[]>([]);
  const [activeChatSessionId, setActiveChatSessionId] = useState<string | null>(null);

  // Status & notifications
  const [syncState, setSyncState] = useState<'loading' | 'cloud' | 'local_cache'>('loading');
  const [syncError, setSyncError] = useState('');
  const [busy, setBusy] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [curiosityBanner, setCuriosityBanner] = useState<{
    count: number;
    titles: string[];
  } | null>(null);
  const [copiedRuKey, setCopiedRuKey] = useState('');

  // Draft & formulation state
  const [draft, setDraft] = useState<LabDraftInput>(() =>
    createInitialDraft(DEFAULT_LAB_SETTINGS),
  );
  const [batchMode, setBatchMode] = useState<LabBatchMode>('from_nibs');
  const [targetTotalMassG, setTargetTotalMassG] = useState(3000);
  const [targetCacaoPct, setTargetCacaoPct] = useState(70);
  const [textOverrides, setTextOverrides] = useState<{
    tastingNotesEs?: string;
    tastingNotesEn?: string;
    descriptionEs?: string;
    descriptionEn?: string;
  }>({});

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 4200);
  }, []);

  // Auth verification on mount (supports #eco_token from Base SSO returning to /lab)
  useEffect(() => {
    let active = true;
    consumeAdminHashToken();
    const token = readStoredAdminToken();
    void checkAdminSession(token).then((res) => {
      if (!active) return;
      if (res.valid && res.wallet) {
        setSessionWallet(res.wallet);
      }
      setAuthChecking(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const loadAllData = useCallback(async (signal?: AbortSignal) => {
    setSyncState('loading');
    const [labRes, rdRes, lotsRes] = await Promise.all([
      fetchLabBootstrap(signal),
      fetchLabRdBootstrap(signal),
      fetchIncaTrailLots(signal).catch(() => ({ lots: [] as IncaTrailLotLink[] })),
    ]);
    if (signal?.aborted) return;
    setIngredients(labRes.ingredients);
    setRecipes(labRes.recipes);
    setSettings(labRes.settings);
    setKnowledge(rdRes.knowledge);
    setHypotheses(rdRes.hypotheses);
    setEvaluations(rdRes.evaluations);
    setPatches(rdRes.patches);
    setChatSessions(rdRes.chatSessions);
    if (rdRes.chatSessions[0]) {
      setActiveChatSessionId((prev) => prev ?? rdRes.chatSessions[0].id);
    }
    setAlmacenLots(lotsRes.lots ?? []);
    const isCloud = labRes.source === 'cloud' && rdRes.source === 'cloud';
    setSyncState(isCloud ? 'cloud' : 'local_cache');
    setSyncError(labRes.error || rdRes.error || '');
  }, []);

  useEffect(() => {
    if (!sessionWallet) return;
    const controller = new AbortController();
    void loadAllData(controller.signal);
    return () => controller.abort();
  }, [sessionWallet, loadAllData]);

  const handleWalletSignIn = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const res = await signInAdminWithWallet('/lab');
      setSessionWallet(res.wallet);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось войти через кошелёк';
      if (msg !== 'NO_INJECTED_WALLET') {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAdminSession();
    setSessionWallet('');
  };

  // Live evaluation
  const evaluation = useMemo(
    () => evaluateLabRecipe(draft, ingredients, settings),
    [draft, ingredients, settings],
  );

  const selectedAlmacenLot = useMemo(
    () => almacenLots.find((l) => l.sourceBatchId === draft.almacenBatchId) ?? null,
    [almacenLots, draft.almacenBatchId],
  );

  const latestEvaluationForRecipe = useMemo(() => {
    if (!draft.id) return evaluations[0] ?? null;
    return evaluations.find((ev) => ev.recipe_id === draft.id) ?? null;
  }, [evaluations, draft.id]);

  const pendingPatchesCount = useMemo(
    () => patches.filter((p) => p.status === 'pending').length,
    [patches],
  );
  const proposedHypothesesCount = useMemo(
    () => hypotheses.filter((h) => h.status === 'proposed').length,
    [hypotheses],
  );

  const handleUpdateDraft = (patch: Partial<LabDraftInput>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectFormat = (format: LabProductFormat, defaultFraction: LabBaseFractionId) => {
    const ing = ingredients.find((i) => i.id === defaultFraction);
    const isPowder = format === 'powder_blend';
    const nextPrice = ing ? ing.price_per_kg_usd : draft.nibsPriceInputUsd;
    setDraft((prev) => ({
      ...prev,
      productFormat: format,
      baseFractionId: defaultFraction,
      powderFatOverridePct: isPowder ? prev.powderFatOverridePct ?? null : null,
      servingSizeG: isPowder ? 15 : 20,
      nibsPriceIsWholeBean: defaultFraction === 'purple_nibs',
      nibsPriceInputUsd:
        prev.baseFractionId === defaultFraction ? prev.nibsPriceInputUsd : nextPrice,
    }));
  };

  const handleSelectPowderFraction = (fraction: 'fmad_powder_12' | 'fmad_powder_18') => {
    const ing = ingredients.find((i) => i.id === fraction);
    setDraft((prev) => ({
      ...prev,
      productFormat: 'powder_blend',
      baseFractionId: fraction,
      powderFatOverridePct: null,
      nibsPriceIsWholeBean: false,
      nibsPriceInputUsd: ing ? ing.price_per_kg_usd : prev.nibsPriceInputUsd,
    }));
  };

  const handleChangeBatchMode = (mode: LabBatchMode) => {
    setBatchMode(mode);
    if (mode === 'target_total') {
      setTargetTotalMassG(Math.max(200, Math.round(evaluation.totalMassG)));
      setTargetCacaoPct(Math.min(100, Math.max(45, Math.round(evaluation.cacaoPct))));
    }
  };

  const handleChangeTargetBatch = (nextTotalG: number, nextCacaoPct: number) => {
    setTargetTotalMassG(nextTotalG);
    setTargetCacaoPct(nextCacaoPct);
    const scaled = scaleRecipeToTargetBatch({
      targetTotalMassG: nextTotalG,
      targetCacaoPct: nextCacaoPct,
      currentItems: draft.items,
      ingredients,
      settings,
    });
    setDraft((prev) => ({
      ...prev,
      nibsMassG: scaled.nibsMassG,
      items: scaled.items,
    }));
  };

  const handleApplyTemplate = (templateId: LabTemplateId) => {
    const meta = LAB_QUICK_TEMPLATES.find((t) => t.id === templateId);
    const baseMass =
      batchMode === 'target_total' && meta
        ? Math.round((targetTotalMassG * meta.cacaoTargetPct) / 100)
        : draft.nibsMassG;
    const nextItems = buildTemplateItemsFromNibs(templateId, baseMass, settings);
    const fracIng = meta
      ? ingredients.find((i) => i.id === meta.baseFractionId)
      : undefined;
    setDraft((prev) => ({
      ...prev,
      name: prev.id ? prev.name : meta?.titleRu || prev.name,
      productFormat: meta?.productFormat ?? prev.productFormat,
      baseFractionId: meta?.baseFractionId ?? prev.baseFractionId,
      powderFatOverridePct: null,
      servingSizeG: meta?.servingSizeG ?? prev.servingSizeG,
      nibsMassG: baseMass,
      nibsPriceIsWholeBean: meta?.baseFractionId === 'purple_nibs',
      nibsPriceInputUsd:
        meta?.baseFractionId === 'purple_nibs'
          ? 22.0
          : fracIng?.price_per_kg_usd ?? prev.nibsPriceInputUsd,
      items: nextItems,
    }));
    setTextOverrides({});
    showToast(`✓ Шаблон «${meta?.titleRu || templateId}» применён (${baseMass} г базы)`);
  };

  const handleUpdateItems = (nextItems: LabRecipeItemInput[]) => {
    setDraft((prev) => ({ ...prev, items: nextItems }));
  };

  const triggerCuriosity = useCallback(
    async (triggerSource: LabTriggerSource, savedRecipeId?: string | null) => {
      if (syncState === 'local_cache') return;
      setProposing(true);
      try {
        const res = await proposeLabResearchApi({
          triggerSource,
          recipeId: savedRecipeId ?? draft.id ?? null,
          recipeName: draft.name,
          productFormat: evaluation.productFormat,
          cacaoPct: evaluation.cacaoPct,
          items: evaluation.evaluatedItems.map((i) => ({
            ingredientId: i.ingredient.id,
            weightPct: i.weightPct,
            amountGrams: i.amountGrams,
          })),
          almacenLot: selectedAlmacenLot
            ? {
                sourceBatchId: selectedAlmacenLot.sourceBatchId,
                altitudeM: selectedAlmacenLot.altitudeM,
                mucilageBrix: selectedAlmacenLot.mucilageBrix,
                finalMoisturePercent: selectedAlmacenLot.finalMoisturePercent,
                community: selectedAlmacenLot.community,
              }
            : null,
          useAi: true,
        });
        if (res.ok && res.hypotheses && res.hypotheses.length > 0) {
          setHypotheses((prev) => {
            const seen = new Set(prev.map((h) => h.id));
            const fresh = res.hypotheses!.filter((h) => !seen.has(h.id));
            return fresh.length > 0 ? [...fresh, ...prev] : prev;
          });
          setCuriosityBanner({
            count: res.hypotheses.length,
            titles: res.hypotheses.map((h) => h.title),
          });
        }
      } catch {
        // non-blocking curiosity suggestion
      } finally {
        setProposing(false);
      }
    },
    [syncState, draft.id, draft.name, evaluation, selectedAlmacenLot],
  );

  const persistCurrentRecipe = async (
    statusOverride?: LabRecipeStatus,
    logOverride?: LabProductionLog,
  ): Promise<LabRecipe> => {
    setBusy(true);
    try {
      const nextStatus = statusOverride ?? draft.status;
      const nextLog = logOverride ?? draft.productionLog;
      const snapshot = buildComputedSnapshot(evaluation, textOverrides);
      const payload: Omit<LabRecipe, 'id' | 'created_at' | 'updated_at'> = {
        name: draft.name.trim() || 'Безымянный замес',
        status: nextStatus,
        linked_lot_id: draft.linkedLotId,
        almacen_batch_id: draft.almacenBatchId,
        product_format: evaluation.productFormat,
        base_fraction_id: evaluation.baseFractionId,
        powder_fat_override_pct: draft.powderFatOverridePct ?? null,
        serving_size_g: evaluation.servingSizeG,
        research_notes: draft.researchNotes,
        nibs_mass_g: draft.nibsMassG,
        nibs_price_input_usd: draft.nibsPriceInputUsd,
        nibs_price_is_whole_bean: draft.nibsPriceIsWholeBean,
        rarity_tier: draft.rarityTier,
        nibs_sensory: draft.nibsSensory,
        items: draft.items,
        target_d2c_price_per_kg_usd: draft.targetD2cPricePerKgUsd,
        computed_snapshot: snapshot,
        production_log: nextLog,
      };
      const res = await saveLabRecipeApi(payload, draft.id);
      const saved = res.data;
      setRecipes((prev) => {
        const exists = prev.some((r) => r.id === saved.id);
        return exists
          ? prev.map((r) => (r.id === saved.id ? saved : r))
          : [saved, ...prev];
      });
      setDraft((prev) => ({
        ...prev,
        id: saved.id,
        status: saved.status,
        productionLog: saved.production_log,
      }));
      setSyncState(res.source);
      if (res.source === 'cloud') {
        showToast(`✓ Рецепт «${saved.name}» сохранён в облако`);
      } else {
        showToast(`⚠ Сохранено локально (${res.error || 'нет связи'})`);
      }
      return saved;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRecipe = async () => {
    const saved = await persistCurrentRecipe();
    void triggerCuriosity('recipe_save', saved.id);
  };

  const handleStartProduction = async () => {
    await persistCurrentRecipe('in_production');
    setProductionOpen(true);
  };

  const handleCompleteBrew = async (notes: string) => {
    const nextLog: LabProductionLog = {
      ...draft.productionLog,
      operatorNotes: notes,
      brewedAt: Date.now(),
    };
    const saved = await persistCurrentRecipe('brewed', nextLog);
    setProductionOpen(false);
    void triggerCuriosity('batch_brew', saved.id);
    showToast('✓ Варка отмечена в журнале Lab');
  };

  const handleCompleteAndEvaluate = async (notes: string) => {
    const nextLog: LabProductionLog = {
      ...draft.productionLog,
      operatorNotes: notes,
      brewedAt: Date.now(),
    };
    const saved = await persistCurrentRecipe('brewed', nextLog);
    setProductionOpen(false);
    setActiveTab('evaluate');
    void triggerCuriosity('batch_brew', saved.id);
    showToast('✓ Партия сварена — оцените пробу слайдерами или голосом');
  };

  const handleExportToSection01 = async () => {
    if (evaluation.hasPrivateLabOnly) {
      showToast('⛔ Экспорт заблокирован: в составе есть private_lab_only компонент');
      return;
    }
    const saved = await persistCurrentRecipe();
    const payload = buildRecipeToLotPayload({
      sourceRecipeId: saved.id,
      draft: { ...draft, id: saved.id },
      evaluation,
      overrides: textOverrides,
    });
    onTransferToSection01(payload);
  };

  const handleApplyProposedAction = async (action: LabChatProposedAction) => {
    if (action.type === 'apply_recipe_draft') {
      const patch = action.draftPatch;
      setDraft((prev) => ({
        ...prev,
        ...(patch.name ? { name: patch.name } : {}),
        ...(patch.productFormat ? { productFormat: patch.productFormat } : {}),
        ...(patch.baseFractionId ? { baseFractionId: patch.baseFractionId } : {}),
        ...(patch.nibsMassG && patch.nibsMassG >= 10 ? { nibsMassG: patch.nibsMassG } : {}),
        ...(patch.powderFatOverridePct !== undefined
          ? { powderFatOverridePct: patch.powderFatOverridePct }
          : {}),
        ...(patch.servingSizeG && patch.servingSizeG >= 5
          ? { servingSizeG: patch.servingSizeG }
          : {}),
        ...(Array.isArray(patch.items) ? { items: patch.items } : {}),
      }));
      setActiveTab('formulator');
      setChatDrawerOpen(false);
      showToast('✓ Черновик рецепта от ИИ применён в Формуляторе');
      return;
    }
    if (action.type === 'create_hypothesis') {
      const res = await createLabHypothesisApi({
        ...action.hypothesis,
        status: 'proposed',
        trigger_source: 'chat_ai',
        trigger_summary: 'Предложено в диалоге с ИИ-лабораторией',
        linked_recipe_id: draft.id ?? null,
      });
      setHypotheses((prev) => [res.data, ...prev]);
      showToast(`✓ Гипотеза добавлена в бэклог: «${res.data.title}»`);
      return;
    }
    if (action.type === 'save_knowledge') {
      const res = await createLabKnowledgeApi({
        ...action.knowledge,
        linked_recipe_ids: draft.id ? [draft.id] : [],
        confidence: 'working',
      });
      setKnowledge((prev) => [res.data, ...prev]);
      showToast(`✓ Запись добавлена в Библиотеку: «${res.data.title}»`);
      return;
    }
    if (action.type === 'propose_patch') {
      const res = await createLabPatchApi({
        ...action.patch,
        source_type: 'chat_ai',
        source_id: activeChatSessionId,
        evidence_summary: action.summary || action.patch.rationale,
      });
      setPatches((prev) => [res.data, ...prev]);
      setActiveTab('evaluate');
      setChatDrawerOpen(false);
      showToast(`✓ Патч «${res.data.title}» отправлен в очередь проверки`);
    }
  };

  // Ingredient CRUD handlers
  const handleSaveIngredient = async (
    payload: Omit<LabIngredient, 'id' | 'is_system' | 'created_at' | 'updated_at'>,
    existing?: LabIngredient,
  ) => {
    setBusy(true);
    try {
      if (existing) {
        const res = await updateLabIngredientApi(existing.id, payload, existing);
        setIngredients((prev) => prev.map((i) => (i.id === existing.id ? res.data : i)));
        showToast(`✓ Ингредиент «${res.data.name_ru}» обновлён`);
      } else {
        const res = await createLabIngredientApi(payload);
        setIngredients((prev) => [...prev, res.data]);
        showToast(`✓ Создан ингредиент «${res.data.name_ru}»`);
      }
      setIngredientModalState({ open: false, editing: null });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteIngredient = async (id: string) => {
    setBusy(true);
    try {
      await deleteLabIngredientApi(id);
      setIngredients((prev) => prev.filter((i) => i.id !== id));
      setDraft((prev) => ({
        ...prev,
        items: prev.items.filter((it) => it.ingredientId !== id),
      }));
      showToast('✓ Пользовательский ингредиент удалён');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (patch: Partial<LabSettings>) => {
    const res = await saveLabSettingsApi(patch, settings);
    setSettings(res.data);
    showToast(res.source === 'cloud' ? '✓ Настройки сохранены' : '⚠ Настройки сохранены локально');
  };

  const handleCopyRu = async (key: string, text: string) => {
    const ok = await copyOrderText(text);
    if (ok) {
      setCopiedRuKey(key);
      window.setTimeout(() => setCopiedRuKey((prev) => (prev === key ? '' : prev)), 2200);
    }
  };

  // --- AUTH GATE (Archival Light Theme) ---
  if (authChecking) {
    return (
      <div className="lab3-root lab3-auth-shell">
        <div className="lab3-auth-card">
          <div className="lab3-brand-eyebrow mono">ORO PÚRPURA · FLAVOR LAB OS 3.0</div>
          <h1 className="lab3-auth-title">Проверка доступа…</h1>
          <p className="lab3-auth-copy">Проверяем защищённую сессию лаборатории R&amp;D.</p>
        </div>
      </div>
    );
  }

  if (!sessionWallet) {
    return (
      <div className="lab3-root lab3-auth-shell">
        <div className="lab3-auth-card">
          <div className="lab3-brand-eyebrow mono">ORO PÚRPURA · FLAVOR LAB OS 3.0</div>
          <h1 className="lab3-auth-title">Лаборатория вкусов и R&amp;D</h1>
          <p className="lab3-auth-copy">
            Закрытая научная среда разработки паст, масла Golden FMAD и порошковых блендов из
            неферментированного фиолетового какао Саморы. Для входа требуется сессия администратора
            экосистемы.
          </p>
          <div className="lab3-auth-meta mono">
            <span>4 фракции FMAD</span>
            <span>·</span>
            <span>Библиотека знаний</span>
            <span>·</span>
            <span>ИИ-партнёр</span>
          </div>
          {authError && <div className="lab3-auth-error mono">{authError}</div>}
          <div className="lab3-auth-actions">
            {walletDetected ? (
              <button
                type="button"
                className="lab3-btn-primary"
                disabled={authBusy}
                onClick={() => void handleWalletSignIn()}
              >
                {authBusy ? 'Подписываем вход…' : 'Войти через кошелёк администратора'}
              </button>
            ) : (
              <button
                type="button"
                className="lab3-btn-primary"
                onClick={() => openBaseAdminSso('/lab')}
              >
                Войти через Base / Tzunki SSO →
              </button>
            )}
            <button
              type="button"
              className="lab3-btn-ghost"
              onClick={onExitToAdmin}
            >
              ← Вернуться в Админку Oro Púrpura
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeFormat = evaluation.productFormat;
  const rheologyDotClass =
    evaluation.overallStatus === 'critical'
      ? 'is-critical'
      : evaluation.overallStatus === 'warning'
        ? 'is-warning'
        : 'is-optimal';

  return (
    <div className="lab3-root">
      {/* Top Archival Header */}
      <header className="lab3-topbar">
        <div className="lab3-topbar-left">
          <div className="lab3-brand-mark" aria-hidden="true">OP</div>
          <div className="lab3-brand-text">
            <span className="lab3-brand-eyebrow mono">ORO PÚRPURA · FLAVOR LAB OS 3.0</span>
            <input
              type="text"
              className="lab3-title-input"
              aria-label="Название рецепта"
              value={draft.name}
              onChange={(e) => handleUpdateDraft({ name: e.target.value })}
              placeholder="Название рецепта / эксперимента"
            />
          </div>
        </div>

        <div className="lab3-topbar-right">
          <span className="lab3-format-pill mono">
            {shortFractionLabel(evaluation.baseFractionId)}
          </span>
          <button
            type="button"
            className={`lab3-sync-pill mono is-${syncState}`}
            title={syncError || 'Нажмите для синхронизации с Firestore'}
            onClick={() => void loadAllData()}
          >
            {syncState === 'cloud'
              ? '☁ Облако'
              : syncState === 'loading'
                ? '☁ Загрузка…'
                : '⚠ Локально'}
          </button>
          <button
            type="button"
            className="lab3-btn-secondary mono"
            disabled={busy}
            onClick={() => void handleSaveRecipe()}
          >
            {busy ? '…' : '💾 Сохранить'}
          </button>
          <button
            type="button"
            className="lab3-btn-emerald mono"
            disabled={busy}
            onClick={() => void handleStartProduction()}
          >
            ▶ В цех
          </button>
          <button
            type="button"
            className="lab3-btn-ghost mono lab3-mobile-chat-btn"
            onClick={() => setChatDrawerOpen((o) => !o)}
          >
            💬 ИИ
          </button>
          <button
            type="button"
            className="lab3-btn-ghost mono"
            onClick={onExitToAdmin}
          >
            ← Админка
          </button>
          <button
            type="button"
            className="lab3-btn-ghost mono lab3-signout-btn"
            title={`Сессия: ${sessionWallet}`}
            onClick={() => void handleSignOut()}
          >
            Выход
          </button>
        </div>
      </header>

      {/* Sticky Telemetry Strip */}
      <div className="lab3-telemetry mono" role="region" aria-label="Сводные метрики партии">
        <div className="lab3-tel-item">
          <span>МАССА</span>
          <strong>{Math.round(evaluation.totalMassG).toLocaleString('ru-RU')} г</strong>
        </div>
        <div className="lab3-tel-item">
          <span>КАКАО</span>
          <strong>{evaluation.cacaoPct.toFixed(1)}%</strong>
        </div>
        <div className="lab3-tel-item">
          <span>
            {activeFormat === 'powder_blend' ? 'ПОРОШОК / FFCS' : 'РЕОЛОГИЯ'}
          </span>
          <strong>
            <i className={`lab3-status-dot ${rheologyDotClass}`} />
            {activeFormat === 'powder_blend' && evaluation.powderMetrics
              ? `×${evaluation.powderMetrics.activeConcentrationFactor.toFixed(2)}`
              : `${evaluation.totalFatPct.toFixed(1)}% жира`}
          </strong>
        </div>
        <div className="lab3-tel-item">
          <span>СИНЕРГИЯ</span>
          <strong>{evaluation.synergyIndex} / 100</strong>
        </div>
        <div className="lab3-tel-item">
          <span>COGS</span>
          <strong>${evaluation.economics.cogsPerKgUsd.toFixed(2)}/кг</strong>
        </div>
        <div className="lab3-tel-item">
          <span>КАЛИБРОВКИ</span>
          <strong>{evaluation.bioavailability.appliedCalibrationsCount}</strong>
        </div>
      </div>

      {/* Auto-Curiosity Banner */}
      {curiosityBanner && (
        <div className="lab3-curiosity-banner" role="status">
          <div>
            <strong className="mono">🔬 ИИ предложил {curiosityBanner.count} новых гипотез:</strong>{' '}
            <span>{curiosityBanner.titles.slice(0, 2).join(' · ')}</span>
          </div>
          <div className="lab3-curiosity-actions">
            <button
              type="button"
              className="lab3-btn-secondary mono"
              onClick={() => {
                setActiveTab('hypotheses');
                setCuriosityBanner(null);
              }}
            >
              Открыть бэклог →
            </button>
            <button
              type="button"
              className="lab3-icon-btn mono"
              onClick={() => setCuriosityBanner(null)}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="lab3-toast mono" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}

      {/* Main 2-Column Desktop Split */}
      <div className="lab3-layout">
        <main className="lab3-workspace">
          {/* 6 Workspace Navigation Tabs */}
          <nav className="lab3-tabs" role="tablist" aria-label="Разделы лаборатории">
            {WORKSPACE_TABS.map((tab) => {
              const badge =
                tab.id === 'evaluate' && pendingPatchesCount > 0
                  ? pendingPatchesCount
                  : tab.id === 'hypotheses' && proposedHypothesesCount > 0
                    ? proposedHypothesesCount
                    : null;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`lab3-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span aria-hidden="true">{tab.icon}</span>
                  <span>{tab.label}</span>
                  {badge !== null && <span className="lab3-tab-badge mono">{badge}</span>}
                </button>
              );
            })}
          </nav>

          {/* TAB 1: ФОРМУЛЯТОР */}
          {activeTab === 'formulator' && (
            <div className="lab-stack">
              {/* Matrix & FMAD Fraction Selector */}
              <section className="lab-card lab3-fraction-panel">
                <div className="lab-card-eyebrow mono">
                  МАТРИЦА И БАЗОВАЯ ФРАКЦИЯ FMAD (САМОРА)
                </div>
                <div className="lab3-fraction-grid">
                  {FORMAT_CARDS.map((card) => {
                    const isSelected = activeFormat === card.format;
                    return (
                      <button
                        key={card.format}
                        type="button"
                        className={`lab3-fraction-card ${isSelected ? 'is-active' : ''}`}
                        onClick={() => handleSelectFormat(card.format, card.defaultFraction)}
                      >
                        <div className="lab3-fraction-top mono">
                          <strong>{card.badgeRu}</strong>
                          <span>Порция {card.defaultServingG} г</span>
                        </div>
                        <div className="lab3-fraction-title">{card.titleRu}</div>
                        <div className="lab3-fraction-sub">{card.subtitleRu}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Powder-specific controls */}
                {activeFormat === 'powder_blend' && (
                  <div className="lab3-powder-controls">
                    <div className="lab3-powder-toggle-row">
                      <span className="lab-label mono">Фракция порошка FMAD:</span>
                      <div className="lab-segmented">
                        <button
                          type="button"
                          className={`lab-seg-btn ${
                            evaluation.baseFractionId === 'fmad_powder_12' ? 'is-active' : ''
                          }`}
                          onClick={() => handleSelectPowderFraction('fmad_powder_12')}
                        >
                          10–12% жира (яркий флавилий)
                        </button>
                        <button
                          type="button"
                          className={`lab-seg-btn ${
                            evaluation.baseFractionId === 'fmad_powder_18' ? 'is-active' : ''
                          }`}
                          onClick={() => handleSelectPowderFraction('fmad_powder_18')}
                        >
                          16–20% жира (бархат)
                        </button>
                      </div>
                    </div>

                    <div className="lab3-powder-sliders">
                      <div className="lab-field" style={{ marginBottom: 0 }}>
                        <div className="lab-label-row">
                          <label htmlFor="lab3-powder-fat" className="lab-label mono">
                            Точный остаточный жир партии (%)
                          </label>
                          <span className="lab-badge-val mono">
                            {draft.powderFatOverridePct ??
                              (evaluation.baseFractionId === 'fmad_powder_18' ? 18 : 11.5)}
                            %
                          </span>
                        </div>
                        <input
                          id="lab3-powder-fat"
                          type="range"
                          min={8}
                          max={24}
                          step={0.5}
                          className="lab-slider"
                          value={
                            draft.powderFatOverridePct ??
                            (evaluation.baseFractionId === 'fmad_powder_18' ? 18 : 11.5)
                          }
                          onChange={(e) =>
                            handleUpdateDraft({ powderFatOverridePct: Number(e.target.value) })
                          }
                        />
                      </div>

                      <div className="lab-field" style={{ marginBottom: 0 }}>
                        <label htmlFor="lab3-serving-g" className="lab-label mono">
                          Порция напитка (г)
                        </label>
                        <input
                          id="lab3-serving-g"
                          type="number"
                          min={5}
                          max={50}
                          step={1}
                          className="lab-input mono"
                          value={draft.servingSizeG ?? 15}
                          onChange={(e) => {
                            const v = Number.parseInt(e.target.value, 10);
                            if (Number.isFinite(v) && v >= 5) {
                              handleUpdateDraft({ servingSizeG: v });
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeFormat !== 'powder_blend' && (
                  <div className="lab3-serving-inline">
                    <label htmlFor="lab3-solid-serving" className="lab-label mono">
                      Расчётная порция биохимии (г):
                    </label>
                    <input
                      id="lab3-solid-serving"
                      type="number"
                      min={5}
                      max={60}
                      step={1}
                      className="lab-input mono"
                      style={{ width: 96 }}
                      value={draft.servingSizeG ?? 20}
                      onChange={(e) => {
                        const v = Number.parseInt(e.target.value, 10);
                        if (Number.isFinite(v) && v >= 5) {
                          handleUpdateDraft({ servingSizeG: v });
                        }
                      }}
                    />
                  </div>
                )}
              </section>

              {/* Sub-filter inside Formulator */}
              <div className="lab3-subpills mono">
                <button
                  type="button"
                  className={formulatorSub === 'all' ? 'is-active' : ''}
                  onClick={() => setFormulatorSub('all')}
                >
                  Всё вместе
                </button>
                <button
                  type="button"
                  className={formulatorSub === 'raw' ? 'is-active' : ''}
                  onClick={() => setFormulatorSub('raw')}
                >
                  Сырьё и партия
                </button>
                <button
                  type="button"
                  className={formulatorSub === 'recipe' ? 'is-active' : ''}
                  onClick={() => setFormulatorSub('recipe')}
                >
                  Состав и дозировки ({draft.items.length})
                </button>
              </div>

              {(formulatorSub === 'all' || formulatorSub === 'raw') && (
                <LabRawMaterialTab
                  draft={draft}
                  evaluation={evaluation}
                  settings={settings}
                  batchMode={batchMode}
                  targetTotalMassG={targetTotalMassG}
                  targetCacaoPct={targetCacaoPct}
                  almacenLots={almacenLots}
                  onChangeBatchMode={handleChangeBatchMode}
                  onChangeTargetBatch={handleChangeTargetBatch}
                  onUpdateDraft={handleUpdateDraft}
                  onApplyTemplate={handleApplyTemplate}
                  onGoToRecipe={() => setFormulatorSub('recipe')}
                />
              )}

              {(formulatorSub === 'all' || formulatorSub === 'recipe') && (
                <LabRecipeTab
                  ingredients={ingredients}
                  items={draft.items}
                  evaluation={evaluation}
                  settings={settings}
                  onUpdateItems={handleUpdateItems}
                  onOpenCreateIngredient={() =>
                    setIngredientModalState({ open: true, editing: null })
                  }
                  onGoToAnalysis={() => setActiveTab('physics')}
                />
              )}
            </div>
          )}

          {/* TAB 2: ФИЗИКА И СИНЕРГИЯ */}
          {activeTab === 'physics' && (
            <LabPhysicsAnalysisPanel
              evaluation={evaluation}
              latestEvaluationRecord={latestEvaluationForRecipe}
              onGoToOutput={() => setActiveTab('output')}
              onGoToEvaluate={() => setActiveTab('evaluate')}
            />
          )}

          {/* TAB 3: ОЦЕНКА И ОБУЧЕНИЕ */}
          {activeTab === 'evaluate' && (
            <LabEvaluationTab
              draft={draft}
              evaluation={evaluation}
              evaluations={evaluations}
              patches={patches}
              onEvaluationSaved={(rec, newPatches, newHypotheses) => {
                setEvaluations((prev) => [rec, ...prev]);
                if (newPatches.length > 0) {
                  setPatches((prev) => [...newPatches, ...prev]);
                }
                if (newHypotheses.length > 0) {
                  setHypotheses((prev) => [...newHypotheses, ...prev]);
                  setCuriosityBanner({
                    count: newHypotheses.length,
                    titles: newHypotheses.map((h) => h.title),
                  });
                }
                showToast(
                  `✓ Оценка сохранена (предложено патчей: ${newPatches.length}, гипотез: ${newHypotheses.length})`,
                );
              }}
              onPatchDecided={(updatedPatch, nextSettings) => {
                setPatches((prev) =>
                  prev.map((p) => (p.id === updatedPatch.id ? updatedPatch : p)),
                );
                if (nextSettings) {
                  setSettings({ ...DEFAULT_LAB_SETTINGS, ...nextSettings });
                }
                showToast(
                  updatedPatch.status === 'approved'
                    ? `✓ Калибровка применена: «${updatedPatch.title}»`
                    : updatedPatch.status === 'reverted'
                      ? `↺ Патч откачен: «${updatedPatch.title}»`
                      : `Патч отклонён`,
                );
              }}
            />
          )}

          {/* TAB 4: ИССЛЕДОВАНИЯ */}
          {activeTab === 'hypotheses' && (
            <LabHypothesesTab
              hypotheses={hypotheses}
              proposing={proposing}
              onProposeNow={() => triggerCuriosity('manual', draft.id ?? null)}
              onHypothesisCreated={(h) => setHypotheses((prev) => [h, ...prev])}
              onHypothesisUpdated={(h) =>
                setHypotheses((prev) => prev.map((item) => (item.id === h.id ? h : item)))
              }
              onHypothesisDeleted={(id) =>
                setHypotheses((prev) => prev.filter((item) => item.id !== id))
              }
              onKnowledgeCreated={(k) => {
                setKnowledge((prev) => [k, ...prev]);
                showToast(`✓ Вывод сохранён в Библиотеку`);
              }}
            />
          )}

          {/* TAB 5: БИБЛИОТЕКА */}
          {activeTab === 'knowledge' && (
            <LabKnowledgeTab
              entries={knowledge}
              onCreated={(e) => setKnowledge((prev) => [e, ...prev])}
              onDeleted={(id) => setKnowledge((prev) => prev.filter((item) => item.id !== id))}
            />
          )}

          {/* TAB 6: ВЫХОД И ЖУРНАЛ */}
          {activeTab === 'output' && (
            <div className="lab-stack">
              <div className="lab3-subpills mono">
                <button
                  type="button"
                  className={outputSub === 'outputs' ? 'is-active' : ''}
                  onClick={() => setOutputSub('outputs')}
                >
                  🏷️ Этикетки, презентации и экспорт
                </button>
                <button
                  type="button"
                  className={outputSub === 'journal' ? 'is-active' : ''}
                  onClick={() => setOutputSub('journal')}
                >
                  📒 Журнал рецептов ({recipes.length}) и сырьё
                </button>
              </div>

              {outputSub === 'outputs' ? (
                <>
                  {/* Quick Output Studio Launch + RU Clean Label */}
                  <section className="lab-card">
                    <div className="lab-card-eyebrow mono">
                      СТУДИЯ ВЫХОДА 3.0 · ПЕЧАТЬ И РУССКАЯ ЭТИКЕТКА
                    </div>
                    <div className="lab3-output-launch-row">
                      <div>
                        <h2 className="lab-card-h2">Печатные этикетки 300 DPI</h2>
                        <p className="lab3-muted-p">
                          3 формата: блок 250 г (100×100 мм), дой-пак порошка (100×70 мм), сэмпл R&amp;D
                          (70×50 мм) · Eco-CMYK / термопечать · RU / ES / EN.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="lab3-btn-primary mono"
                        onClick={() => setLabelModalOpen(true)}
                      >
                        🏷️ Открыть студию этикеток
                      </button>
                    </div>

                    <div className="lab-copy-block" style={{ marginTop: 14 }}>
                      <div className="lab-copy-head">
                        <span className="mono lab-lang-tag">РУССКИЙ (RU) · CLEAN LABEL</span>
                        <button
                          type="button"
                          className="lab-copy-btn mono"
                          onClick={() => void handleCopyRu('ing-ru', evaluation.texts.ingredientsRu)}
                        >
                          {copiedRuKey === 'ing-ru' ? '✓ Скопировано' : 'Копировать RU'}
                        </button>
                      </div>
                      <p className="lab-copy-text">{evaluation.texts.ingredientsRu}</p>
                      <p className="lab-copy-text" style={{ marginBottom: 0, color: '#524B5E' }}>
                        <strong>Описание:</strong> {evaluation.texts.descriptionRu}
                      </p>
                    </div>
                  </section>

                  <LabPresentationStudio
                    draft={draft}
                    evaluation={evaluation}
                    knowledge={knowledge}
                  />

                  <LabOutputTab
                    draft={draft}
                    evaluation={evaluation}
                    settings={settings}
                    textOverrides={textOverrides}
                    saving={busy}
                    onChangeD2cPrice={(price) => handleUpdateDraft({ targetD2cPricePerKgUsd: price })}
                    onChangeTextOverrides={(patch) =>
                      setTextOverrides((prev) => ({ ...prev, ...patch }))
                    }
                    onResetTextOverrides={() => setTextOverrides({})}
                    onSaveRecipe={handleSaveRecipe}
                    onStartProduction={handleStartProduction}
                    onExportToSection01={handleExportToSection01}
                  />
                </>
              ) : (
                <LabJournalTab
                  recipes={recipes}
                  ingredients={ingredients}
                  settings={settings}
                  activeRecipeId={draft.id}
                  busy={busy}
                  onOpenRecipe={(rec) => {
                    setDraft(recipeToDraft(rec));
                    setTextOverrides({});
                    setActiveTab('formulator');
                    showToast(`Открыт рецепт «${rec.name}»`);
                  }}
                  onDuplicateRecipe={async (rec) => {
                    const copyDraft = recipeToDraft(rec);
                    delete copyDraft.id;
                    copyDraft.name = `${rec.name} (копия)`;
                    copyDraft.status = 'draft';
                    copyDraft.linkedLotId = null;
                    setDraft(copyDraft);
                    setTextOverrides({});
                    setActiveTab('formulator');
                    showToast('✓ Создана копия рецепта');
                  }}
                  onBrewRecipe={async (rec) => {
                    setDraft(recipeToDraft(rec));
                    setTextOverrides({});
                    setProductionOpen(true);
                  }}
                  onDeleteRecipe={async (recipeId) => {
                    await deleteLabRecipeApi(recipeId);
                    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
                    if (draft.id === recipeId) {
                      setDraft(createInitialDraft(settings));
                    }
                    showToast('✓ Рецепт удалён');
                  }}
                  onCreateNewDraft={() => {
                    setDraft(createInitialDraft(settings));
                    setTextOverrides({});
                    setActiveTab('formulator');
                  }}
                  onOpenCreateIngredient={() =>
                    setIngredientModalState({ open: true, editing: null })
                  }
                  onOpenEditIngredient={(ing) =>
                    setIngredientModalState({ open: true, editing: ing })
                  }
                  onDeleteIngredient={handleDeleteIngredient}
                  onSaveSettings={handleSaveSettings}
                />
              )}
            </div>
          )}
        </main>

        {/* Persistent Right AI Co-Researcher Panel (Drawer on < 1120px) */}
        <div
          className={`lab3-ai-column ${chatDrawerOpen ? 'is-drawer-open' : ''}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setChatDrawerOpen(false);
          }}
        >
          <LabAiChatPanel
            sessions={chatSessions}
            activeSessionId={activeChatSessionId}
            draft={draft}
            evaluation={evaluation}
            almacenLotContext={
              selectedAlmacenLot
                ? {
                    sourceBatchId: selectedAlmacenLot.sourceBatchId,
                    title: selectedAlmacenLot.title,
                    community: selectedAlmacenLot.community,
                    altitudeM: selectedAlmacenLot.altitudeM,
                    mucilageBrix: selectedAlmacenLot.mucilageBrix,
                  }
                : null
            }
            onSelectSession={setActiveChatSessionId}
            onSessionUpdated={(session) =>
              setChatSessions((prev) => {
                const exists = prev.some((s) => s.id === session.id);
                return exists
                  ? prev.map((s) => (s.id === session.id ? session : s))
                  : [session, ...prev];
              })
            }
            onSessionDeleted={(id) =>
              setChatSessions((prev) => prev.filter((s) => s.id !== id))
            }
            onApplyProposedAction={handleApplyProposedAction}
            onSaveToKnowledge={async (payload) => {
              const res = await createLabKnowledgeApi({
                ...payload,
                key_metrics: [],
                linked_recipe_ids: draft.id ? [draft.id] : [],
                confidence: 'working',
              });
              setKnowledge((prev) => [res.data, ...prev]);
              showToast(`✓ Сохранено в Библиотеку: «${res.data.title}»`);
            }}
            onSaveToHypothesis={async (payload) => {
              const res = await createLabHypothesisApi({
                title: payload.title,
                pillar_tags: ['synergy', 'flavor'],
                status: 'proposed',
                trigger_source: 'chat_ai',
                trigger_summary: payload.triggerSummary,
                hypothesis_statement: payload.statement,
                control_spec: `Текущий рецепт «${draft.name}»`,
                variant_spec: 'Уточнить вариант B по итогам разбора',
                metrics_to_measure: ['Баланс (1–10)', 'Цвет', 'Терпкость', 'Эффект'],
                expected_outcome: 'Проверить гипотезу из диалога с лабораторией',
                linked_recipe_id: draft.id ?? null,
                external_citations: payload.citations,
              });
              setHypotheses((prev) => [res.data, ...prev]);
              showToast(`✓ Добавлено в Исследования: «${res.data.title}»`);
            }}
            onCloseMobile={() => setChatDrawerOpen(false)}
          />
        </div>
      </div>

      {/* Modals & Workshop Mode */}
      {productionOpen && (
        <LabProductionMode
          draft={draft}
          evaluation={evaluation}
          saving={busy}
          onUpdateProductionLog={(nextLog) =>
            setDraft((prev) => ({ ...prev, productionLog: nextLog }))
          }
          onCompleteBrew={handleCompleteBrew}
          onCompleteAndEvaluate={handleCompleteAndEvaluate}
          onExportToSection01={handleExportToSection01}
          onExit={() => setProductionOpen(false)}
        />
      )}

      {ingredientModalState.open && (
        <LabIngredientModal
          initial={ingredientModalState.editing}
          busy={busy}
          onSave={handleSaveIngredient}
          onClose={() => setIngredientModalState({ open: false, editing: null })}
        />
      )}

      {labelModalOpen && (
        <LabLabelStudioModal
          draft={draft}
          evaluation={evaluation}
          onClose={() => setLabelModalOpen(false)}
        />
      )}
    </div>
  );
}
