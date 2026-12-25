import { useState } from 'react';
import type { IncaTrailLotLink, LotCategoryId } from '../../types/inventory';
import type {
  LabBatchMode,
  LabDraftInput,
  LabEvaluation,
  LabNibsSensory,
  LabSettings,
} from '../../types/lab';
import {
  LAB_QUICK_TEMPLATES,
  type LabTemplateId,
} from '../../lib/seedIngredients';
import { LOT_CATEGORIES, LOT_CATEGORY_ORDER } from '../../utils/lotCategories';

interface LabRawMaterialTabProps {
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  settings: LabSettings;
  batchMode: LabBatchMode;
  targetTotalMassG: number;
  targetCacaoPct: number;
  almacenLots: IncaTrailLotLink[];
  onChangeBatchMode: (mode: LabBatchMode) => void;
  onChangeTargetBatch: (targetTotalMassG: number, targetCacaoPct: number) => void;
  onUpdateDraft: (patch: Partial<LabDraftInput>) => void;
  onApplyTemplate: (templateId: LabTemplateId) => void;
  onGoToRecipe: () => void;
}

const RARITY_GUIDE: Record<
  LotCategoryId,
  { labelRu: string; priceRangeRu: string; suggestedPrice: number; hintRu: string }
> = {
  clasico: {
    labelRu: 'Cosecha Clásica',
    priceRangeRu: '≤ $115/кг (база $100)',
    suggestedPrice: 100,
    hintRu: 'Повседневная живая паста · свобода специй',
  },
  seleccion: {
    labelRu: 'Selección Especial',
    priceRangeRu: '$116–155/кг (ориентир $130)',
    suggestedPrice: 130,
    hintRu: 'Микро-участки и авторская ботаника',
  },
  reserva: {
    labelRu: 'Reserva Rara',
    priceRangeRu: '$156–210/кг (ориентир $180)',
    suggestedPrice: 180,
    hintRu: 'Реликтовая генетика · защита терруара ≤ 1.5%',
  },
  edicion: {
    labelRu: 'Edición de Colección',
    priceRangeRu: '> $210/кг (ориентир $220)',
    suggestedPrice: 220,
    hintRu: 'Уникальные деревья · минимум специй',
  },
};

const SENSORY_SCALES: Array<{
  key: keyof LabNibsSensory;
  labelRu: string;
  lowRu: string;
  highRu: string;
}> = [
  {
    key: 'bitterness',
    labelRu: 'Горечь крупки',
    lowRu: '1 · Очень мягкая',
    highRu: '5 · Интенсивная',
  },
  {
    key: 'astringency',
    labelRu: 'Терпкость (вяжущесть)',
    lowRu: '1 · Шелковистая',
    highRu: '5 · Сильная танинность',
  },
  {
    key: 'acidity',
    labelRu: 'Природная фруктовая кислотность',
    lowRu: '1 · Ровная/нейтральная',
    highRu: '5 · Яркая ягодно-цитрусовая',
  },
];

