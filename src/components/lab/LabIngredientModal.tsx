import { useState } from 'react';
import type {
  LabAdditionStage,
  LabIngredient,
  LabIngredientCategory,
  LabNutrition,
  LabTasteWeights,
  LabUnitMode,
} from '../../types/lab';
import { CUSTOM_NUTRITION_PRESETS } from '../../lib/seedIngredients';

interface LabIngredientModalProps {
  initial?: LabIngredient | null;
  busy?: boolean;
  onSave: (
    payload: Omit<LabIngredient, 'id' | 'is_system' | 'created_at' | 'updated_at'>,
    existing?: LabIngredient,
  ) => Promise<void>;
  onClose: () => void;
}

type NutritionPresetKey = keyof typeof CUSTOM_NUTRITION_PRESETS;

export function LabIngredientModal({
  initial,
  busy = false,
  onSave,
  onClose,
}: LabIngredientModalProps) {
  const isSystem = Boolean(initial?.is_system);

  const [nameRu, setNameRu] = useState(initial?.name_ru ?? '');
  const [nameEs, setNameEs] = useState(initial?.name_es ?? '');
  const [nameEn, setNameEn] = useState(initial?.name_en ?? '');
  const [roleRu, setRoleRu] = useState(initial?.role_ru ?? '');
  const [category, setCategory] = useState<LabIngredientCategory>(
    initial?.category ?? 'custom',
  );
  const [unitMode, setUnitMode] = useState<LabUnitMode>(initial?.unit_mode ?? 'grams');
  const [dropsPerGram, setDropsPerGram] = useState<string>(
    String(initial?.drops_per_gram ?? 50),
  );
  const [stage, setStage] = useState<LabAdditionStage>(
    initial?.addition_stage ?? 'aroma_45',
  );
  const [priceUsd, setPriceUsd] = useState<string>(
    String(initial?.price_per_kg_usd ?? 25),
  );
  const [hardMaxPct, setHardMaxPct] = useState<string>(
    String(initial?.limits.hardMaxPct ?? 2.0),
  );
  const [optMinPct, setOptMinPct] = useState<string>(
    String(initial?.limits.optMinPct ?? 0.3),
  );
  const [optMaxPct, setOptMaxPct] = useState<string>(
    String(initial?.limits.optMaxPct ?? 1.0),
  );
  const [privateLabOnly, setPrivateLabOnly] = useState<boolean>(
    initial?.private_lab_only ?? false,
  );
  const [taste, setTaste] = useState<LabTasteWeights>(
    initial?.taste_weights ?? { bitter: 0, sweet: 0, acid: 0, spice: 2 },
  );
  const [presetKey, setPresetKey] = useState<NutritionPresetKey>('spice_herb');
  const [showManualNut, setShowManualNut] = useState<boolean>(Boolean(initial));
  const [nutrition, setNutrition] = useState<LabNutrition>(
    initial?.nutrition_per_100g ?? { ...CUSTOM_NUTRITION_PRESETS.spice_herb },
  );
  const [errorMsg, setErrorMsg] = useState('');

  const applyNutritionPreset = (key: NutritionPresetKey) => {
    setPresetKey(key);
    setNutrition({ ...CUSTOM_NUTRITION_PRESETS[key] });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedPrice = Number.parseFloat(priceUsd.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setErrorMsg('Укажите корректную цену USD/кг.');
      return;
    }

    if (!isSystem && (!nameRu.trim() || !nameEs.trim() || !nameEn.trim())) {
      setErrorMsg('Заполните названия на RU, ES и EN (для чистой этикетки).');
      return;
    }

    const parsedHard = Math.max(0.01, Number.parseFloat(hardMaxPct.replace(',', '.')) || 2.0);
    const parsedOptMax = Math.min(
      parsedHard,
      Math.max(0.005, Number.parseFloat(optMaxPct.replace(',', '.')) || parsedHard * 0.6),
    );
    const parsedOptMin = Math.min(
      parsedOptMax,
      Math.max(0, Number.parseFloat(optMinPct.replace(',', '.')) || parsedOptMax * 0.4),
    );

    const parsedDrops =
      unitMode === 'drops'
        ? Math.max(1, Number.parseFloat(dropsPerGram.replace(',', '.')) || 50)
        : null;

    await onSave(
      {
        private_lab_only: isSystem ? Boolean(initial?.private_lab_only) : privateLabOnly,
        name_ru: isSystem ? initial!.name_ru : nameRu.trim(),
        name_es: isSystem ? initial!.name_es : nameEs.trim(),
        name_en: isSystem ? initial!.name_en : nameEn.trim(),
        role_ru: isSystem ? initial?.role_ru : roleRu.trim() || undefined,
        category: isSystem ? initial!.category : category === 'base' ? 'custom' : category,
        unit_mode: isSystem ? initial!.unit_mode : unitMode,
        drops_per_gram: parsedDrops,
        addition_stage: isSystem ? initial!.addition_stage : stage,
        price_per_kg_usd: Math.round(parsedPrice * 100) / 100,
        nutrition_per_100g: isSystem ? initial!.nutrition_per_100g : nutrition,
        limits: isSystem
          ? initial!.limits
          : { optMinPct: parsedOptMin, optMaxPct: parsedOptMax, hardMaxPct: parsedHard },
        taste_weights: isSystem ? initial!.taste_weights : taste,
        synergy_tags: isSystem ? initial!.synergy_tags : [],
      },
      initial ?? undefined,
    );
  };

  return (
    <div
      className="lab-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={initial ? 'Редактировать ингредиент' : 'Новый ингредиент'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lab-sheet">
        <div className="lab-sheet-head">
          <div>
            <span className="lab-card-eyebrow mono">
              {isSystem
                ? 'СИСТЕМНЫЙ ИНГРЕДИЕНТ · ЦЕНА USD/КГ'
                : initial
                  ? 'РЕДАКТИРОВАНИЕ ИНГРЕДИЕНТА'
                  : 'НОВЫЙ ИНГРЕДИЕНТ В ОБЛАЧНУЮ БД'}
            </span>
            <h3 className="lab-sheet-title">
              {isSystem ? initial!.name_ru : initial ? initial.name_ru : 'Создать ингредиент'}
            </h3>
          </div>
          <button
            type="button"
            className="lab-icon-close mono"
            aria-label="Закрыть"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form className="lab-sheet-body" onSubmit={(e) => void handleSubmit(e)}>
          {isSystem ? (
            <div className="lab-field">
              <p className="lab-hint" style={{ marginTop: 0 }}>
                У системных ингредиентов стандарта ORO PÚRPURA 2.1 можно обновлять закупочную цену
                USD/кг в Саморе{initial?.unit_mode === 'drops' ? ' и калибровку пипетки (кап/г)' : ''}.
              </p>
              <label htmlFor="ing-sys-price" className="lab-label mono">
                Цена в Саморе (USD / кг)
              </label>
              <input
                id="ing-sys-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                className="lab-input mono"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                required
              />
              {initial?.unit_mode === 'drops' && (
                <div className="lab-field" style={{ marginTop: '12px' }}>
                  <label htmlFor="ing-sys-drops" className="lab-label mono">
                    Калибровка пипетки (капель на 1 г)
                  </label>
                  <input
                    id="ing-sys-drops"
                    type="number"
                    inputMode="numeric"
                    step="1"
                    min="1"
                    className="lab-input mono"
                    value={dropsPerGram}
                    onChange={(e) => setDropsPerGram(e.target.value)}
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="lab-field">
                <label htmlFor="ing-name-ru" className="lab-label mono">
                  Название в цехе (RU) *
                </label>
                <input
                  id="ing-name-ru"
                  type="text"
                  className="lab-input"
                  placeholder="Например: Цедра апельсина сушёная"
                  value={nameRu}
                  onChange={(e) => setNameRu(e.target.value)}
                  required
                />
              </div>

              <div className="lab-two-col">
                <div className="lab-field">
                  <label htmlFor="ing-name-es" className="lab-label mono">
                    Для этикетки (ES) *
                  </label>
                  <input
                    id="ing-name-es"
                    type="text"
                    className="lab-input"
                    placeholder="cáscara de naranja orgánica"
                    value={nameEs}
                    onChange={(e) => setNameEs(e.target.value)}
                    required
                  />
                </div>
                <div className="lab-field">
                  <label htmlFor="ing-name-en" className="lab-label mono">
                    Для этикетки (EN) *
                  </label>
                  <input
                    id="ing-name-en"
                    type="text"
                    className="lab-input"
                    placeholder="organic orange zest"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="lab-field">
                <label htmlFor="ing-role-ru" className="lab-label mono">
                  Роль / заметка (опционально)
                </label>
                <input
                  id="ing-role-ru"
                  type="text"
                  className="lab-input"
                  placeholder="Цитрусовая свежесть и эфирные масла"
                  value={roleRu}
                  onChange={(e) => setRoleRu(e.target.value)}
                />
              </div>

              <div className="lab-two-col">
                <div className="lab-field">
                  <label htmlFor="ing-cat" className="lab-label mono">
                    Категория
                  </label>
                  <select
                    id="ing-cat"
                    className="lab-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as LabIngredientCategory)}
                  >
                    <option value="custom">Мои ингредиенты</option>
                    <option value="balance">Балансировка базы</option>
                    <option value="botanical">Амазонская ботаника</option>
                    <option value="experimental">Эксперимент R&amp;D</option>
                  </select>
                </div>

                <div className="lab-field">
                  <label htmlFor="ing-price" className="lab-label mono">
                    Цена (USD / кг) *
                  </label>
                  <input
                    id="ing-price"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    className="lab-input mono"
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="lab-two-col">
                <div className="lab-field">
                  <label htmlFor="ing-stage" className="lab-label mono">
                    Температура / этап ввода *
                  </label>
                  <select
                    id="ing-stage"
                    className="lab-input"
                    value={stage}
                    onChange={(e) => setStage(e.target.value as LabAdditionStage)}
                  >
                    <option value="aroma_45">43–45 °C обычная (ароматизация)</option>
                    <option value="grind">В помол с панелой</option>
                    <option value="thermo_36">36–37 °C термолабильная</option>
                  </select>
                </div>

                <div className="lab-field">
                  <label htmlFor="ing-unit" className="lab-label mono">
                    Единица ввода
                  </label>
                  <select
                    id="ing-unit"
                    className="lab-input"
                    value={unitMode}
                    onChange={(e) => setUnitMode(e.target.value as LabUnitMode)}
                  >
                    <option value="grams">Граммы (г)</option>
                    <option value="drops">Капли (пипетка)</option>
                  </select>
                </div>
              </div>

              {unitMode === 'drops' && (
                <div className="lab-field">
                  <label htmlFor="ing-drops-g" className="lab-label mono">
                    Капель на 1 г
                  </label>
                  <input
                    id="ing-drops-g"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    className="lab-input mono"
                    value={dropsPerGram}
                    onChange={(e) => setDropsPerGram(e.target.value)}
                  />
                </div>
              )}

              <div className="lab-three-col">
                <div className="lab-field">
                  <label htmlFor="ing-opt-min" className="lab-label mono">
                    Оптим. от (%)
                  </label>
                  <input
                    id="ing-opt-min"
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    min="0"
                    className="lab-input mono"
                    value={optMinPct}
                    onChange={(e) => setOptMinPct(e.target.value)}
                  />
                </div>
                <div className="lab-field">
                  <label htmlFor="ing-opt-max" className="lab-label mono">
                    Оптим. до (%)
                  </label>
                  <input
                    id="ing-opt-max"
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    min="0"
                    className="lab-input mono"
                    value={optMaxPct}
                    onChange={(e) => setOptMaxPct(e.target.value)}
                  />
                </div>
                <div className="lab-field">
                  <label htmlFor="ing-hard-max" className="lab-label mono">
                    Максимум (%) *
                  </label>
                  <input
                    id="ing-hard-max"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="0.01"
                    className="lab-input mono"
                    value={hardMaxPct}
                    onChange={(e) => setHardMaxPct(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Simple 0-5 taste sliders */}
              <div className="lab-subbox">
                <div className="lab-card-eyebrow mono">ВЛИЯНИЕ НА ПРОФИЛЬ ВКУСА (0–5)</div>
                {(
                  [
                    ['bitter', 'Горечь'],
                    ['sweet', 'Сладость'],
                    ['acid', 'Кислотность'],
                    ['spice', 'Пряность / Аромат'],
                  ] as const
                ).map(([k, label]) => (
                  <div key={k} className="lab-taste-row">
                    <span className="lab-taste-label">{label}</span>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={1}
                      className="lab-slider"
                      value={taste[k]}
                      onChange={(e) => setTaste((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                    />
                    <span className="lab-badge-val mono">{taste[k]}</span>
                  </div>
                ))}
              </div>

              {/* Optional nutrition preset or manual override */}
              <div className="lab-subbox">
                <div className="lab-label-row">
                  <span className="lab-card-eyebrow mono" style={{ marginBottom: 0 }}>
                    КБЖУ НА 100 Г (ПРЕСЕТ ИЛИ ВРУЧНУЮ)
                  </span>
                  <button
                    type="button"
                    className="lab-link-btn mono"
                    onClick={() => setShowManualNut((prev) => !prev)}
                  >
                    {showManualNut ? 'Скрыть поля' : 'Изменить вручную'}
                  </button>
                </div>

                <div className="lab-preset-pills">
                  {(
                    [
                      ['spice_herb', 'Пряность / трава'],
                      ['berry_fruit', 'Ягода / фрукт'],
                      ['sweetener', 'Подсластитель'],
                      ['oil_resin', 'Смола / экстракт'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      className={`lab-chip-btn mono ${presetKey === k ? 'is-active' : ''}`}
                      onClick={() => applyNutritionPreset(k)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {showManualNut && (
                  <div className="lab-nut-grid">
                    {(
                      [
                        ['kcal', 'Ккал'],
                        ['protein', 'Белки (г)'],
                        ['fat', 'Жиры (г)'],
                        ['satFat', 'Нас. жиры (г)'],
                        ['carbs', 'Углеводы (г)'],
                        ['sugars', 'Сахара (г)'],
                        ['fiber', 'Клетч. (г)'],
                        ['sodiumMg', 'Натрий (мг)'],
                      ] as const
                    ).map(([key, lbl]) => (
                      <div key={key} className="lab-field" style={{ marginBottom: 0 }}>
                        <label className="lab-label mono">{lbl}</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          min="0"
                          className="lab-input mono"
                          value={String(nutrition[key])}
                          onChange={(e) =>
                            setNutrition((prev) => ({
                              ...prev,
                              [key]: Math.max(0, Number.parseFloat(e.target.value) || 0),
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="lab-checkbox-card">
                <input
                  type="checkbox"
                  checked={privateLabOnly}
                  onChange={(e) => setPrivateLabOnly(e.target.checked)}
                />
                <span>
                  <strong>Только закрытый R&amp;D (`privateLabOnly`)</strong>
                  <small>
                    Блокирует публичную выгрузку рецепта с этим компонентом в Секцию 01 и на витрину
                    /bloques.
                  </small>
                </span>
              </label>
            </>
          )}

          {errorMsg && <p className="lab-error-box mono">{errorMsg}</p>}

          <div className="lab-sheet-footer">
            <button type="button" className="lab-btn-secondary" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="lab-cta-primary" disabled={busy}>
              {busy ? 'Сохраняю...' : 'Сохранить ингредиент'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
