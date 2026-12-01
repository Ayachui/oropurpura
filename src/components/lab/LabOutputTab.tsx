import { useState } from 'react';
import type { LabDraftInput, LabEvaluation, LabSettings } from '../../types/lab';
import { LOT_CATEGORIES } from '../../utils/lotCategories';
import { copyOrderText } from '../../utils/whatsapp';

interface LabOutputTabProps {
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  settings: LabSettings;
  textOverrides: {
    tastingNotesEs?: string;
    tastingNotesEn?: string;
    descriptionEs?: string;
    descriptionEn?: string;
  };
  saving: boolean;
  onChangeD2cPrice: (price: number) => void;
  onChangeTextOverrides: (patch: {
    tastingNotesEs?: string;
    tastingNotesEn?: string;
    descriptionEs?: string;
    descriptionEn?: string;
  }) => void;
  onResetTextOverrides: () => void;
  onSaveRecipe: () => Promise<void>;
  onStartProduction: () => Promise<void>;
  onExportToSection01: () => Promise<void>;
}

export function LabOutputTab({
  draft,
  evaluation,
  settings,
  textOverrides,
  saving,
  onChangeD2cPrice,
  onChangeTextOverrides,
  onResetTextOverrides,
  onSaveRecipe,
  onStartProduction,
  onExportToSection01,
}: LabOutputTabProps) {
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [priceDraft, setPriceDraft] = useState<string | null>(null);

  const { economics, nutritionPer100g, nutritionPer20g, texts } = evaluation;
  const rarityMeta = LOT_CATEGORIES[draft.rarityTier];
  const priceRarityMeta = LOT_CATEGORIES[economics.priceDerivedRarity];

  const tastingEs = textOverrides.tastingNotesEs ?? texts.tastingNotesEs;
  const tastingEn = textOverrides.tastingNotesEn ?? texts.tastingNotesEn;
  const descEs = textOverrides.descriptionEs ?? texts.descriptionEs;
  const descEn = textOverrides.descriptionEn ?? texts.descriptionEn;

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyOrderText(value);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev));
      }, 2200);
    }
  };

  return (
    <div className="lab-stack">
      {/* Compliance Lock Banner if privateLabOnly */}
      {evaluation.hasPrivateLabOnly && (
        <div className="lab-compliance-block" role="alert">
          <div className="lab-compliance-head mono">⛔ БЛОКИРОВКА КОМПЛАЕНСА · PRIVATE R&amp;D</div>
          <p>
            Рецепт содержит приватный R&amp;D-компонент ({evaluation.privateIngredientNamesRu.join(', ')})
            и <strong>не может быть опубликован на публичной витрине `/bloques`</strong>. Сохраните его
            в закрытый журнал Lab.
          </p>
        </div>
      )}

      {/* 1. Clean Label Ingredients List ES / EN */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">
          01 // СОСТАВ ПО УБЫВАНИЮ МАССЫ (ПРАВИЛО ЧИСТОЙ ЭТИКЕТКИ 2.0)
        </div>
        <h2 className="lab-card-h2">Чистая этикетка (ES / EN)</h2>

        <div className="lab-copy-block">
          <div className="lab-copy-head">
            <span className="mono lab-lang-tag">ESPAÑOL (ES)</span>
            <button
              type="button"
              className="lab-copy-btn mono"
              onClick={() => void handleCopy('ing-es', texts.ingredientsEs)}
            >
              {copiedKey === 'ing-es' ? '✓ Скопировано' : 'Копировать ES'}
            </button>
          </div>
          <p className="lab-copy-text">{texts.ingredientsEs}</p>
        </div>

        <div className="lab-copy-block">
          <div className="lab-copy-head">
            <span className="mono lab-lang-tag">ENGLISH (EN)</span>
            <button
              type="button"
              className="lab-copy-btn mono"
              onClick={() => void handleCopy('ing-en', texts.ingredientsEn)}
            >
              {copiedKey === 'ing-en' ? '✓ Скопировано' : 'Копировать EN'}
            </button>
          </div>
          <p className="lab-copy-text">{texts.ingredientsEn}</p>
        </div>

        <div className="lab-tags-row">
          {texts.ingredientTags.map((tag) => (
            <span key={tag} className="lab-tag-pill mono">
              {tag}
            </span>
          ))}
        </div>
      </section>

      {/* 2. Nutrition Table (100g & 20g) */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">02 // INFORMACIÓN NUTRICIONAL</div>
        <h2 className="lab-card-h2">Расчётное КБЖУ матрицы</h2>

        <div className="lab-nut-table-wrap">
          <table className="lab-nut-table mono">
            <thead>
              <tr>
                <th>Показатель</th>
                <th>На 100 г</th>
                <th>Порция 20 г</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Калорийность</td>
                <td>{nutritionPer100g.kcal} kcal</td>
                <td>{nutritionPer20g.kcal} kcal</td>
              </tr>
              <tr>
                <td>Жиры (в т.ч. насыщ.)</td>
                <td>
                  {nutritionPer100g.fat} g ({nutritionPer100g.satFat} g)
                </td>
                <td>
                  {nutritionPer20g.fat} g ({nutritionPer20g.satFat} g)
                </td>
              </tr>
              <tr>
                <td>Углеводы (в т.ч. сахара)</td>
                <td>
                  {nutritionPer100g.carbs} g ({nutritionPer100g.sugars} g)
                </td>
                <td>
                  {nutritionPer20g.carbs} g ({nutritionPer20g.sugars} g)
                </td>
              </tr>
              <tr>
                <td>Пищевые волокна</td>
                <td>{nutritionPer100g.fiber} g</td>
                <td>{nutritionPer20g.fiber} g</td>
              </tr>
              <tr>
                <td>Белки</td>
                <td>{nutritionPer100g.protein} g</td>
                <td>{nutritionPer20g.protein} g</td>
              </tr>
              <tr>
                <td>Натрий</td>
                <td>{nutritionPer100g.sodiumMg} mg</td>
                <td>{nutritionPer20g.sodiumMg} mg</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="lab-hint" style={{ marginBottom: 0 }}>
          Расчётные значения матрицы (очищенное ядро без веллы, 0% добавленного масла). Порция 20 г
          ≈ 2 ст. л. стружки.
        </p>
      </section>

      {/* 3. COGS & D2C / B2B Pricing v2.1 */}
      <section className="lab-card">
        <div className="lab-card-eyebrow mono">03 // ЭКОНОМИКА ПАРТИИ (COGS) И ЦЕНООБРАЗОВАНИЕ 2.1</div>
        <h2 className="lab-card-h2">Себестоимость, D2C и B2B (−40%)</h2>

        <div className="lab-cogs-breakdown mono">
          <div className="lab-cogs-row">
            <span>
              Очищенная крупка ({evaluation.nibsMassG.toFixed(0)} г × $
              {economics.nibsEffectivePricePerKgUsd.toFixed(2)}/кг)
            </span>
            <strong>${economics.nibsCostBatchUsd.toFixed(2)}</strong>
          </div>
          <div className="lab-cogs-row">
            <span>Панела, соль и ботанические добавки</span>
            <strong>${economics.additivesCostBatchUsd.toFixed(2)}</strong>
          </div>
          <div className="lab-cogs-row">
            <span>Сырьё на 1.00 кг пасты</span>
            <strong>${economics.rawCostPerKgUsd.toFixed(2)}/кг</strong>
          </div>
          <div className="lab-cogs-row">
            <span>Техпотери формовки (+{settings.process_loss_pct}%)</span>
            <strong>${economics.processLossPerKgUsd.toFixed(2)}/кг</strong>
          </div>
          <div className="lab-cogs-row">
            <span>Энергия и амортизация цеха</span>
            <strong>${economics.energyPerKgUsd.toFixed(2)}/кг</strong>
          </div>
          <div className="lab-cogs-row">
            <span>Упаковка (вакуум + фольга + Epson C6500)</span>
            <strong>${economics.packagingPerKgUsd.toFixed(2)}/кг</strong>
          </div>
          <div className="lab-cogs-row is-total">
            <span>ИТОГО COGS (1.00 КГ / ПАРТИЯ {evaluation.totalMassKg.toFixed(2)} КГ)</span>
            <strong>
              ${economics.cogsPerKgUsd.toFixed(2)}/кг · ${economics.cogsBatchUsd.toFixed(2)}
            </strong>
          </div>
        </div>

        <div className="lab-pricing-editor">
          <div className="lab-field" style={{ marginBottom: 0 }}>
            <label htmlFor="lab-d2c-price" className="lab-label mono">
              Рекомендованная цена D2C (`pricePerKgUsd`, USD/кг)
            </label>
            <input
              id="lab-d2c-price"
              type="number"
              inputMode="decimal"
              min={10}
              step={5}
              className="lab-input mono"
              value={priceDraft ?? String(draft.targetD2cPricePerKgUsd)}
              onFocus={() => setPriceDraft(String(draft.targetD2cPricePerKgUsd))}
              onChange={(e) => {
                setPriceDraft(e.target.value);
                const v = Number.parseFloat(e.target.value);
                if (Number.isFinite(v) && v > 0) onChangeD2cPrice(v);
              }}
              onBlur={() => setPriceDraft(null)}
            />
          </div>

          <div className="lab-rarity-sync mono">
            <span
              className="lab-rarity-pill-inline"
              style={{ background: priceRarityMeta.gradient, color: priceRarityMeta.textOnGradient }}
            >
              {priceRarityMeta.stars} {priceRarityMeta.name.es} ({priceRarityMeta.priceRangeLabel})
            </span>
            {economics.priceDerivedRarity !== draft.rarityTier && (
              <span className="lab-hint" style={{ margin: 0 }}>
                В паспорте крупки выбрано: {rarityMeta.stars} {rarityMeta.name.es}
              </span>
            )}
          </div>
        </div>

        <div className="lab-margin-grid mono">
          <div className="lab-margin-card">
            <span>D2C ВАЛОВАЯ МАРЖА</span>
            <strong className="is-emerald">
              ${economics.d2cMarginPerKgUsd.toFixed(2)}/кг ({economics.d2cMarginPct}%)
            </strong>
            <small>
              Выручка партии: ${economics.estimatedBatchRevenueD2cUsd.toFixed(2)} (~
              {economics.estimatedBlocksCount} блоков по 500 г)
            </small>
          </div>
          <div className="lab-margin-card">
            <span>B2B (−40% ОТ D2C, ОТ 3 КГ/МЕС)</span>
            <strong className="is-purple">
              ${economics.b2bPricePerKgUsd.toFixed(2)}/кг · маржа {economics.b2bMarginPct}%
            </strong>
            <small>
              Прибыль B2B: ${economics.b2bMarginPerKgUsd.toFixed(2)}/кг · партия $
              {economics.estimatedBatchRevenueB2bUsd.toFixed(2)}
            </small>
          </div>
        </div>
      </section>

      {/* 4. Storefront & WhatsApp Texts ES/EN */}
      <section className="lab-card">
        <div className="lab-label-row">
          <div>
            <div className="lab-card-eyebrow mono">
              04 // АВТОГЕНЕРАТОР ТЕКСТОВ ЛОТА (TONE OF VOICE 2.0/2.1)
            </div>
            <h2 className="lab-card-h2">Ноты, профиль и витрина (ES / EN)</h2>
          </div>
          <button type="button" className="lab-link-btn mono" onClick={onResetTextOverrides}>
            ↻ Сбросить автотекст
          </button>
        </div>

        <div className="lab-field" style={{ marginTop: '12px' }}>
          <div className="lab-copy-head">
            <label htmlFor="lab-notes-es" className="lab-label mono">
              Notas de cata (ES)
            </label>
            <button
              type="button"
              className="lab-copy-btn mono"
              onClick={() => void handleCopy('notes-es', tastingEs)}
            >
              {copiedKey === 'notes-es' ? '✓' : 'Копировать'}
            </button>
          </div>
          <textarea
            id="lab-notes-es"
            rows={2}
            className="lab-input"
            value={tastingEs}
            onChange={(e) => onChangeTextOverrides({ tastingNotesEs: e.target.value })}
          />
        </div>

        <div className="lab-field">
          <div className="lab-copy-head">
            <label htmlFor="lab-notes-en" className="lab-label mono">
              Tasting notes (EN)
            </label>
            <button
              type="button"
              className="lab-copy-btn mono"
              onClick={() => void handleCopy('notes-en', tastingEn)}
            >
              {copiedKey === 'notes-en' ? '✓' : 'Копировать'}
            </button>
          </div>
          <textarea
            id="lab-notes-en"
            rows={2}
            className="lab-input"
            value={tastingEn}
            onChange={(e) => onChangeTextOverrides({ tastingNotesEn: e.target.value })}
          />
        </div>

        <div className="lab-subbox">
          <div className="lab-card-eyebrow mono">ПРОФИЛЬ ДЕЙСТВИЯ (БЕЗ МЕД. ОБЕЩАНИЙ)</div>
          <p className="lab-copy-text" style={{ marginBottom: '6px' }}>
            <strong className="mono">ES:</strong> {texts.functionalProfileEs}
          </p>
          <p className="lab-copy-text" style={{ marginBottom: 0 }}>
            <strong className="mono">EN:</strong> {texts.functionalProfileEn}
          </p>
        </div>

        <div className="lab-field" style={{ marginTop: '12px' }}>
          <div className="lab-copy-head">
            <label htmlFor="lab-desc-es" className="lab-label mono">
              Описание для витрины /bloques и WhatsApp (ES)
            </label>
            <button
              type="button"
              className="lab-copy-btn mono"
              onClick={() => void handleCopy('desc-es', descEs)}
            >
              {copiedKey === 'desc-es' ? '✓ Скопировано' : 'Копировать ES'}
            </button>
          </div>
          <textarea
            id="lab-desc-es"
            rows={3}
            className="lab-input"
            value={descEs}
            onChange={(e) => onChangeTextOverrides({ descriptionEs: e.target.value })}
          />
        </div>

        <div className="lab-field" style={{ marginBottom: 0 }}>
          <div className="lab-copy-head">
            <label htmlFor="lab-desc-en" className="lab-label mono">
              Storefront &amp; WhatsApp description (EN)
            </label>
            <button
              type="button"
              className="lab-copy-btn mono"
              onClick={() => void handleCopy('desc-en', descEn)}
            >
              {copiedKey === 'desc-en' ? '✓ Скопировано' : 'Копировать EN'}
            </button>
          </div>
          <textarea
            id="lab-desc-en"
            rows={3}
            className="lab-input"
            value={descEn}
            onChange={(e) => onChangeTextOverrides({ descriptionEn: e.target.value })}
          />
        </div>
      </section>

      {/* 5. Final Action CTAs */}
      <div className="lab-final-ctas">
        <button
          type="button"
          className="lab-btn-secondary"
          disabled={saving}
          onClick={() => void onSaveRecipe()}
        >
          {saving ? 'Сохраняю в облачную БД...' : '💾 Сохранить рецепт в журнал Lab'}
        </button>

        <button
          type="button"
          className="lab-cta-emerald"
          disabled={saving}
          onClick={() => void onStartProduction()}
        >
          ▶ Запустить Режим цеха (Варить партию)
        </button>

        <button
          type="button"
          className="lab-cta-primary"
          disabled={saving || evaluation.hasPrivateLabOnly}
          onClick={() => void onExportToSection01()}
        >
          {evaluation.hasPrivateLabOnly
            ? '⛔ Экспорт в Секцию 01 заблокирован (privateLabOnly)'
            : '🏭 Создать лот в Секции 01 (/admin) →'}
        </button>
      </div>
    </div>
  );
}
