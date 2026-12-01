import { useEffect, useMemo, useState } from 'react';
import type { IncaTrailLotLink } from '../../types/inventory';
import type {
  LabBatchMode,
  LabDraftInput,
  LabIngredient,
  LabProductionLog,
  LabRecipe,
  LabRecipeItemInput,
  LabRecipeStatus,
  LabSettings,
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
  SEED_INGREDIENTS,
  type LabTemplateId,
} from '../../lib/seedIngredients';
import {
  createLabIngredientApi,
  deleteLabIngredientApi,
  deleteLabRecipeApi,
  fetchLabBootstrap,
  saveLabRecipeApi,
  saveLabSettingsApi,
  updateLabIngredientApi,
} from '../../utils/labApi';
import { LabAnalysisTab } from './LabAnalysisTab';
import { LabIngredientModal } from './LabIngredientModal';
import { LabJournalTab } from './LabJournalTab';
import { LabOutputTab } from './LabOutputTab';
import { LabProductionMode } from './LabProductionMode';
import { LabRawMaterialTab } from './LabRawMaterialTab';
import { LabRecipeTab } from './LabRecipeTab';
import './lab.css';

export type LabTabId = 'raw' | 'recipe' | 'analysis' | 'output' | 'journal';

interface LabModuleProps {
  almacenLots: IncaTrailLotLink[];
  refreshSignal?: number;
  onExitToOffice: () => void;
  onTransferToSection01: (payload: RecipeToLotPayload) => void;
}

