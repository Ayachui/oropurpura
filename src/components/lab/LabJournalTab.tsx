import { useMemo, useState } from 'react';
import type { LotCategoryId } from '../../types/inventory';
import type {
  LabIngredient,
  LabRecipe,
  LabRecipeStatus,
  LabSettings,
} from '../../types/lab';
import { LOT_CATEGORIES, LOT_CATEGORY_ORDER } from '../../utils/lotCategories';

interface LabJournalTabProps {
  recipes: LabRecipe[];
  ingredients: LabIngredient[];
  settings: LabSettings;
  activeRecipeId?: string;
  busy: boolean;
  onOpenRecipe: (recipe: LabRecipe) => void;
  onDuplicateRecipe: (recipe: LabRecipe) => Promise<void>;
  onBrewRecipe: (recipe: LabRecipe) => Promise<void>;
  onDeleteRecipe: (recipeId: string) => Promise<void>;
  onCreateNewDraft: () => void;
  onOpenCreateIngredient: () => void;
  onOpenEditIngredient: (ing: LabIngredient) => void;
  onDeleteIngredient: (id: string) => Promise<void>;
  onSaveSettings: (patch: Partial<LabSettings>) => Promise<void>;
}

const STATUS_META: Record<LabRecipeStatus, { labelRu: string; cls: string }> = {
  draft: { labelRu: 'Черновик', cls: 'is-draft' },
  in_production: { labelRu: 'В цехе', cls: 'is-prod' },
  brewed: { labelRu: 'Сварено', cls: 'is-brewed' },
  linked_to_lot: { labelRu: 'Привязано к лоту', cls: 'is-linked' },
};

