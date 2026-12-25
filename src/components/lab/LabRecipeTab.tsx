import { useMemo, useState } from 'react';
import type {
  LabEvaluatedItem,
  LabEvaluation,
  LabIngredient,
  LabIngredientCategory,
  LabRecipeItemInput,
  LabSettings,
} from '../../types/lab';
import { gramsForTargetBatchPct } from '../../lib/labEngine';

type InputUnitMode = 'grams' | 'pct' | 'drops';

interface LabRecipeTabProps {
  ingredients: LabIngredient[];
  items: LabRecipeItemInput[];
  evaluation: LabEvaluation;
  settings: LabSettings;
  onUpdateItems: (nextItems: LabRecipeItemInput[]) => void;
  onOpenCreateIngredient: () => void;
  onGoToAnalysis: () => void;
}

const PICKER_GROUPS: Array<{
  id: LabIngredientCategory;
  titleRu: string;
  subtitleRu: string;
}> = [
  { id: 'base', titleRu: 'Фракции FMAD', subtitleRu: 'Масло Golden FMAD для текучести и блуминга специй' },
  { id: 'balance', titleRu: 'Балансировка базы', subtitleRu: 'Панела, морская соль, ваниль' },
  {
    id: 'botanical',
    titleRu: 'Амазонская ботаника 2.1',
    subtitleRu: 'Мака, гибискус, гуаюса, ишпинго, перец, моринга, копайба',
  },
  {
    id: 'experimental',
    titleRu: 'Экспериментальные R&D',
    subtitleRu: 'Куркума, имбирь, ежовик, термолабильный R&D-модуль',
  },
  {
    id: 'custom',
    titleRu: 'Мои ингредиенты',
    subtitleRu: 'Добавленные оператором в облачную базу',
  },
];

function roundSmart(g: number, id: string): number {
  if (id === 'panela') return Math.round(g * 10) / 10;
  if (g >= 100) return Math.round(g * 10) / 10;
  if (g >= 10) return Math.round(g * 10) / 10;
  return Math.round(g * 100) / 100;
}

function defaultStepGrams(ing: LabIngredient): number {
  if (ing.id === 'panela') return 10;
  if (ing.limits.hardMaxPct >= 3) return 5;
  if (ing.limits.hardMaxPct >= 1.5) return 1;
  return 0.5;
}