function createInitialDraft(settings: LabSettings): LabDraftInput {
  const nibsMassG = 2100;
  return {
    name: 'Новый лот — Терруар + Ваниль',
    status: 'draft',
    linkedLotId: null,
    almacenBatchId: null,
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
  return {
    id: rec.id,
    name: rec.name,
    status: rec.status,
    linkedLotId: rec.linked_lot_id,
    almacenBatchId: rec.almacen_batch_id ?? null,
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

const LAB_TABS: Array<{ id: LabTabId; icon: string; label: string }> = [
  { id: 'raw', icon: '🌰', label: 'Сырьё' },
  { id: 'recipe', icon: '⚖️', label: 'Рецепт' },
  { id: 'analysis', icon: '🧬', label: 'Анализ' },
  { id: 'output', icon: '🏷️', label: 'Выход' },
  { id: 'journal', icon: '📒', label: 'Журнал' },
];

export function LabModule({
  almacenLots,
  refreshSignal = 0,
  onExitToOffice,
  onTransferToSection01,
}: LabModuleProps) {
  const [labTab, setLabTab] = useState<LabTabId>('raw');
  const [ingredients, setIngredients] = useState<LabIngredient[]>([...SEED_INGREDIENTS]);
  const [recipes, setRecipes] = useState<LabRecipe[]>([]);
  const [settings, setSettings] = useState<LabSettings>({ ...DEFAULT_LAB_SETTINGS });
  const [syncState, setSyncState] = useState<'loading' | 'cloud' | 'local_cache'>('loading');
  const [syncError, setSyncError] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const [draft, setDraft] = useState<LabDraftInput>(() =>
    createInitialDraft(DEFAULT_LAB_SETTINGS),
  );
  const [batchMode, setBatchMode] = useState<LabBatchMode>('from_nibs');
  const [targetTotalMassG, setTargetTotalMassG] = useState<number>(3000);
  const [targetCacaoPct, setTargetCacaoPct] = useState<number>(70);
  const [textOverrides, setTextOverrides] = useState<{
    tastingNotesEs?: string;
    tastingNotesEn?: string;
    descriptionEs?: string;
    descriptionEn?: string;
  }>({});

  const [productionOpen, setProductionOpen] = useState<boolean>(false);
  const [ingredientModalState, setIngredientModalState] = useState<{
    open: boolean;
    editing: LabIngredient | null;
  }>({ open: false, editing: null });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3800);
  };

  // Bootstrap from cloud DB (/api/admin/lab/*)
  useEffect(() => {
    const controller = new AbortController();
    void fetchLabBootstrap(controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      setIngredients(res.ingredients);
      setRecipes(res.recipes);
      setSettings(res.settings);
      setSyncState(res.source);
      setSyncError(res.error || '');
    });
    return () => controller.abort();
  }, [refreshSignal]);

  const handleManualSync = async () => {
    setSyncState('loading');
    const res = await fetchLabBootstrap();
    setIngredients(res.ingredients);
    setRecipes(res.recipes);
    setSettings(res.settings);
    setSyncState(res.source);
    setSyncError(res.error || '');
    showToast(
      res.source === 'cloud'
        ? '✓ Синхронизировано с облачной БД'
        : `⚠ Локальный кэш (${res.error || 'нет связи'})`,
    );
  };

  // Pure live calculation on every slider/input move
  const evaluation = useMemo(
    () => evaluateLabRecipe(draft, ingredients, settings),
    [draft, ingredients, settings],
  );

  const handleUpdateDraft = (patch: Partial<LabDraftInput>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleChangeBatchMode = (mode: LabBatchMode) => {
    setBatchMode(mode);
    if (mode === 'target_total') {
      setTargetTotalMassG(Math.max(200, Math.round(evaluation.totalMassG)));
      setTargetCacaoPct(Math.min(100, Math.max(60, Math.round(evaluation.cacaoPct))));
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
    const baseNibs =
      batchMode === 'target_total'
        ? Math.round(
            targetTotalMassG *
              (templateId === 'blank_100' ? 1 : templateId === 'edicion_pura' ? 0.7 : 0.67),
          )
        : draft.nibsMassG;
    const nextItems = buildTemplateItemsFromNibs(templateId, baseNibs, settings);
    const defaultTitle =
      templateId === 'blank_100'
        ? 'Церемониальный 100% — Чистая крупка'
        : templateId === 'edicion_pura'
          ? 'Терруар + Ваниль (Edición Pura)'
          : 'Синергия INCA (Edición Alquimia)';
    setDraft((prev) => ({
      ...prev,
      name: prev.id ? prev.name : defaultTitle,
      nibsMassG: baseNibs,
      items: nextItems,
    }));
    setTextOverrides({});
    showToast(`✓ Шаблон применён от ${baseNibs} г крупки`);
  };

  const handleUpdateItems = (nextItems: LabRecipeItemInput[]) => {
    setDraft((prev) => ({ ...prev, items: nextItems }));
  };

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
        name: draft.name.trim() || 'Безымянный рецепт',
        status: nextStatus,
        linked_lot_id: draft.linkedLotId,
        almacen_batch_id: draft.almacenBatchId,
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
      setSyncState(res.source);
      if (res.error) setSyncError(res.error);

      setDraft((prev) => ({
        ...prev,
        id: saved.id,
        status: saved.status,
        productionLog: saved.production_log,
      }));
      setRecipes((prev) => {
        const exists = prev.some((r) => r.id === saved.id);
        return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
      });
      return saved;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRecipeClick = async () => {
    await persistCurrentRecipe();
    showToast('✓ Рецепт сохранён в журнал Lab');
  };

  const handleStartProduction = async () => {
    await persistCurrentRecipe('in_production');
    setProductionOpen(true);
  };

  const handleCompleteBrew = async (operatorNotes: string) => {
    const nextLog: LabProductionLog = {
      ...draft.productionLog,
      operatorNotes,
      brewedAt: Date.now(),
    };
    await persistCurrentRecipe('brewed', nextLog);
  };

  const handleExportToSection01 = async () => {
    if (evaluation.hasPrivateLabOnly) {
      showToast('⛔ Рецепт с privateLabOnly нельзя выгружать в Секцию 01');
      return;
    }
    const saved = await persistCurrentRecipe();
    const payload = buildRecipeToLotPayload({
      sourceRecipeId: saved.id,
      draft: { ...draft, id: saved.id },
      evaluation,
      overrides: textOverrides,
    });
    setProductionOpen(false);
    onTransferToSection01(payload);
  };

  // Journal actions
  const handleOpenRecipe = (rec: LabRecipe) => {
    setDraft(recipeToDraft(rec));
    setBatchMode('from_nibs');
    setTextOverrides({
      tastingNotesEs: rec.computed_snapshot?.tastingNotesEs,
      tastingNotesEn: rec.computed_snapshot?.tastingNotesEn,
      descriptionEs: rec.computed_snapshot?.descriptionEs,
      descriptionEn: rec.computed_snapshot?.descriptionEn,
    });
    setLabTab('recipe');
    showToast(`Открыт рецепт «${rec.name}»`);
  };

  const handleDuplicateRecipe = async (rec: LabRecipe) => {
    setBusy(true);
    try {
      const copyPayload: Omit<LabRecipe, 'id' | 'created_at' | 'updated_at'> = {
        name: `${rec.name} (копия)`,
        status: 'draft',
        linked_lot_id: null,
        almacen_batch_id: rec.almacen_batch_id ?? null,
        nibs_mass_g: rec.nibs_mass_g,
        nibs_price_input_usd: rec.nibs_price_input_usd,
        nibs_price_is_whole_bean: rec.nibs_price_is_whole_bean,
        rarity_tier: rec.rarity_tier,
        nibs_sensory: rec.nibs_sensory,
        items: rec.items,
        target_d2c_price_per_kg_usd: rec.target_d2c_price_per_kg_usd,
        computed_snapshot: rec.computed_snapshot,
        production_log: { checkedIngredientIds: [], completedSteps: [], operatorNotes: '' },
      };
      const res = await saveLabRecipeApi(copyPayload);
      setRecipes((prev) => [res.data, ...prev]);
      setDraft(recipeToDraft(res.data));
      setLabTab('recipe');
      showToast('✓ Создана копия рецепта');
    } finally {
      setBusy(false);
    }
  };

  const handleBrewFromJournal = async (rec: LabRecipe) => {
    const nextDraft = recipeToDraft(rec);
    setDraft(nextDraft);
    setBusy(true);
    try {
      const res = await saveLabRecipeApi(
        {
          name: rec.name,
          status: 'in_production',
          linked_lot_id: rec.linked_lot_id,
          almacen_batch_id: rec.almacen_batch_id ?? null,
          nibs_mass_g: rec.nibs_mass_g,
          nibs_price_input_usd: rec.nibs_price_input_usd,
          nibs_price_is_whole_bean: rec.nibs_price_is_whole_bean,
          rarity_tier: rec.rarity_tier,
          nibs_sensory: rec.nibs_sensory,
          items: rec.items,
          target_d2c_price_per_kg_usd: rec.target_d2c_price_per_kg_usd,
          computed_snapshot: rec.computed_snapshot,
          production_log: rec.production_log,
        },
        rec.id,
      );
      setRecipes((prev) => prev.map((r) => (r.id === res.data.id ? res.data : r)));
      setDraft(recipeToDraft(res.data));
      setProductionOpen(true);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRecipe = async (recipeId: string) => {
    setBusy(true);
    try {
      await deleteLabRecipeApi(recipeId);
      setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
      if (draft.id === recipeId) {
        setDraft(createInitialDraft(settings));
      }
      showToast('Рецепт удалён');
    } finally {
      setBusy(false);
    }
  };

  // Ingredient CRUD
  const handleSaveIngredient = async (
    payload: Omit<LabIngredient, 'id' | 'is_system' | 'created_at' | 'updated_at'>,
    existing?: LabIngredient,
  ) => {
    setBusy(true);
    try {
      if (existing) {
        const res = await updateLabIngredientApi(existing.id, payload, existing);
        setIngredients((prev) => prev.map((i) => (i.id === existing.id ? res.data : i)));
        showToast(`✓ Обновлено: ${res.data.name_ru}`);
      } else {
        const res = await createLabIngredientApi(payload);
        setIngredients((prev) => [...prev, res.data]);
        showToast(`✓ Добавлен ингредиент «${res.data.name_ru}»`);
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
      showToast('Пользовательский ингредиент удалён');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (patch: Partial<LabSettings>) => {
    setBusy(true);
    try {
      const res = await saveLabSettingsApi(patch, settings);
      setSettings(res.data);
      setSyncState(res.source);
      showToast('✓ Параметры цеха обновлены');
    } finally {
      setBusy(false);
    }
  };

  // Full-screen Production Mode
  if (productionOpen) {
    return (
      <LabProductionMode
        draft={draft}
        evaluation={evaluation}
        saving={busy}
        onUpdateProductionLog={(nextLog) => handleUpdateDraft({ productionLog: nextLog })}
        onCompleteBrew={handleCompleteBrew}
        onExportToSection01={handleExportToSection01}
        onExit={() => setProductionOpen(false)}
      />
    );
  }

  const showHud = labTab === 'raw' || labTab === 'recipe' || labTab === 'analysis';
  const totalAlertsCount = evaluation.warningCounts.critical + evaluation.warningCounts.warning;
  const hudDotTone =
    evaluation.overallStatus === 'critical'
      ? 'is-ruby'
      : evaluation.overallStatus === 'warning'
        ? 'is-ochre'
        : 'is-emerald';
  const hudStatusWord =
    evaluation.overallStatus === 'critical'
      ? `СТОП (${totalAlertsCount})`
      : evaluation.overallStatus === 'warning'
        ? `ВНИМ. (${totalAlertsCount})`
        : 'НОРМА';

  return (
    <div className="lab-root" lang="ru">
      {/* Lab Top Action Bar */}
      <header className="lab-topbar">
        <div className="lab-topbar-row">
          <button
            type="button"
            className="lab-back-office mono"
            onClick={onExitToOffice}
          >
            ← Офис
          </button>

          <div className="lab-topbar-right">
            <button
              type="button"
              className={`lab-sync-pill mono is-${syncState}`}
              title={syncError || 'Облачная синхронизация /api/admin/lab'}
              onClick={() => void handleManualSync()}
            >
              {syncState === 'loading'
                ? '↻ Синхр...'
                : syncState === 'cloud'
                  ? '● Облако'
                  : '▲ Лок. кэш'}
            </button>
            <button
              type="button"
              className="lab-quick-save mono"
              disabled={busy}
              onClick={() => void handleSaveRecipeClick()}
            >
              💾
            </button>
            <button
              type="button"
              className="lab-quick-brew mono"
              disabled={busy}
              onClick={() => void handleStartProduction()}
            >
              ▶ В цех
            </button>
          </div>
        </div>

        <div className="lab-topbar-title-line">
          <span className="lab-topbar-eyebrow mono">ЛАБОРАТОРИЯ РЕЦЕПТОВ · ORO PÚRPURA 2.1</span>
          <h1 className="lab-topbar-h1">{draft.name || 'Новый рецепт'}</h1>
        </div>
      </header>

      {/* Sticky Telemetry HUD (~52px) on Сырьё, Рецепт, Анализ */}
      {showHud && (
        <div className="lab-sticky-hud mono" role="status" aria-label="Телеметрия партии">
          <div className="lab-hud-cell">
            <span className="lab-hud-k">ПАРТИЯ</span>
            <strong className="lab-hud-v">
              {Math.round(evaluation.totalMassG).toLocaleString('ru-RU')} г
            </strong>
          </div>
          <div className="lab-hud-cell">
            <span className="lab-hud-k">КАКАО</span>
            <strong className="lab-hud-v">{evaluation.cacaoPct.toFixed(1)}%</strong>
          </div>
          <button
            type="button"
            className="lab-hud-cell lab-hud-status-btn"
            onClick={() => setLabTab('analysis')}
          >
            <span className="lab-hud-k">РЕОЛОГИЯ</span>
            <strong className="lab-hud-v lab-hud-status-val">
              <i className={`lab-hud-dot ${hudDotTone}`} aria-hidden="true" />
              <span>{hudStatusWord}</span>
            </strong>
          </button>
          <div className="lab-hud-cell">
            <span className="lab-hud-k">COGS/КГ</span>
            <strong className="lab-hud-v">
              ${evaluation.economics.cogsPerKgUsd.toFixed(2)}
            </strong>
          </div>
        </div>
      )}

      {/* Desktop / Tablet 5-Tab Bar (hidden on mobile < 768px where Bottom Bar owns navigation) */}
      <nav className="lab-desktop-tabs" role="tablist" aria-label="Вкладки Лаборатории">
        {LAB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={labTab === t.id}
            className={`lab-desktop-tab mono ${labTab === t.id ? 'is-active' : ''}`}
            onClick={() => setLabTab(t.id)}
          >
            <span aria-hidden="true">{t.icon}</span>
            <span>{t.label}</span>
            {t.id === 'analysis' && totalAlertsCount > 0 && (
              <span className={`lab-tab-dot ${hudDotTone}`}>{totalAlertsCount}</span>
            )}
          </button>
        ))}
      </nav>

      {toastMsg && (
        <div className="lab-toast mono" role="status">
          {toastMsg}
        </div>
      )}

      {/* Active Tab Content */}
      <div className="lab-content">
        {labTab === 'raw' && (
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
            onGoToRecipe={() => setLabTab('recipe')}
          />
        )}

        {labTab === 'recipe' && (
          <LabRecipeTab
            ingredients={ingredients}
            items={draft.items}
            evaluation={evaluation}
            settings={settings}
            onUpdateItems={handleUpdateItems}
            onOpenCreateIngredient={() =>
              setIngredientModalState({ open: true, editing: null })
            }
            onGoToAnalysis={() => setLabTab('analysis')}
          />
        )}

        {labTab === 'analysis' && (
          <LabAnalysisTab
            evaluation={evaluation}
            onGoToOutput={() => setLabTab('output')}
          />
        )}

        {labTab === 'output' && (
          <LabOutputTab
            draft={draft}
            evaluation={evaluation}
            settings={settings}
            textOverrides={textOverrides}
            saving={busy}
            onChangeD2cPrice={(price) =>
              handleUpdateDraft({ targetD2cPricePerKgUsd: price })
            }
            onChangeTextOverrides={(patch) =>
              setTextOverrides((prev) => ({ ...prev, ...patch }))
            }
            onResetTextOverrides={() => setTextOverrides({})}
            onSaveRecipe={handleSaveRecipeClick}
            onStartProduction={handleStartProduction}
            onExportToSection01={handleExportToSection01}
          />
        )}

        {labTab === 'journal' && (
          <LabJournalTab
            recipes={recipes}
            ingredients={ingredients}
            settings={settings}
            activeRecipeId={draft.id}
            busy={busy}
            onOpenRecipe={handleOpenRecipe}
            onDuplicateRecipe={handleDuplicateRecipe}
            onBrewRecipe={handleBrewFromJournal}
            onDeleteRecipe={handleDeleteRecipe}
            onCreateNewDraft={() => {
              setDraft(createInitialDraft(settings));
              setTextOverrides({});
              setBatchMode('from_nibs');
              setLabTab('raw');
              showToast('Создан чистый черновик рецепта');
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

      {/* Fixed Mobile Bottom Tab Bar (5 tabs, >= 48x48px touch zones) */}
      <nav className="lab-bottom-nav" role="tablist" aria-label="Мобильная навигация Лаборатории">
        {LAB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={labTab === t.id}
            className={`lab-bottom-btn ${labTab === t.id ? 'is-active' : ''}`}
            onClick={() => {
              setLabTab(t.id);
              if (typeof window !== 'undefined' && window.scrollY > 120) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <span className="lab-bottom-icon" aria-hidden="true">
              {t.icon}
            </span>
            <span className="lab-bottom-label mono">{t.label}</span>
            {t.id === 'analysis' && totalAlertsCount > 0 && (
              <span className={`lab-bottom-badge mono ${hudDotTone}`}>
                {totalAlertsCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Ingredient Create / Edit Modal */}
      {ingredientModalState.open && (
        <LabIngredientModal
          initial={ingredientModalState.editing}
          busy={busy}
          onSave={handleSaveIngredient}
          onClose={() => setIngredientModalState({ open: false, editing: null })}
        />
      )}
    </div>
  );
}