export function LabJournalTab({
  recipes,
  ingredients,
  settings,
  activeRecipeId,
  busy,
  onOpenRecipe,
  onDuplicateRecipe,
  onBrewRecipe,
  onDeleteRecipe,
  onCreateNewDraft,
  onOpenCreateIngredient,
  onOpenEditIngredient,
  onDeleteIngredient,
  onSaveSettings,
}: LabJournalTabProps) {
  const [subTab, setSubTab] = useState<'recipes' | 'database'>('recipes');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LabRecipeStatus | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<LotCategoryId | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string>('');

  // Workshop settings draft
  const [winnowPct, setWinnowPct] = useState(String(settings.winnow_loss_pct));
  const [processLossPct, setProcessLossPct] = useState(String(settings.process_loss_pct));
  const [energyUsd, setEnergyUsd] = useState(String(settings.energy_overhead_per_kg_usd));
  const [packUsd, setPackUsd] = useState(String(settings.packaging_label_per_kg_usd));
  const [copaibaDrops, setCopaibaDrops] = useState(String(settings.copaiba_drops_per_gram));
  const [millCapG, setMillCapG] = useState(String(settings.mill_capacity_g));
  const [settingsSaved, setSettingsSaved] = useState(false);

  const ingNameMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i.name_ru.toLowerCase()])),
    [ingredients],
  );

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (rarityFilter !== 'all' && r.rarity_tier !== rarityFilter) return false;
      if (!q) return true;
      if (r.name.toLowerCase().includes(q)) return true;
      if (r.linked_lot_id && r.linked_lot_id.toLowerCase().includes(q)) return true;
      return r.items.some((item) => {
        const nm = ingNameMap.get(item.ingredientId) || item.ingredientId;
        return nm.includes(q);
      });
    });
  }, [recipes, statusFilter, rarityFilter, search, ingNameMap]);

  const handleSaveWorkshopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      winnow_loss_pct: Math.max(0, Number.parseFloat(winnowPct) || 13.5),
      process_loss_pct: Math.max(0, Number.parseFloat(processLossPct) || 2.0),
      energy_overhead_per_kg_usd: Math.max(0, Number.parseFloat(energyUsd) || 1.16),
      packaging_label_per_kg_usd: Math.max(0, Number.parseFloat(packUsd) || 1.15),
      copaiba_drops_per_gram: Math.max(1, Math.round(Number.parseFloat(copaibaDrops) || 50)),
      mill_capacity_g: Math.max(200, Math.round(Number.parseFloat(millCapG) || 7000)),
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2600);
  };

  return (
    <div className="lab-stack">
      {/* Sub-tab Switcher */}
      <div className="lab-segmented" role="tablist" aria-label="Разделы журнала">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'recipes'}
          className={`lab-seg-btn ${subTab === 'recipes' ? 'is-active' : ''}`}
          onClick={() => setSubTab('recipes')}
        >
          Журнал рецептов ({recipes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'database'}
          className={`lab-seg-btn ${subTab === 'database' ? 'is-active' : ''}`}
          onClick={() => setSubTab('database')}
        >
          Ингредиенты и цех ({ingredients.length})
        </button>
      </div>

      {subTab === 'recipes' ? (
        <>
          <section className="lab-card">
            <div className="lab-label-row" style={{ marginBottom: '12px' }}>
              <div>
                <div className="lab-card-eyebrow mono">ОБЛАЧНЫЙ ЖУРНАЛ ПАРТИЙ</div>
                <h2 className="lab-card-h2">Сохранённые рецепты</h2>
              </div>
              <button
                type="button"
                className="lab-btn-secondary mono"
                onClick={onCreateNewDraft}
              >
                + Новый рецепт
              </button>
            </div>

            <div className="lab-journal-filters">
              <input
                type="search"
                className="lab-input"
                placeholder="Поиск по названию, ингредиенту или лоту..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="lab-two-col">
                <select
                  aria-label="Фильтр по статусу"
                  className="lab-input mono"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as LabRecipeStatus | 'all')}
                >
                  <option value="all">Все статусы</option>
                  <option value="draft">Черновик</option>
                  <option value="in_production">В цехе</option>
                  <option value="brewed">Сварено</option>
                  <option value="linked_to_lot">Привязано к лоту</option>
                </select>

                <select
                  aria-label="Фильтр по редкости"
                  className="lab-input mono"
                  value={rarityFilter}
                  onChange={(e) => setRarityFilter(e.target.value as LotCategoryId | 'all')}
                >
                  <option value="all">Вся редкость</option>
                  {LOT_CATEGORY_ORDER.map((cid) => (
                    <option key={cid} value={cid}>
                      {LOT_CATEGORIES[cid].stars} {LOT_CATEGORIES[cid].name.es}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {filteredRecipes.length === 0 ? (
            <div className="lab-empty-box">
              <p className="lab-empty-title">В журнале пока нет рецептов по этому фильтру</p>
              <p className="lab-hint" style={{ marginBottom: 0 }}>
                Соберите формулу на вкладках «Сырьё» и «Рецепт» и нажмите «Сохранить рецепт в журнал Lab».
              </p>
            </div>
          ) : (
            <div className="lab-recipe-cards">
              {filteredRecipes.map((rec) => {
                const cat = LOT_CATEGORIES[rec.rarity_tier] ?? LOT_CATEGORIES.clasico;
                const statusInfo = STATUS_META[rec.status] ?? STATUS_META.draft;
                const isCurrent = rec.id === activeRecipeId;
                const snap = rec.computed_snapshot;
                const dateStr = new Date(rec.updated_at || rec.created_at).toLocaleDateString(
                  'ru-RU',
                  { day: '2-digit', month: '2-digit', year: '2-digit' },
                );

                return (
                  <article
                    key={rec.id}
                    className={`lab-journal-card ${isCurrent ? 'is-current' : ''}`}
                  >
                    <div className="lab-journal-top">
                      <div className="lab-journal-badges mono">
                        <span
                          className="lab-rarity-pill-inline"
                          style={{ background: cat.gradient, color: cat.textOnGradient }}
                        >
                          {cat.stars}
                        </span>
                        <span className={`lab-status-pill ${statusInfo.cls}`}>
                          {rec.status === 'linked_to_lot' && rec.linked_lot_id
                            ? `Лот ${rec.linked_lot_id}`
                            : statusInfo.labelRu}
                        </span>
                        <span className="lab-date-pill">{dateStr}</span>
                      </div>
                      <h3 className="lab-journal-title">{rec.name}</h3>
                    </div>

                    <div className="lab-journal-metrics mono">
                      <span>
                        Масса: <strong>{Math.round(snap?.totalMassG ?? rec.nibs_mass_g)} г</strong>
                      </span>
                      <span>
                        Какао: <strong>{snap?.cacaoPct?.toFixed(1) ?? '—'}%</strong>
                      </span>
                      <span>
                        COGS: <strong>${snap?.cogsPerKgUsd?.toFixed(2) ?? '—'}/кг</strong>
                      </span>
                    </div>

                    {rec.production_log?.operatorNotes && (
                      <p className="lab-journal-note">📝 {rec.production_log.operatorNotes}</p>
                    )}

                    <div className="lab-journal-actions">
                      <button
                        type="button"
                        className="lab-btn-secondary mono"
                        onClick={() => onOpenRecipe(rec)}
                      >
                        Открыть
                      </button>
                      <button
                        type="button"
                        className="lab-btn-secondary mono"
                        disabled={busy}
                        onClick={() => void onDuplicateRecipe(rec)}
                      >
                        Дублировать
                      </button>
                      <button
                        type="button"
                        className="lab-btn-emerald-sm mono"
                        disabled={busy}
                        onClick={() => void onBrewRecipe(rec)}
                      >
                        ▶ В цех
                      </button>
                      {confirmDeleteId === rec.id ? (
                        <button
                          type="button"
                          className="lab-btn-danger-sm mono"
                          disabled={busy}
                          onClick={() => {
                            setConfirmDeleteId('');
                            void onDeleteRecipe(rec.id);
                          }}
                        >
                          Точно удалить?
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="lab-btn-ghost-danger mono"
                          onClick={() => setConfirmDeleteId(rec.id)}
                        >
                          Удалить
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Ingredient Database CRUD */}
          <section className="lab-card">
            <div className="lab-label-row" style={{ marginBottom: '12px' }}>
              <div>
                <div className="lab-card-eyebrow mono">БАЗА ИНГРЕДИЕНТОВ (15 СИСТЕМНЫХ + СВОИ)</div>
                <h2 className="lab-card-h2">Справочник сырья</h2>
              </div>
              <button
                type="button"
                className="lab-cta-primary-sm mono"
                onClick={onOpenCreateIngredient}
              >
                + Свой ингредиент
              </button>
            </div>

            <div className="lab-db-list">
              {ingredients.map((ing) => (
                <div key={ing.id} className="lab-db-row">
                  <div className="lab-db-info">
                    <div className="lab-db-name-line">
                      <strong>{ing.name_ru}</strong>
                      <span className="lab-stage-pill mono">
                        {ing.is_system ? 'СИСТЕМН.' : 'МОЙ'}
                      </span>
                      {ing.private_lab_only && (
                        <span className="lab-private-pill mono">R&amp;D PRIVATE</span>
                      )}
                    </div>
                    <span className="lab-db-sub">
                      ES: {ing.name_es} · EN: {ing.name_en}
                    </span>
                    <span className="lab-db-meta mono">
                      ${ing.price_per_kg_usd.toFixed(2)}/кг ·{' '}
                      {ing.unit_mode === 'drops'
                        ? `${ing.drops_per_gram ?? 50} кап/г`
                        : `Оптим. ${ing.limits.optMinPct}–${ing.limits.optMaxPct}% (макс ${ing.limits.hardMaxPct}%)`}
                    </span>
                  </div>
                  <div className="lab-db-actions">
                    <button
                      type="button"
                      className="lab-btn-secondary mono"
                      onClick={() => onOpenEditIngredient(ing)}
                    >
                      {ing.is_system ? 'Цена $' : 'Изм.'}
                    </button>
                    {!ing.is_system && (
                      <button
                        type="button"
                        className="lab-btn-ghost-danger mono"
                        disabled={busy}
                        onClick={() => void onDeleteIngredient(ing.id)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Workshop Settings (Cloud DB singleton) */}
          <form className="lab-card" onSubmit={(e) => void handleSaveWorkshopSettings(e)}>
            <div className="lab-card-eyebrow mono">ПАРАМЕТРЫ ЦЕХА (ХРАНЯТСЯ В ОБЛАЧНОЙ БД)</div>
            <h2 className="lab-card-h2" style={{ marginBottom: '12px' }}>
              Калибровка цеха в Саморе
            </h2>

            <div className="lab-two-col">
              <div className="lab-field">
                <label htmlFor="set-winnow" className="lab-label mono">
                  Потери веяния веллы (%)
                </label>
                <input
                  id="set-winnow"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="50"
                  className="lab-input mono"
                  value={winnowPct}
                  onChange={(e) => setWinnowPct(e.target.value)}
                />
              </div>
              <div className="lab-field">
                <label htmlFor="set-procloss" className="lab-label mono">
                  Техпотери формовки (%)
                </label>
                <input
                  id="set-procloss"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="30"
                  className="lab-input mono"
                  value={processLossPct}
                  onChange={(e) => setProcessLossPct(e.target.value)}
                />
              </div>
              <div className="lab-field">
                <label htmlFor="set-energy" className="lab-label mono">
                  Энергия и амортизация ($/кг)
                </label>
                <input
                  id="set-energy"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  className="lab-input mono"
                  value={energyUsd}
                  onChange={(e) => setEnergyUsd(e.target.value)}
                />
              </div>
              <div className="lab-field">
                <label htmlFor="set-pack" className="lab-label mono">
                  Упаковка + Epson C6500 ($/кг)
                </label>
                <input
                  id="set-pack"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  className="lab-input mono"
                  value={packUsd}
                  onChange={(e) => setPackUsd(e.target.value)}
                />
              </div>
              <div className="lab-field">
                <label htmlFor="set-copaiba" className="lab-label mono">
                  Пипетка копайбы (капель/г)
                </label>
                <input
                  id="set-copaiba"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="1"
                  className="lab-input mono"
                  value={copaibaDrops}
                  onChange={(e) => setCopaibaDrops(e.target.value)}
                />
              </div>
              <div className="lab-field">
                <label htmlFor="set-mill" className="lab-label mono">
                  Вместимость мельницы (г)
                </label>
                <input
                  id="set-mill"
                  type="number"
                  inputMode="numeric"
                  step="100"
                  min="200"
                  className="lab-input mono"
                  value={millCapG}
                  onChange={(e) => setMillCapG(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="lab-cta-primary" disabled={busy}>
              {settingsSaved ? '✓ Параметры цеха сохранены' : 'Сохранить параметры цеха'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