export function LabRecipeTab({
  ingredients,
  items,
  evaluation,
  settings,
  onUpdateItems,
  onOpenCreateIngredient,
  onGoToAnalysis,
}: LabRecipeTabProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [unitPrefs, setUnitPrefs] = useState<Record<string, InputUnitMode>>({});

  const activeIds = useMemo(() => new Set(items.map((i) => i.ingredientId)), [items]);

  const getUnitFor = (ing: LabIngredient): InputUnitMode => {
    if (unitPrefs[ing.id]) return unitPrefs[ing.id];
    return ing.unit_mode === 'drops' ? 'drops' : 'grams';
  };

  const setItemGrams = (ing: LabIngredient, nextGrams: number) => {
    const safeG = Math.max(0, roundSmart(nextGrams, ing.id));
    const dropsPerG = ing.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50;
    onUpdateItems(
      items.map((it) => {
        if (it.ingredientId !== ing.id) return it;
        if (ing.unit_mode === 'drops') {
          const drops = Math.max(0, Math.round(safeG * dropsPerG));
          return {
            ingredientId: ing.id,
            dropsCount: drops,
            amountGrams: Math.round((drops / dropsPerG) * 10000) / 10000,
          };
        }
        return { ingredientId: ing.id, amountGrams: safeG };
      }),
    );
  };

  const setItemDrops = (ing: LabIngredient, nextDrops: number) => {
    const safeDrops = Math.max(0, Math.round(nextDrops));
    const dropsPerG = ing.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50;
    onUpdateItems(
      items.map((it) =>
        it.ingredientId === ing.id
          ? {
              ingredientId: ing.id,
              dropsCount: safeDrops,
              amountGrams: Math.round((safeDrops / dropsPerG) * 10000) / 10000,
            }
          : it,
      ),
    );
  };

  const setItemPct = (item: LabEvaluatedItem, nextPct: number) => {
    const otherMass = Math.max(10, evaluation.totalMassG - item.amountGrams);
    const nextG = gramsForTargetBatchPct(Math.max(0, nextPct), otherMass);
    setItemGrams(item.ingredient, nextG);
  };

  const handleAddIngredient = (ing: LabIngredient) => {
    if (activeIds.has(ing.id)) {
      setPickerOpen(false);
      return;
    }
    // Start at midpoint of optimal window for current batch
    const targetPct = (ing.limits.optMinPct + ing.limits.optMaxPct) / 2;
    const grams = gramsForTargetBatchPct(targetPct, evaluation.totalMassG);
    if (ing.unit_mode === 'drops') {
      const dropsPerG = ing.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50;
      const drops = Math.max(1, Math.round((evaluation.totalMassG / 1000) * 4));
      onUpdateItems([
        ...items,
        {
          ingredientId: ing.id,
          dropsCount: drops,
          amountGrams: Math.round((drops / dropsPerG) * 10000) / 10000,
        },
      ]);
    } else {
      onUpdateItems([
        ...items,
        {
          ingredientId: ing.id,
          amountGrams: Math.max(0.1, roundSmart(grams, ing.id)),
        },
      ]);
    }
    setPickerOpen(false);
  };

  const handleRemoveItem = (id: string) => {
    onUpdateItems(items.filter((i) => i.ingredientId !== id));
  };

  const renderGaugeBar = (item: LabEvaluatedItem) => {
    const { dynamicLimits, weightPct, limitZone } = item;
    const isDrops = item.ingredient.unit_mode === 'drops';
    const dropsPerG = item.ingredient.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50;

    // For copaiba display in drops/kg (opt 3-6, hard 12)
    const maxScale = isDrops ? 14 : Math.max(dynamicLimits.hardMaxPct * 1.18, weightPct * 1.05, 0.5);
    const val = isDrops ? (item.dropsPerKg ?? 0) : weightPct;
    const optStart = isDrops ? 3 : dynamicLimits.optMinPct;
    const optEnd = isDrops ? 6 : dynamicLimits.optMaxPct;
    const hardLim = isDrops ? 12 : dynamicLimits.hardMaxPct;

    const toPos = (v: number) => `${Math.min(100, Math.max(0, (v / maxScale) * 100))}%`;

    const labelUnit = isDrops ? 'кап/кг' : '%';
    const displayVal = isDrops
      ? `${(item.dropsPerKg ?? 0).toFixed(1)} кап/кг`
      : `${weightPct.toFixed(2)}%`;
    const optRangeText = isDrops
      ? `Оптим. 3–6 кап/кг · Потолок 12`
      : `Оптим. ${dynamicLimits.optMinPct}–${dynamicLimits.optMaxPct}% · Потолок ${dynamicLimits.hardMaxPct}%`;

    return (
      <div className="lab-gauge-wrap">
        <div className="lab-gauge-labels mono">
          <span className={`lab-gauge-val is-${limitZone}`}>{displayVal}</span>
          <span className="lab-gauge-opt">
            {optRangeText}
            {isDrops ? ` (${dropsPerG} кап/г)` : ''}
          </span>
        </div>
        <div className="lab-gauge-track" aria-label={`Шкала лимита ${labelUnit}`}>
          <div
            className="lab-gauge-opt-zone"
            style={{
              left: toPos(optStart),
              width: `calc(${toPos(optEnd)} - ${toPos(optStart)})`,
            }}
          />
          <div className="lab-gauge-hard-tick" style={{ left: toPos(hardLim) }} />
          <div
            className={`lab-gauge-fill is-${limitZone}`}
            style={{ width: toPos(val) }}
          />
        </div>
      </div>
    );
  };

  const filteredAddable = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return ingredients.filter((ing) => {
      if (ing.id === evaluation.baseFractionId) return false;
      if (ing.category === 'base' && ing.id !== 'fmad_butter' && evaluation.productFormat !== 'powder_blend') {
        return false;
      }
      if (ing.id === 'fmad_butter' && evaluation.productFormat === 'powder_blend') {
        return false;
      }
      if (!q) return true;
      return (
        ing.name_ru.toLowerCase().includes(q) ||
        ing.name_es.toLowerCase().includes(q) ||
        ing.name_en.toLowerCase().includes(q) ||
        (ing.role_ru || '').toLowerCase().includes(q)
      );
    });
  }, [ingredients, pickerSearch, evaluation.baseFractionId, evaluation.productFormat]);

  // Global (non-item-specific) critical/warning banners so operator sees rheology/rarity warnings live
  const globalAlerts = evaluation.warnings.filter(
    (w) => !w.ingredientId && (w.level === 'critical' || w.level === 'warning'),
  );

  const baseEyebrow =
    evaluation.productFormat === 'powder_blend'
      ? 'БАЗА ПОРОШКОВОГО БЛЕНДА FMAD · FFCS'
      : evaluation.freeButterPct > 0
        ? `БАЗА ЗАМЕСА · +${evaluation.freeButterPct.toFixed(1)}% GOLDEN FMAD`
        : 'БАЗА ЗАМЕСА · 0% ДОБАВЛЕННОГО МАСЛА';

  return (
    <div className="lab-stack">
      {/* Pinned Base Card: Active FMAD Fraction */}
      <section className="lab-card lab-nibs-pinned">
        <div className="lab-nibs-top">
          <div>
            <span className="lab-card-eyebrow mono">{baseEyebrow}</span>
            <h2 className="lab-nibs-title">{evaluation.baseFractionLabelRu}</h2>
          </div>
          <span className={`lab-pill-status mono is-${evaluation.nibsZone}`}>
            {evaluation.cacaoPct.toFixed(1)}%
          </span>
        </div>

        <div className="lab-nibs-stats mono">
          <div>
            <span>МАССА БАЗЫ</span>
            <strong>{evaluation.nibsMassG.toFixed(1)} г</strong>
          </div>
          <div>
            <span>
              ЖИР ИЗ БАЗЫ (
              {evaluation.powderMetrics
                ? `${evaluation.powderMetrics.baseFatPct.toFixed(1)}%`
                : evaluation.baseFractionId === 'purple_whole_paste'
                  ? '47%'
                  : '53%'}
              )
            </span>
            <strong>{evaluation.nibsFatContributionPct.toFixed(1)}%</strong>
          </div>
          <div>
            <span>СУХИЕ ДОБАВКИ</span>
            <strong
              className={
                evaluation.rheologyZone === 'critical'
                  ? 'is-ruby'
                  : evaluation.rheologyZone === 'viscous'
                    ? 'is-ochre'
                    : 'is-emerald'
              }
            >
              {evaluation.dryNonFatPct.toFixed(1)}%
            </strong>
          </div>
        </div>
      </section>

      {/* Global live warnings (e.g. rarity guard, botanical > 5.5%) */}
      {globalAlerts.length > 0 && (
        <div className="lab-alerts-strip">
          {globalAlerts.map((warn) => (
            <div key={warn.id} className={`lab-micro-hint is-${warn.level}`}>
              <strong>{warn.title}:</strong> {warn.message}
            </div>
          ))}
        </div>
      )}

      {/* Active Ingredient Cards */}
      {evaluation.evaluatedItems.length === 0 ? (
        <div className="lab-empty-box">
          <p className="lab-empty-title">Чистая матрица 100% какао-крупки</p>
          <p className="lab-hint" style={{ marginBottom: 0 }}>
            Нажмите «+ Добавить ингредиент» ниже, чтобы собрать терруарную или ботаническую формулу.
          </p>
        </div>
      ) : (
        <div className="lab-items-list">
          {evaluation.evaluatedItems.map((item) => {
            const ing = item.ingredient;
            const unit = getUnitFor(ing);
            const stepG = defaultStepGrams(ing);
            const dropsPerG = ing.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50;

            const sliderMaxG =
              ing.unit_mode === 'drops'
                ? Math.max(15, Math.ceil((evaluation.totalMassG / 1000) * 14))
                : Math.max(
                    gramsForTargetBatchPct(
                      Math.min(42, item.dynamicLimits.hardMaxPct * 1.25),
                      Math.max(100, evaluation.totalMassG - item.amountGrams),
                    ),
                    item.amountGrams * 1.2,
                    5,
                  );

            const stageTag =
              ing.addition_stage === 'thermo_36'
                ? '36–37 °C'
                : ing.addition_stage === 'grind'
                  ? 'В помол'
                  : '43–45 °C';

            return (
              <article
                key={ing.id}
                className={`lab-ing-card ${ing.private_lab_only ? 'is-private' : ''}`}
              >
                <div className="lab-ing-head">
                  <div className="lab-ing-title-col">
                    <div className="lab-ing-badges mono">
                      <span className="lab-stage-pill">{stageTag}</span>
                      <span className="lab-bakers-pill">Пекарск. {item.bakersPct.toFixed(2)}%</span>
                      {ing.private_lab_only && (
                        <span className="lab-private-pill">R&amp;D PRIVATE</span>
                      )}
                    </div>
                    <h3 className="lab-ing-name">{ing.name_ru}</h3>
                    {ing.role_ru && <p className="lab-ing-role">{ing.role_ru}</p>}
                  </div>
                  <button
                    type="button"
                    className="lab-remove-btn mono"
                    aria-label={`Удалить ${ing.name_ru}`}
                    onClick={() => handleRemoveItem(ing.id)}
                  >
                    ×
                  </button>
                </div>

                {/* Unit selector */}
                <div className="lab-unit-row">
                  <div className="lab-unit-switch mono" role="group" aria-label="Единицы ввода">
                    {ing.unit_mode === 'drops' && (
                      <button
                        type="button"
                        className={`lab-unit-btn ${unit === 'drops' ? 'is-active' : ''}`}
                        onClick={() => setUnitPrefs((prev) => ({ ...prev, [ing.id]: 'drops' }))}
                      >
                        капли
                      </button>
                    )}
                    <button
                      type="button"
                      className={`lab-unit-btn ${unit === 'grams' ? 'is-active' : ''}`}
                      onClick={() => setUnitPrefs((prev) => ({ ...prev, [ing.id]: 'grams' }))}
                    >
                      г
                    </button>
                    <button
                      type="button"
                      className={`lab-unit-btn ${unit === 'pct' ? 'is-active' : ''}`}
                      onClick={() => setUnitPrefs((prev) => ({ ...prev, [ing.id]: 'pct' }))}
                    >
                      %
                    </button>
                  </div>

                  <span className="lab-ing-secondary mono">
                    {ing.unit_mode === 'drops'
                      ? `${item.dropsCount ?? 0} кап ≈ ${item.amountGrams.toFixed(2)} г`
                      : `${item.amountGrams.toFixed(item.amountGrams >= 100 ? 0 : 1)} г · $${item.costUsd.toFixed(2)}`}
                  </span>
                </div>

                {/* Touch-friendly stepper + direct input */}
                {unit === 'drops' && ing.unit_mode === 'drops' ? (
                  <>
                    <div className="lab-stepper-row">
                      <button
                        type="button"
                        className="lab-step-btn mono"
                        aria-label="Минус 1 капля"
                        onClick={() => setItemDrops(ing, (item.dropsCount ?? 0) - 1)}
                      >
                        −1 кап
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        className="lab-input lab-input-center mono"
                        value={String(item.dropsCount ?? 0)}
                        onChange={(e) => setItemDrops(ing, Number.parseInt(e.target.value, 10) || 0)}
                      />
                      <button
                        type="button"
                        className="lab-step-btn mono"
                        aria-label="Плюс 1 капля"
                        onClick={() => setItemDrops(ing, (item.dropsCount ?? 0) + 1)}
                      >
                        +1 кап
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(16, Math.round(sliderMaxG))}
                      step={1}
                      className="lab-slider"
                      value={item.dropsCount ?? 0}
                      onChange={(e) => setItemDrops(ing, Number(e.target.value))}
                    />
                  </>
                ) : unit === 'pct' ? (
                  <>
                    <div className="lab-stepper-row">
                      <button
                        type="button"
                        className="lab-step-btn mono"
                        onClick={() =>
                          setItemPct(item, Math.max(0, item.weightPct - (ing.id === 'panela' ? 1 : 0.05)))
                        }
                      >
                        −{ing.id === 'panela' ? '1%' : '0.05%'}
                      </button>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={45}
                        step={ing.id === 'panela' ? 0.5 : 0.05}
                        className="lab-input lab-input-center mono"
                        value={String(Math.round(item.weightPct * 100) / 100)}
                        onChange={(e) => {
                          const v = Number.parseFloat(e.target.value);
                          if (Number.isFinite(v)) setItemPct(item, v);
                        }}
                      />
                      <button
                        type="button"
                        className="lab-step-btn mono"
                        onClick={() =>
                          setItemPct(item, item.weightPct + (ing.id === 'panela' ? 1 : 0.05))
                        }
                      >
                        +{ing.id === 'panela' ? '1%' : '0.05%'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(item.dynamicLimits.hardMaxPct * 1.25, item.weightPct, 0.5)}
                      step={ing.id === 'panela' ? 0.5 : 0.02}
                      className="lab-slider"
                      value={item.weightPct}
                      onChange={(e) => setItemPct(item, Number(e.target.value))}
                    />
                  </>
                ) : (
                  <>
                    <div className="lab-stepper-row">
                      <button
                        type="button"
                        className="lab-step-btn mono"
                        onClick={() => setItemGrams(ing, item.amountGrams - stepG)}
                      >
                        −{stepG} г
                      </button>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={stepG >= 5 ? 1 : 0.1}
                        className="lab-input lab-input-center mono"
                        value={String(
                          ing.unit_mode === 'drops'
                            ? Math.round(item.amountGrams * 1000) / 1000
                            : roundSmart(item.amountGrams, ing.id),
                        )}
                        onChange={(e) => {
                          const v = Number.parseFloat(e.target.value);
                          if (Number.isFinite(v)) setItemGrams(ing, v);
                        }}
                      />
                      <button
                        type="button"
                        className="lab-step-btn mono"
                        onClick={() => setItemGrams(ing, item.amountGrams + stepG)}
                      >
                        +{stepG} г
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={
                        ing.unit_mode === 'drops'
                          ? Math.round((sliderMaxG / dropsPerG) * 100) / 100
                          : sliderMaxG
                      }
                      step={ing.unit_mode === 'drops' ? 1 / dropsPerG : stepG >= 5 ? 1 : 0.1}
                      className="lab-slider"
                      value={item.amountGrams}
                      onChange={(e) => setItemGrams(ing, Number(e.target.value))}
                    />
                  </>
                )}

                {/* Dynamic Limit Gauge Bar */}
                {renderGaugeBar(item)}

                {/* Contextual micro-hints */}
                {item.microHints.length > 0 && (
                  <div className="lab-item-hints">
                    {item.microHints.map((hint) => (
                      <div key={hint.id} className={`lab-micro-hint is-${hint.level}`}>
                        {hint.message}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add Ingredient CTA + Next step */}
      <div className="lab-actions-stack">
        <button
          type="button"
          className="lab-cta-outline"
          onClick={() => setPickerOpen(true)}
        >
          + Добавить ингредиент
        </button>

        <button type="button" className="lab-cta-primary" onClick={onGoToAnalysis}>
          Смотреть синергию, радар и реологию →
        </button>
      </div>

      {/* Bottom Sheet: Ingredient Picker */}
      {pickerOpen && (
        <div
          className="lab-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Добавить ингредиент"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="lab-sheet">
            <div className="lab-sheet-head">
              <div>
                <span className="lab-card-eyebrow mono">ПУЛ ИНГРЕДИЕНТОВ ORO PÚRPURA 2.1</span>
                <h3 className="lab-sheet-title">Добавить ингредиент в рецепт</h3>
              </div>
              <button
                type="button"
                className="lab-icon-close mono"
                aria-label="Закрыть панель"
                onClick={() => setPickerOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="lab-sheet-body">
              <div className="lab-picker-top">
                <input
                  type="search"
                  className="lab-input"
                  placeholder="Поиск по названию (мака, имбирь, ваниль...)"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                />
                <button
                  type="button"
                  className="lab-btn-secondary mono"
                  onClick={() => {
                    setPickerOpen(false);
                    onOpenCreateIngredient();
                  }}
                >
                  + Создать новый ингредиент
                </button>
              </div>

              {PICKER_GROUPS.map((group) => {
                const groupItems = filteredAddable.filter((i) => i.category === group.id);
                if (groupItems.length === 0) return null;
                return (
                  <div key={group.id} className="lab-picker-group">
                    <div className="lab-picker-group-head">
                      <strong>{group.titleRu}</strong>
                      <span className="mono">{groupItems.length}</span>
                    </div>
                    <div className="lab-picker-list">
                      {groupItems.map((ing) => {
                        const alreadyAdded = activeIds.has(ing.id);
                        return (
                          <button
                            key={ing.id}
                            type="button"
                            className={`lab-picker-row ${alreadyAdded ? 'is-added' : ''}`}
                            disabled={alreadyAdded}
                            onClick={() => handleAddIngredient(ing)}
                          >
                            <div className="lab-picker-row-copy">
                              <div className="lab-picker-name-line">
                                <strong>{ing.name_ru}</strong>
                                {ing.private_lab_only && (
                                  <span className="lab-private-pill mono">R&amp;D PRIVATE</span>
                                )}
                              </div>
                              <span className="lab-picker-role">{ing.role_ru || ing.name_es}</span>
                              <span className="lab-picker-meta mono">
                                {ing.unit_mode === 'drops'
                                  ? 'Оптим. 3–6 кап/кг'
                                  : `Оптим. ${ing.limits.optMinPct}–${ing.limits.optMaxPct}%`}{' '}
                                · ${ing.price_per_kg_usd}/кг
                              </span>
                            </div>
                            <span className="lab-picker-plus mono">
                              {alreadyAdded ? '✓' : '+'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