export function LabRawMaterialTab({
  draft,
  evaluation,
  settings,
  batchMode,
  targetTotalMassG,
  targetCacaoPct,
  almacenLots,
  onChangeBatchMode,
  onChangeTargetBatch,
  onUpdateDraft,
  onApplyTemplate,
  onGoToRecipe,
}: LabRawMaterialTabProps) {
  const [nibsInputRaw, setNibsInputRaw] = useState<string | null>(null);
  const [targetMassRaw, setTargetMassRaw] = useState<string | null>(null);
  const [priceRaw, setPriceRaw] = useState<string | null>(null);

  const millBarPct = Math.min(100, Math.round(evaluation.millLoadPct));
  const millStatusLabel =
    evaluation.millLoadStatus === 'overload'
      ? `Переполнение чаши (${Math.round(evaluation.totalMassG)} г > ${settings.mill_capacity_g} г)`
      : evaluation.millLoadStatus === 'underload'
        ? `Малая загрузка (< 500 г) - жерновам сложнее захватить массу`
        : `Загрузка мельницы: ${Math.round(evaluation.totalMassG)} / ${settings.mill_capacity_g} г (${evaluation.millLoadPct}%)`;

  const handleSelectRarity = (tier: LotCategoryId) => {
    onUpdateDraft({
      rarityTier: tier,
      targetD2cPricePerKgUsd: RARITY_GUIDE[tier].suggestedPrice,
    });
  };

  const handleSensoryChange = (key: keyof LabNibsSensory, val: 1 | 2 | 3 | 4 | 5) => {
    onUpdateDraft({
      nibsSensory: {
        ...draft.nibsSensory,
        [key]: val,
      },
    });
  };

  return (
    <div className="lab-stack">
      {/* 1. Recipe identity & optional Almacén link */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">01 // ПАСПОРТ ЗАМЕСА</div>
        <h2 className="lab-card-h2">Сырьё и параметры партии</h2>

        <div className="lab-field">
          <label htmlFor="lab-recipe-name" className="lab-label mono">
            Название рецепта / рабочего лота
          </label>
          <input
            id="lab-recipe-name"
            type="text"
            className="lab-input"
            value={draft.name}
            onChange={(e) => onUpdateDraft({ name: e.target.value })}
            placeholder="Например: Napurak Осень - мягкая пряность"
          />
        </div>

        <div className="lab-field">
          <label htmlFor="lab-almacen-link" className="lab-label mono">
            Привязка к сырью Almacén (опционально)
          </label>
          <select
            id="lab-almacen-link"
            className="lab-input"
            value={draft.almacenBatchId || ''}
            onChange={(e) => onUpdateDraft({ almacenBatchId: e.target.value || null })}
          >
            <option value="">Без привязки (рабочий замес)</option>
            {almacenLots.map((lot) => (
              <option key={lot.sourceBatchId} value={lot.sourceBatchId}>
                {lot.sourceBatchId} · {lot.title}
                {lot.community ? ` (${lot.community})` : ''}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 2. Batch sizing mode */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">02 // РАСЧЁТ МАССЫ ПАРТИИ (С НУЛЯ ОТ КРУПКИ)</div>

        <div className="lab-segmented" role="tablist" aria-label="Режим расчёта массы">
          <button
            type="button"
            role="tab"
            aria-selected={batchMode === 'from_nibs'}
            className={`lab-seg-btn ${batchMode === 'from_nibs' ? 'is-active' : ''}`}
            onClick={() => onChangeBatchMode('from_nibs')}
          >
            От моей крупки
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={batchMode === 'target_total'}
            className={`lab-seg-btn ${batchMode === 'target_total' ? 'is-active' : ''}`}
            onClick={() => onChangeBatchMode('target_total')}
          >
            Под целевую массу
          </button>
        </div>

        {batchMode === 'from_nibs' ? (
          <div className="lab-field" style={{ marginTop: '14px' }}>
            <label htmlFor="lab-nibs-mass" className="lab-label mono">
              {evaluation.productFormat === 'powder_blend'
                ? `Масса базового порошка (${evaluation.baseFractionLabelRu}), г`
                : evaluation.baseFractionId === 'purple_whole_paste'
                  ? 'Масса цельнобобовой пасты (г)'
                  : 'Фактическая масса очищенной фиолетовой крупки (г)'}
            </label>
            <div className="lab-stepper-row">
              <button
                type="button"
                className="lab-step-btn mono"
                aria-label="Уменьшить базу на 100 г"
                onClick={() => {
                  setNibsInputRaw(null);
                  onUpdateDraft({ nibsMassG: Math.max(50, Math.round(draft.nibsMassG - 100)) });
                }}
              >
                −100
              </button>
              <input
                id="lab-nibs-mass"
                type="number"
                inputMode="decimal"
                min={50}
                step={10}
                className="lab-input lab-input-center mono"
                value={nibsInputRaw ?? String(draft.nibsMassG)}
                onFocus={() => setNibsInputRaw(String(draft.nibsMassG))}
                onChange={(e) => {
                  setNibsInputRaw(e.target.value);
                  const n = Number.parseFloat(e.target.value);
                  if (Number.isFinite(n) && n >= 10) {
                    onUpdateDraft({ nibsMassG: n });
                  }
                }}
                onBlur={() => setNibsInputRaw(null)}
              />
              <button
                type="button"
                className="lab-step-btn mono"
                aria-label="Увеличить базу на 100 г"
                onClick={() => {
                  setNibsInputRaw(null);
                  onUpdateDraft({ nibsMassG: Math.round(draft.nibsMassG + 100) });
                }}
              >
                +100
              </button>
            </div>
            <p className="lab-hint">
              Итоговая масса партии растёт по мере добавления ингредиентов. Сейчас выход:{' '}
              <strong className="mono">{Math.round(evaluation.totalMassG).toLocaleString('ru-RU')} г</strong>{' '}
              (<span className="mono">{evaluation.cacaoPct}%</span> какао-фракции).
            </p>
          </div>
        ) : (
          <div className="lab-target-grid" style={{ marginTop: '14px' }}>
            <div className="lab-field">
              <label htmlFor="lab-target-mass" className="lab-label mono">
                Желаемый выход партии (г)
              </label>
              <div className="lab-stepper-row">
                <button
                  type="button"
                  className="lab-step-btn mono"
                  onClick={() => {
                    setTargetMassRaw(null);
                    onChangeTargetBatch(Math.max(200, targetTotalMassG - 250), targetCacaoPct);
                  }}
                >
                  −250
                </button>
                <input
                  id="lab-target-mass"
                  type="number"
                  inputMode="decimal"
                  min={200}
                  step={50}
                  className="lab-input lab-input-center mono"
                  value={targetMassRaw ?? String(targetTotalMassG)}
                  onFocus={() => setTargetMassRaw(String(targetTotalMassG))}
                  onChange={(e) => {
                    setTargetMassRaw(e.target.value);
                    const n = Number.parseFloat(e.target.value);
                    if (Number.isFinite(n) && n >= 100) {
                      onChangeTargetBatch(n, targetCacaoPct);
                    }
                  }}
                  onBlur={() => setTargetMassRaw(null)}
                />
                <button
                  type="button"
                  className="lab-step-btn mono"
                  onClick={() => {
                    setTargetMassRaw(null);
                    onChangeTargetBatch(targetTotalMassG + 250, targetCacaoPct);
                  }}
                >
                  +250
                </button>
              </div>
            </div>

            <div className="lab-field">
              <div className="lab-label-row">
                <label htmlFor="lab-target-cacao" className="lab-label mono">
                  Целевая доля крупки
                </label>
                <span className="lab-badge-val mono">{targetCacaoPct}%</span>
              </div>
              <input
                id="lab-target-cacao"
                type="range"
                min={60}
                max={100}
                step={1}
                className="lab-slider"
                value={targetCacaoPct}
                onChange={(e) => onChangeTargetBatch(targetTotalMassG, Number(e.target.value))}
              />
              <p className="lab-hint">
                Требуется базы ({evaluation.baseFractionLabelRu}):{' '}
                <strong className="mono">{evaluation.nibsMassG.toFixed(1)} г</strong>
                {evaluation.freeButterPct === 0 && evaluation.productFormat !== 'powder_blend'
                  ? ' (0% добавленного масла).'
                  : '.'}
              </p>
            </div>
          </div>
        )}

        {/* Mill capacity indicator */}
        {evaluation.productFormat !== 'powder_blend' && (
          <div
            className={`lab-mill-box is-${evaluation.millLoadStatus}`}
            role="status"
            aria-live="polite"
          >
            <div className="lab-mill-head mono">
              <span>{millStatusLabel}</span>
              <span>{millBarPct}%</span>
            </div>
            <div className="lab-mill-track">
              <div className="lab-mill-fill" style={{ width: `${millBarPct}%` }} />
            </div>
          </div>
        )}
      </section>

      {/* 3. Quick Start Templates */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">03 // БЫСТРЫЙ СТАРТ (СБОРКА С НУЛЯ, БЕЗ ПФ)</div>
        <p className="lab-hint" style={{ marginTop: 0, marginBottom: '12px' }}>
          Мгновенно расставить базовые навески под текущую массу базы ({evaluation.nibsMassG} г).
          Шаблоны автоматически переключают фракцию FMAD, формат и размер порции.
        </p>
        <div className="lab-template-grid">
          {LAB_QUICK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="lab-template-btn"
              onClick={() => onApplyTemplate(tpl.id)}
            >
              <strong className="lab-template-title">{tpl.titleRu}</strong>
              <span className="lab-template-sub mono">{tpl.subtitleRu}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 4. 4-Tier Rarity Matrix */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">04 // КАТЕГОРИЯ РЕДКОСТИ СЫРЬЯ (МАТРИЦА 3.0)</div>
        <div className="lab-rarity-grid">
          {LOT_CATEGORY_ORDER.map((catId) => {
            const meta = LOT_CATEGORIES[catId];
            const guide = RARITY_GUIDE[catId];
            const active = draft.rarityTier === catId;
            return (
              <button
                key={catId}
                type="button"
                className={`lab-rarity-card ${active ? 'is-active' : ''}`}
                style={active ? { borderColor: meta.accent } : undefined}
                onClick={() => handleSelectRarity(catId)}
              >
                <div className="lab-rarity-top">
                  <span
                    className="lab-rarity-stars mono"
                    style={{ background: meta.gradient, color: meta.textOnGradient }}
                  >
                    {meta.stars}
                  </span>
                  <span className="lab-rarity-price mono">{guide.priceRangeRu}</span>
                </div>
                <strong className="lab-rarity-name">{guide.labelRu}</strong>
                <span className="lab-rarity-hint">{guide.hintRu}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Raw Material Cost Input */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">05 // ЗАКУПОЧНАЯ ЦЕНА СЫРЬЯ (USD/КГ)</div>
        {evaluation.productFormat !== 'powder_blend' && evaluation.baseFractionId === 'purple_nibs' ? (
          <div className="lab-segmented" role="tablist" aria-label="Источник цены сырья">
            <button
              type="button"
              role="tab"
              aria-selected={draft.nibsPriceIsWholeBean}
              className={`lab-seg-btn ${draft.nibsPriceIsWholeBean ? 'is-active' : ''}`}
              onClick={() => onUpdateDraft({ nibsPriceIsWholeBean: true })}
            >
              Цена цельного боба
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!draft.nibsPriceIsWholeBean}
              className={`lab-seg-btn ${!draft.nibsPriceIsWholeBean ? 'is-active' : ''}`}
              onClick={() => onUpdateDraft({ nibsPriceIsWholeBean: false })}
            >
              Цена очищенной крупки
            </button>
          </div>
        ) : null}

        <div className="lab-price-row" style={{ marginTop: '12px' }}>
          <div className="lab-field" style={{ flex: 1, marginBottom: 0 }}>
            <label htmlFor="lab-nibs-price" className="lab-label mono">
              {evaluation.productFormat === 'powder_blend'
                ? 'Цена порошковой фракции ($/кг)'
                : evaluation.baseFractionId === 'purple_whole_paste'
                  ? 'Цена цельнобобовой пасты ($/кг)'
                  : draft.nibsPriceIsWholeBean
                    ? 'Цена цельного боба ($/кг)'
                    : 'Цена очищенной крупки ($/кг)'}
            </label>
            <input
              id="lab-nibs-price"
              type="number"
              inputMode="decimal"
              min={0}
              step={0.5}
              className="lab-input mono"
              value={priceRaw ?? String(draft.nibsPriceInputUsd)}
              onFocus={() => setPriceRaw(String(draft.nibsPriceInputUsd))}
              onChange={(e) => {
                setPriceRaw(e.target.value);
                const n = Number.parseFloat(e.target.value);
                if (Number.isFinite(n) && n >= 0) {
                  onUpdateDraft({ nibsPriceInputUsd: n });
                }
              }}
              onBlur={() => setPriceRaw(null)}
            />
          </div>

          <div className="lab-effective-price mono">
            <span className="lab-effective-k">
              {evaluation.productFormat === 'powder_blend' ? 'БАЗА ПОРОШКА' : 'ЭФФ. ЦЕНА БАЗЫ'}
            </span>
            <strong className="lab-effective-v">
              ${evaluation.economics.nibsEffectivePricePerKgUsd.toFixed(2)}/кг
            </strong>
            <span className="lab-effective-sub">
              {draft.nibsPriceIsWholeBean && evaluation.baseFractionId === 'purple_nibs'
                ? `÷ ${(1 - settings.winnow_loss_pct / 100).toFixed(3)} (−${settings.winnow_loss_pct}% веяние)`
                : 'прямой ввод без потерь'}
            </span>
          </div>
        </div>
      </section>

      {/* 6. Sensory Profile of Incoming Nibs */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">06 // СЕНСОРНЫЙ ПРОФИЛЬ ЭТОЙ ПАРТИИ КРУПКИ</div>
        <p className="lab-hint" style={{ marginTop: 0, marginBottom: '12px' }}>
          Оцените пробу крупки от 1 до 5 - калькулятор автоматически скорректирует окна соли,
          гибискуса, ванили, гуаюсы и моринги на вкладке «Рецепт».
        </p>

        <div className="lab-sensory-list">
          {SENSORY_SCALES.map((scale) => {
            const currentVal = draft.nibsSensory[scale.key];
            return (
              <div key={scale.key} className="lab-sensory-block">
                <div className="lab-label-row">
                  <span className="lab-sensory-title">{scale.labelRu}</span>
                  <span className="lab-badge-val mono">{currentVal} / 5</span>
                </div>
                <div className="lab-scale-btns" role="radiogroup" aria-label={scale.labelRu}>
                  {([1, 2, 3, 4, 5] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={currentVal === v}
                      className={`lab-scale-btn mono ${currentVal === v ? 'is-active' : ''}`}
                      onClick={() => handleSensoryChange(scale.key, v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="lab-scale-ends mono">
                  <span>{scale.lowRu}</span>
                  <span>{scale.highRu}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <button type="button" className="lab-cta-primary" onClick={onGoToRecipe}>
        Перейти к конструктору рецепта →
      </button>
    </div>
  );
}
