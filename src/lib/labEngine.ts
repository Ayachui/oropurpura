import type {
  LabCircuitStatus,
  LabComputedSnapshot,
  LabDraftInput,
  LabEconomics,
  LabEvaluatedItem,
  LabEvaluation,
  LabFlavorRadar,
  LabGeneratedTexts,
  LabIngredient,
  LabIngredientLimits,
  LabNativeActives20g,
  LabNutrition,
  LabRecipeItemInput,
  LabRheologyZone,
  LabSettings,
  LabSynergyCircuit,
  LabWarning,
  RecipeToLotPayload,
} from '../types/lab';
import { DEFAULT_LAB_SETTINGS } from '../types/lab';
import { resolveLotCategoryIdByPrice } from '../utils/lotCategories';
import { SEED_INGREDIENTS } from './seedIngredients';

const NIBS_ID = 'purple_nibs';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function formatPctLabel(pct: number): string {
  const rounded = Math.round(pct * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

/**
 * Resolves effective peeled nibs price/kg when input is whole VMC bean price
 * using configured winnowing shell-loss rate (default 13.5%).
 */
export function resolveEffectiveNibsPricePerKg(
  priceInputUsd: number,
  isWholeBean: boolean,
  winnowLossPct: number,
): number {
  const safePrice = Math.max(0, Number.isFinite(priceInputUsd) ? priceInputUsd : 0);
  if (!isWholeBean) return round2(safePrice);
  const lossRate = clamp((Number.isFinite(winnowLossPct) ? winnowLossPct : 13.5) / 100, 0, 0.5);
  const yieldRate = Math.max(0.5, 1 - lossRate);
  return round2(safePrice / yieldRate);
}

/**
 * Scales an entire recipe cleanly when operator works in "Под целевую массу партии" mode.
 * Computes the nibs mass for `targetTotalMassG * (targetCacaoPct / 100)` and preserves relative
 * ratios of added ingredients to fill the remaining target mass (or keeps them untouched if empty).
 */
export function scaleRecipeToTargetBatch(params: {
  targetTotalMassG: number;
  targetCacaoPct: number;
  currentItems: LabRecipeItemInput[];
  ingredients: readonly LabIngredient[];
  settings: LabSettings;
}): { nibsMassG: number; items: LabRecipeItemInput[] } {
  const safeTotal = Math.max(100, params.targetTotalMassG);
  const safeCacaoPct = clamp(params.targetCacaoPct, 50, 100);
  const nibsMassG = round1((safeTotal * safeCacaoPct) / 100);

  if (params.currentItems.length === 0 || safeCacaoPct >= 99.9) {
    return { nibsMassG, items: [] };
  }

  const ingMap = new Map(params.ingredients.map((i) => [i.id, i]));
  const currentAdditivesMass = params.currentItems.reduce((sum, item) => {
    const ing = ingMap.get(item.ingredientId);
    const grams = resolveItemGrams(item, ing, params.settings);
    return sum + grams;
  }, 0);

  const desiredAdditivesMass = Math.max(0, safeTotal - nibsMassG);
  if (currentAdditivesMass <= 0.0001) {
    return { nibsMassG, items: params.currentItems };
  }

  const factor = desiredAdditivesMass / currentAdditivesMass;
  const scaled = params.currentItems.map((item) => {
    const ing = ingMap.get(item.ingredientId);
    if (ing?.unit_mode === 'drops') {
      const dropsPerG = ing.drops_per_gram ?? params.settings.copaiba_drops_per_gram ?? 50;
      const baseDrops =
        item.dropsCount !== undefined ? item.dropsCount : Math.round(item.amountGrams * dropsPerG);
      const nextDrops = Math.max(0, Math.round(baseDrops * factor));
      return {
        ingredientId: item.ingredientId,
        dropsCount: nextDrops,
        amountGrams: round3(nextDrops / dropsPerG),
      };
    }
    const nextGrams = Math.max(0, item.amountGrams * factor);
    return {
      ingredientId: item.ingredientId,
      amountGrams: nextGrams >= 10 ? round1(nextGrams) : round2(nextGrams),
    };
  });

  return { nibsMassG, items: scaled };
}

/**
 * Given a desired percentage share `targetPct` (0..45) of one additive inside the batch,
 * returns the required gram mass when all other weights stay fixed.
 */
export function gramsForTargetBatchPct(
  targetPct: number,
  otherMassTotalG: number,
): number {
  const safePct = clamp(targetPct, 0, 80);
  if (safePct <= 0 || otherMassTotalG <= 0) return 0;
  return (safePct * otherMassTotalG) / (100 - safePct);
}

export function resolveItemGrams(
  item: LabRecipeItemInput,
  ingredient: LabIngredient | undefined,
  settings: LabSettings,
): number {
  if (ingredient?.unit_mode === 'drops') {
    const dropsPerGram = Math.max(
      1,
      ingredient.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50,
    );
    if (typeof item.dropsCount === 'number' && Number.isFinite(item.dropsCount)) {
      return Math.max(0, item.dropsCount) / dropsPerGram;
    }
  }
  return Math.max(0, Number.isFinite(item.amountGrams) ? item.amountGrams : 0);
}

function buildDynamicLimitsForIngredient(
  ingredient: LabIngredient,
  draft: LabDraftInput,
  activeIds: Set<string>,
): LabIngredientLimits {
  const base: LabIngredientLimits = { ...ingredient.limits };
  const { bitterness: G, acidity: A } = draft.nibsSensory;
  const isRare = draft.rarityTier === 'reserva' || draft.rarityTier === 'edicion';

  // Rule 3: High acidity (A >= 4) lowers hibiscus optimal window to 0.3–0.7%
  if (ingredient.id === 'hibiscus' && A >= 4) {
    base.optMinPct = 0.3;
    base.optMaxPct = 0.7;
    base.hardMaxPct = Math.min(base.hardMaxPct, 1.2);
  }

  // Rule 3: High bitterness (G >= 4) shifts sea_salt up to 0.45–0.55% and cuts bitter herbs by 30%
  if (ingredient.id === 'sea_salt' && G >= 4) {
    base.optMinPct = 0.45;
    base.optMaxPct = 0.55;
  }
  if ((ingredient.id === 'guayusa' || ingredient.id === 'moringa') && G >= 4) {
    base.optMinPct = round2(base.optMinPct * 0.7);
    base.optMaxPct = round2(base.optMaxPct * 0.7);
    base.hardMaxPct = round2(base.hardMaxPct * 0.7);
  }

  // Rule 5: Thermolabile R&D fungi raises black pepper optimum to 0.45–0.55%
  if (ingredient.id === 'black_pepper' && activeIds.has('rd_thermo_fungi')) {
    base.optMinPct = 0.45;
    base.optMaxPct = 0.55;
  }

  // Rule 2: Rare terroir tightens bright spices gently
  const brightSpiceIds = new Set([
    'black_pepper',
    'ishpingo',
    'ginger',
    'turmeric',
    'guayusa',
    'hibiscus',
  ]);
  if (isRare && brightSpiceIds.has(ingredient.id)) {
    base.optMaxPct = round2(Math.min(base.optMaxPct, 0.6));
  }

  return base;
}

function classifyLimitZone(
  valuePct: number,
  limits: LabIngredientLimits,
): 'below' | 'optimal' | 'caution' | 'exceeded' {
  if (valuePct > limits.hardMaxPct + 1e-6) return 'exceeded';
  if (limits.hardMinPct !== undefined && valuePct < limits.hardMinPct - 1e-6) return 'exceeded';
  if (valuePct > limits.optMaxPct + 1e-6) return 'caution';
  if (valuePct >= limits.optMinPct - 1e-6) return 'optimal';
  return 'below';
}

const RARE_SPICE_IDS = new Set([
  'black_pepper',
  'ishpingo',
  'ginger',
  'turmeric',
  'guayusa',
  'hibiscus',
]);

/**
 * Clean Label tag labels for Section 01 & AI Image Generator (Brandbook 2.0 compliant, zero pharmacology jargon).
 */
const CLEAN_TAG_MAP_ES: Record<string, string> = {
  panela: 'Panela orgánica',
  sea_salt: 'Sal marina',
  vanilla: 'Vainilla',
  maca: 'Maca',
  hibiscus: 'Flor de Jamaica',
  guayusa: 'Guayusa',
  ishpingo: 'Ishpingo',
  black_pepper: 'Pimienta negra',
  moringa: 'Moringa',
  copaiba: 'Copaiba',
  turmeric: 'Cúrcuma',
  ginger: 'Jengibre',
  lions_mane: 'Melena de león',
};

function capitalizeSentence(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinListEs(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

function joinListEn(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function generateCleanLabelTexts(params: {
  cacaoPct: number;
  nibsMassG: number;
  nibsIngredient: LabIngredient;
  evaluatedItems: LabEvaluatedItem[];
  flavorRadar: LabFlavorRadar;
  synergyCircuits: LabSynergyCircuit[];
  rarityTier: LabDraftInput['rarityTier'];
}): LabGeneratedTexts {
  const {
    cacaoPct,
    nibsMassG,
    nibsIngredient,
    evaluatedItems,
    flavorRadar,
    synergyCircuits,
    rarityTier,
  } = params;

  // 1. Clean Label ingredient list sorted strictly by descending mass
  type WeightRow = { massG: number; es: string; en: string };
  const rows: WeightRow[] = [
    {
      massG: nibsMassG,
      es: `${nibsIngredient.name_es} (${formatPctLabel(cacaoPct)})`,
      en: `${nibsIngredient.name_en} (${formatPctLabel(cacaoPct)})`,
    },
  ];

  const activePublicItems = evaluatedItems.filter(
    (item) => item.amountGrams > 0 && !item.ingredient.private_lab_only,
  );

  for (const item of activePublicItems) {
    rows.push({
      massG: item.amountGrams,
      es: item.ingredient.name_es,
      en: item.ingredient.name_en,
    });
  }

  rows.sort((a, b) => b.massG - a.massG);

  const ingredientsEs = `${capitalizeSentence(rows.map((r) => r.es).join(', '))}.`;
  const ingredientsEn = `${capitalizeSentence(rows.map((r) => r.en).join(', '))}.`;

  // 2. Concise ingredient tags for Section 01 & AI image generator
  const sortedAdditives = [...activePublicItems].sort((a, b) => b.amountGrams - a.amountGrams);
  const ingredientTags: string[] = [];
  for (const item of sortedAdditives) {
    const mapped =
      CLEAN_TAG_MAP_ES[item.ingredient.id] ||
      capitalizeSentence(item.ingredient.name_es.replace(/\([^)]*\)/g, '').trim());
    if (mapped && !ingredientTags.includes(mapped)) {
      ingredientTags.push(mapped);
    }
  }
  if (ingredientTags.length === 0) {
    ingredientTags.push(`${formatPctLabel(cacaoPct)} Cacao púrpura vivo`);
  }

  // 3. Tasting Notes (ES / EN) strictly in Brandbook 2.0 Tone of Voice
  const pctOf = (id: string) =>
    activePublicItems.find((i) => i.ingredient.id === id)?.weightPct ?? 0;

  const notesEsParts: string[] = ['cacao púrpura vivo de corte violeta'];
  const notesEnParts: string[] = ['living purple cacao with vibrant violet snap'];

  if (flavorRadar.acidity >= 5.5 || pctOf('hibiscus') >= 0.4) {
    notesEsParts.push('frutos rojos silvestres y flor de Jamaica');
    notesEnParts.push('wild red berries and hibiscus blossom');
  } else if (flavorRadar.acidity >= 3.5) {
    notesEsParts.push('notas frescas de mora amazónica');
    notesEnParts.push('fresh Amazonian blackberry notes');
  }

  if (pctOf('panela') >= 15) {
    notesEsParts.push('caramelo limpio de panela orgánica');
    notesEnParts.push('clean organic panela caramel');
  } else if (pctOf('panela') === 0) {
    notesEsParts.push('perfil puro 100% sin endulzante');
    notesEnParts.push('pure 100% unsweetened ceremonial profile');
  }

  if (pctOf('vanilla') >= 0.25) {
    notesEsParts.push('vainilla ecuatoriana aromática');
    notesEnParts.push('aromatic Ecuadorian vanilla');
  }

  if (pctOf('ishpingo') >= 0.15) {
    notesEsParts.push('matiz cálido de ishpingo amazónico');
    notesEnParts.push('warm Amazonian ishpingo nuance');
  }

  if (pctOf('ginger') >= 0.2 || pctOf('turmeric') >= 0.2 || pctOf('black_pepper') >= 0.25) {
    notesEsParts.push('final especiado y envolvente');
    notesEnParts.push('warm spiced finish');
  }

  if (pctOf('copaiba') > 0) {
    notesEsParts.push('toque resinoso sutil de copaiba');
    notesEnParts.push('subtle resinous copaiba accent');
  }

  if (pctOf('sea_salt') >= 0.25) {
    notesEsParts.push('cierre aterciopelado con cristal de sal marina');
    notesEnParts.push('velvety sea-salt finish');
  }

  const tastingNotesEs = `${capitalizeSentence(notesEsParts.join(', '))}.`;
  const tastingNotesEn = `${capitalizeSentence(notesEnParts.join(', '))}.`;

  // 4. Functional Profile (Clean consumer language, zero medical claims or enzyme names)
  const hasStim = pctOf('guayusa') >= 0.3;
  const hasBotanicalBlend =
    synergyCircuits.filter((c) => c.status === 'optimal').length >= 3 ||
    sortedAdditives.filter((i) => i.ingredient.category === 'botanical').length >= 3;
  const hasMaca = pctOf('maca') >= 0.8;
  const hasLionsMane = pctOf('lions_mane') >= 0.5;

  const funcEs: string[] = ['bienestar cardiovascular y claridad mental sostenida'];
  const funcEn: string[] = ['cardiovascular wellness and sustained mental clarity'];

  if (hasStim) {
    funcEs.push('enfoque sereno sin picos ni temblor de cafeína');
    funcEn.push('calm focus without caffeine jitters');
  } else {
    funcEs.push('energía limpia de teobromina nativa');
    funcEn.push('clean native theobromine energy');
  }
  if (hasMaca || hasLionsMane) {
    funcEs.push('vitalidad adaptógena y lucidez ceremonial');
    funcEn.push('adaptogenic vitality and ceremonial lucidity');
  }

  const functionalProfileEs = `${capitalizeSentence(joinListEs(funcEs))}.`;
  const functionalProfileEn = `${capitalizeSentence(joinListEn(funcEn))}.`;

  // 5. Concise Storefront / WhatsApp description (2–3 lines, Brandbook 2.0 approved lexicon)
  const tierLabelEs =
    rarityTier === 'edicion'
      ? 'Edición de Colección'
      : rarityTier === 'reserva'
        ? 'Reserva Rara'
        : rarityTier === 'seleccion'
          ? 'Selección Especial'
          : 'Cosecha Clásica';
  const tierLabelEn =
    rarityTier === 'edicion'
      ? "Collector's Edition"
      : rarityTier === 'reserva'
        ? 'Rare Reserve'
        : rarityTier === 'seleccion'
          ? 'Special Selection'
          : 'Classic Harvest';

  const editionNoteEs = hasBotanicalBlend
    ? 'Micro-lote con sinergia botánica amazónica, elaborado desde cero con grano limpio sin cascarilla y 0% manteca añadida.'
    : 'Micro-lote de origen único en Zamora-Chinchipe, elaborado con grano limpio sin cascarilla y 0% manteca añadida.';
  const editionNoteEn = hasBotanicalBlend
    ? 'Small-batch Amazonian botanical synergy crafted from scratch with hull-free peeled nibs and 0% added cocoa butter.'
    : 'Single-origin Zamora-Chinchipe micro-lot crafted from hull-free peeled nibs with 0% added cocoa butter.';

  const descriptionEs =
    `Pasta viva de cacao púrpura (${formatPctLabel(cacaoPct)}) · ${tierLabelEs} · 0% fermentación y 0% tostión. ` +
    `${editionNoteEs} ${functionalProfileEs} ` +
    `Ritual de corte con cuchillo: ~20 g (2 cdas.) en 180 ml de agua caliente a 72–75 °C.`;

  const descriptionEn =
    `Living purple cacao paste (${formatPctLabel(cacaoPct)}) · ${tierLabelEn} · 0% fermentation & 0% roasting. ` +
    `${editionNoteEn} ${functionalProfileEn} ` +
    `Knife ritual: shave ~20 g (2 tbsp) into 180 ml hot water at 72–75 °C.`;

  return {
    ingredientsEs,
    ingredientsEn,
    ingredientTags,
    tastingNotesEs,
    tastingNotesEn,
    functionalProfileEs,
    functionalProfileEn,
    descriptionEs,
    descriptionEn,
  };
}

/**
 * Pure synchronous calculation engine for ORO PÚRPURA 2.1 Recipe Lab.
 * Recomputes masses, fat/dry rheology, all 10 dynamic guardrails, 7 synergy circuits,
 * 5-axis flavor radar, nutrition (100g & 20g), economics (COGS/D2C/B2B), and Clean Label ES/EN texts.
 */
export function evaluateLabRecipe(
  draft: LabDraftInput,
  ingredientsPool: readonly LabIngredient[] = SEED_INGREDIENTS,
  settingsInput: Partial<LabSettings> = DEFAULT_LAB_SETTINGS,
): LabEvaluation {
  const settings: LabSettings = {
    ...DEFAULT_LAB_SETTINGS,
    ...settingsInput,
  };

  const ingMap = new Map<string, LabIngredient>(ingredientsPool.map((i) => [i.id, i]));
  const nibsIngredient =
    ingMap.get(NIBS_ID) ?? SEED_INGREDIENTS.find((i) => i.id === NIBS_ID)!;

  const nibsMassG = Math.max(10, Number.isFinite(draft.nibsMassG) ? draft.nibsMassG : 1000);

  // Deduplicate active items (excluding purple_nibs which is always base)
  const cleanItems: Array<{
    ingredient: LabIngredient;
    amountGrams: number;
    dropsCount?: number;
  }> = [];
  const seenIds = new Set<string>();

  for (const rawItem of draft.items) {
    if (!rawItem.ingredientId || rawItem.ingredientId === NIBS_ID || seenIds.has(rawItem.ingredientId)) {
      continue;
    }
    const ing = ingMap.get(rawItem.ingredientId);
    if (!ing) continue;
    seenIds.add(ing.id);

    if (ing.unit_mode === 'drops') {
      const dropsPerGram = Math.max(
        1,
        ing.drops_per_gram ?? settings.copaiba_drops_per_gram ?? 50,
      );
      const dropsCount =
        typeof rawItem.dropsCount === 'number' && Number.isFinite(rawItem.dropsCount)
          ? Math.max(0, Math.round(rawItem.dropsCount))
          : Math.max(0, Math.round(Math.max(0, rawItem.amountGrams) * dropsPerGram));
      const grams = dropsCount / dropsPerGram;
      cleanItems.push({ ingredient: ing, amountGrams: grams, dropsCount });
    } else {
      const grams = Math.max(0, Number.isFinite(rawItem.amountGrams) ? rawItem.amountGrams : 0);
      cleanItems.push({ ingredient: ing, amountGrams: grams });
    }
  }

  const additivesMassG = cleanItems.reduce((sum, x) => sum + x.amountGrams, 0);
  const totalMassG = nibsMassG + additivesMassG;
  const totalMassKg = totalMassG / 1000;
  const cacaoPct = totalMassG > 0 ? (nibsMassG / totalMassG) * 100 : 100;

  const activeNonZeroIds = new Set(
    cleanItems.filter((i) => i.amountGrams > 0).map((i) => i.ingredient.id),
  );

  // Fat phase & dry non-fat additives
  const nibsFatContributionPct = (cacaoPct * nibsIngredient.nutrition_per_100g.fat) / 100;
  let totalFatPct = nibsFatContributionPct;
  let dryNonFatPct = 0;
  let botanicalPowderPct = 0;
  let copaibaDropsTotal = 0;

  const pctById = new Map<string, number>();
  pctById.set(NIBS_ID, cacaoPct);

  for (const row of cleanItems) {
    const wPct = totalMassG > 0 ? (row.amountGrams / totalMassG) * 100 : 0;
    pctById.set(row.ingredient.id, wPct);
    totalFatPct += (wPct * row.ingredient.nutrition_per_100g.fat) / 100;
    if (row.ingredient.unit_mode !== 'drops') {
      dryNonFatPct += wPct;
      if (row.ingredient.id !== 'panela' && row.ingredient.id !== 'sea_salt') {
        botanicalPowderPct += wPct;
      }
    }
    if (row.ingredient.id === 'copaiba') {
      copaibaDropsTotal = row.dropsCount ?? 0;
    }
  }

  const copaibaDropsPerKg = totalMassKg > 0 ? copaibaDropsTotal / totalMassKg : 0;

  const w = (id: string): number => pctById.get(id) ?? 0;

  // Evaluate all 10 Dynamic Guardrails (TZ Section 5.2)
  const warnings: LabWarning[] = [];
  const pushWarn = (warn: LabWarning) => warnings.push(warn);

  // Mill capacity soft hint (Section 3.1)
  const millCap = Math.max(200, settings.mill_capacity_g || 7000);
  const millLoadPct = round1((totalMassG / millCap) * 100);
  let millLoadStatus: 'ok' | 'underload' | 'overload' = 'ok';
  if (totalMassG > millCap) {
    millLoadStatus = 'overload';
    pushWarn({
      id: 'mill_overload',
      rule: 0,
      level: 'warning',
      title: 'Переполнение мельницы',
      message: `Масса партии (${Math.round(totalMassG)} г) превышает вместимость чаши (${millCap} г). Разделите замес на 2 цикла.`,
    });
  } else if (totalMassG < 500) {
    millLoadStatus = 'underload';
    pushWarn({
      id: 'mill_underload',
      rule: 0,
      level: 'info',
      title: 'Малая загрузка жерновов',
      message: `Партия ${Math.round(totalMassG)} г меньше 500 г — жерновам меланжера может быть сложно захватить массу.`,
    });
  }

  // RULE 1: Rheology safeguard (0% added cocoa butter / Sugar Seizing)
  let rheologyZone: LabRheologyZone = 'optimal';
  if (dryNonFatPct > 35.0 || totalFatPct < 33.0 || cacaoPct < 60.0) {
    rheologyZone = 'critical';
    pushWarn({
      id: 'rule1_sugar_seizing',
      rule: 1,
      level: 'critical',
      title: 'Риск заклинивания мельницы (Sugar Seizing)',
      message:
        'Критическая густота без добавленного масла! Поднимите долю крупки до ≥ 65% или снизьте панелу и сухие порошки.',
      ingredientId: 'panela',
    });
  } else if (dryNonFatPct > 32.0 || totalFatPct < 35.5) {
    rheologyZone = 'viscous';
    pushWarn({
      id: 'rule1_high_viscosity',
      rule: 1,
      level: 'warning',
      title: 'Повышенная вязкость матрицы',
      message:
        'Повышенная вязкость без добавленного масла! Панелу обязательно подсушить до влажности < 1.2% и вводить порциями.',
      ingredientId: 'panela',
    });
  }

  // RULE 2: Rare terroir guard (Reserva Rara / Edición de Colección)
  const isRareTerroir = draft.rarityTier === 'reserva' || draft.rarityTier === 'edicion';
  const brightSpiceSum = cleanItems.reduce((sum, item) => {
    const wp = w(item.ingredient.id);
    if (RARE_SPICE_IDS.has(item.ingredient.id)) return sum + wp;
    if (!item.ingredient.is_system && item.ingredient.taste_weights.spice >= 3) return sum + wp;
    return sum;
  }, 0);

  if (isRareTerroir && (brightSpiceSum > 1.5 || copaibaDropsPerKg > 2.0)) {
    pushWarn({
      id: 'rule2_rarity_guard',
      rule: 2,
      level: 'warning',
      title: 'Защита редкого терруара',
      message:
        'Редкий терруар! Избыток специй может перекрыть уникальный аромат реликтового боба. Рекомендуемый потолок для Reserva/Colección — до 1.5% (или чистая ваниль 0.4–0.55%).',
    });
  }

  // RULE 3: Adaptation to nibs sensory scales (Bitterness G, Astringency T, Acidity A)
  const { bitterness: G, astringency: T, acidity: A } = draft.nibsSensory;
  if (A >= 4 && w('hibiscus') > 0.8) {
    pushWarn({
      id: 'rule3_high_acidity_hibiscus',
      rule: 3,
      level: 'warning',
      title: 'Избыточная кислотность с гибискусом',
      message: `Крупка уже обладает высокой природной кислотностью (${A}/5). Гибискус свыше 0.8% может сделать пасту избыточно кислой.`,
      ingredientId: 'hibiscus',
    });
  }
  if (G >= 4 && w('sea_salt') < 0.35) {
    pushWarn({
      id: 'rule3_high_bitterness_salt',
      rule: 3,
      level: 'info',
      title: 'Сглаживание горечи (TAS2R)',
      message: `Для горькой крупки (${G}/5) добавьте 0.45–0.50% морской соли — она мягко снимет горечь через рецепторы TAS2R.`,
      ingredientId: 'sea_salt',
    });
  }
  if (T >= 4) {
    if (w('vanilla') < 0.4 && w('ishpingo') < 0.25) {
      pushWarn({
        id: 'rule3_high_astringency_round',
        rule: 3,
        level: 'info',
        title: 'Округление танинности крупки',
        message: `Высокая терпкость крупки (${T}/5): добавьте ваниль (0.45–0.60%) или ишпинго (0.25–0.35%) для мягкого округления вкуса.`,
      });
    }
    if (w('hibiscus') > 1.0) {
      pushWarn({
        id: 'rule3_high_astringency_hibiscus',
        rule: 3,
        level: 'warning',
        title: 'Терпкость + высокий гибискус',
        message: `При высокой терпкости крупки (${T}/5) гибискус свыше 1.0% усиливает вяжущее ощущение.`,
        ingredientId: 'hibiscus',
      });
    }
  }

  // RULE 4: SGLT1 circuit (Panela + Sea Salt)
  if (w('panela') >= 15 && w('sea_salt') < 0.25) {
    pushWarn({
      id: 'rule4_sglt1_salt_needed',
      rule: 4,
      level: 'info',
      title: 'Совет синергии SGLT1',
      message:
        'Добавьте 0.35–0.45% морской соли к панеле для запуска натрий-глюкозного транспорта эпикатехина (SGLT1).',
      ingredientId: 'sea_salt',
    });
  } else if (w('panela') === 0) {
    pushWarn({
      id: 'rule4_unsweetened_ceremonial',
      rule: 4,
      level: 'info',
      title: 'Режим 100% без подсластителя',
      message: 'Чистая церемониальная матрица без панелы: насос SGLT1 не активирован.',
    });
  }

  // RULE 5: UGT1A9/10 link (Black Pepper + Turmeric / Epicatechin / R&D Fungi)
  if (w('turmeric') >= 0.25 && w('black_pepper') < 0.25) {
    pushWarn({
      id: 'rule5_turmeric_needs_pepper',
      rule: 5,
      level: 'warning',
      title: 'Куркума без пиперина (UGT1A9/10)',
      message:
        'Куркума без пиперина усваивается слабо. Добавьте 0.30–0.50% чёрного перца для блокады UGT1A9/10.',
      ingredientId: 'black_pepper',
    });
  }
  if (w('rd_thermo_fungi') > 0 && w('black_pepper') < 0.4) {
    pushWarn({
      id: 'rule5_rd_fungi_needs_pepper',
      rule: 5,
      level: 'warning',
      title: 'Конкуренция на UGT1A10 (R&D-модуль)',
      message:
        'Из-за конкуренции с 240+ мг эпикатехина на UGT1A10 рекомендуется поднять чёрный перец до 0.45–0.55% (~5 мг пиперина на 20 г порцию).',
      ingredientId: 'black_pepper',
    });
  }

  // RULE 6: Pungency index (TRPV1)
  const pungencyIndex = w('black_pepper') + 0.5 * w('ginger');
  if (pungencyIndex > 1.2) {
    pushWarn({
      id: 'rule6_trpv1_pungency',
      rule: 6,
      level: 'warning',
      title: 'Высокий индекс жгучести (TRPV1)',
      message:
        'Высокий индекс жгучести (перец + имбирь). Паста может сильно обжигать слизистую при употреблении вприкуску.',
      ingredientId: w('black_pepper') >= w('ginger') * 0.5 ? 'black_pepper' : 'ginger',
    });
  }

  // RULE 7: Stimulant balance (Theobromine + Guayusa caffeine)
  if (w('guayusa') > 2.0) {
    pushWarn({
      id: 'rule7_guayusa_critical',
      rule: 7,
      level: 'critical',
      title: 'Критическая доля гуаюсы',
      message:
        'Гуаюса свыше 2.0%: риск кофеинового тремора и выраженной травяной горечи. Снизьте до 0.40–0.70%.',
      ingredientId: 'guayusa',
    });
  } else if (w('guayusa') > 1.2) {
    pushWarn({
      id: 'rule7_guayusa_warning',
      rule: 7,
      level: 'warning',
      title: 'Повышенная доля гуаюсы',
      message:
        'Гуаюса свыше 1.2% даёт ощутимый травяной привкус и повышенную стимуляцию.',
      ingredientId: 'guayusa',
    });
  }

  // RULE 8: Copaiba control (CB2)
  if (copaibaDropsPerKg > 12.0) {
    pushWarn({
      id: 'rule8_copaiba_critical',
      rule: 8,
      level: 'critical',
      title: 'Превышен порог олеорезина копайбы',
      message: `Превышен безопасный ароматический порог олеорезина (${round1(copaibaDropsPerKg)} кап/кг > 12 кап/кг).`,
      ingredientId: 'copaiba',
    });
  } else if (copaibaDropsPerKg > 8.0) {
    pushWarn({
      id: 'rule8_copaiba_warning',
      rule: 8,
      level: 'warning',
      title: 'Смолисто-мыльный риск копайбы',
      message: `Копайба ${round1(copaibaDropsPerKg)} кап/кг (оптимум 3–6 кап/кг) — возможен смолисто-мыльный привкус.`,
      ingredientId: 'copaiba',
    });
  }

  // RULE 9: COMT (Moringa) & FAAH (Maca) thresholds
  if (w('maca') > 0 && w('maca') < 0.85) {
    pushWarn({
      id: 'rule9_maca_subthreshold',
      rule: 9,
      level: 'info',
      title: 'Мака ниже порога FAAH',
      message:
        'Мака ниже порога ингибирования FAAH (≥ 1.0%) — работает в основном как вкусовая добавка.',
      ingredientId: 'maca',
    });
  }
  if (w('moringa') > 0.75) {
    pushWarn({
      id: 'rule9_moringa_high',
      rule: 9,
      level: 'warning',
      title: 'Избыток моринги (цвет и вкус)',
      message:
        'Моринга свыше 0.75% придаст пасте заметный травянисто-шпинатный оттенок и приглушит фиолетовый цвет.',
      ingredientId: 'moringa',
    });
  }

  // RULE 10: Total botanical powders limit (> 5.5%)
  if (botanicalPowderPct > 5.5) {
    pushWarn({
      id: 'rule10_botanical_sandiness',
      rule: 10,
      level: 'warning',
      title: 'Высокая доля ботанических пудр (> 5.5%)',
      message: `Сумма ботанических пудр ${round1(botanicalPowderPct)}% (> 5.5%) — может ощущаться «песчаность» без дополнительного перетирания на ножевой мельнице через сито 80 µm.`,
    });
  }

  // Build evaluated items with per-item dynamic limits & micro-hints
  const evaluatedItems: LabEvaluatedItem[] = cleanItems.map((row) => {
    const weightPct = totalMassG > 0 ? (row.amountGrams / totalMassG) * 100 : 0;
    const bakersPct = nibsMassG > 0 ? (row.amountGrams / nibsMassG) * 100 : 0;
    const dynamicLimits = buildDynamicLimitsForIngredient(row.ingredient, draft, activeNonZeroIds);
    const limitZone = classifyLimitZone(weightPct, dynamicLimits);
    const dropsPerKg =
      row.ingredient.unit_mode === 'drops' && totalMassKg > 0
        ? (row.dropsCount ?? 0) / totalMassKg
        : undefined;
    const costUsd = (row.amountGrams / 1000) * row.ingredient.price_per_kg_usd;
    const microHints = warnings.filter((warn) => warn.ingredientId === row.ingredient.id);

    if (
      limitZone === 'exceeded' &&
      !microHints.some((m) => m.level === 'critical' || m.level === 'warning')
    ) {
      const hardWarn: LabWarning = {
        id: `limit_exceeded_${row.ingredient.id}`,
        rule: 0,
        level: 'warning',
        title: `Превышен лимит: ${row.ingredient.name_ru}`,
        message: `Текущая доля ${round2(weightPct)}% выше потолка ${dynamicLimits.hardMaxPct}%.`,
        ingredientId: row.ingredient.id,
      };
      microHints.push(hardWarn);
    }

    return {
      ingredient: row.ingredient,
      amountGrams: row.amountGrams,
      dropsCount: row.dropsCount,
      dropsPerKg: dropsPerKg !== undefined ? round2(dropsPerKg) : undefined,
      weightPct: round3(weightPct),
      bakersPct: round2(bakersPct),
      costUsd: round3(costUsd),
      dynamicLimits,
      limitZone,
      microHints,
    };
  });

  // Native cacao actives on 20g serving (TZ Section 3.3)
  const nibsGrams20g = (cacaoPct / 100) * 20;
  const nativeActives20g: LabNativeActives20g = {
    nibsGrams20g: round2(nibsGrams20g),
    epicatechinMg: round1(nibsGrams20g * 18.2),
    polyphenolsGaeMg: round1(nibsGrams20g * 87.5),
    theobromineMg: round1(nibsGrams20g * 22.8),
    caffeineMg: round1((w('guayusa') / 100) * 20 * 30),
  };

  // 7 Biochemical Synergy Circuits (TZ Section 3.3)
  const circuits: LabSynergyCircuit[] = [];

  // 1. SGLT1
  {
    const p = w('panela');
    const s = w('sea_salt');
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Добавьте панелу (22–30%) и морскую соль (0.35–0.50%) для активации симпорта.';
    if (p > 32 || s > 0.8) {
      status = 'overload';
      tipRu = 'Избыток панелы или соли — снизьте долю до рабочего окна.';
    } else if (p >= 20 && s >= 0.3) {
      status = 'optimal';
      tipRu = 'Оптимальный градиент глюкозы и Na+ ускоряет абсорбцию (-)-эпикатехина.';
    } else if (p > 0 || s > 0) {
      status = 'partial';
      tipRu =
        s < 0.3
          ? 'Не хватает Na+: доведите морскую соль до 0.35–0.50%.'
          : 'Для полного включения насоса SGLT1 доведите панелу до 22–30%.';
    }
    circuits.push({
      id: 'SGLT1',
      code: 'SGLT1',
      titleRu: 'Транспорт флаванолов',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'Натрий-глюкозный симпорт (глюкоза панелы + Na+ соли) усиливает захват эпикатехина DP1.',
      tipRu,
    });
  }

  // 2. TAS2R
  {
    const s = w('sea_salt');
    const p = w('panela');
    const v = w('vanilla');
    const ish = w('ishpingo');
    const saltTarget = G >= 4 ? 0.42 : 0.3;
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Соль (0.35–0.50%), панела и ваниль/ишпинго мягко купируют рецепторы горечи.';
    if (s > 0.8) {
      status = 'overload';
      tipRu = 'Соль свыше 0.8% даёт солёный дисбаланс.';
    } else if (s >= saltTarget && (p >= 18 || v >= 0.35 || ish >= 0.2)) {
      status = 'optimal';
      tipRu = 'Горечь танинов купирована без ферментации и обжарки.';
    } else if (s > 0 || p > 0 || v > 0 || ish > 0) {
      status = 'partial';
      tipRu = `Для полного сглаживания горечи доведите соль до ${G >= 4 ? '0.45–0.50%' : '0.35–0.50%'}.`;
    }
    circuits.push({
      id: 'TAS2R',
      code: 'TAS2R',
      titleRu: 'Купирование горечи',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'Ионы Na+ соли, карамель панелы и ароматика ишпинго/ванили блокируют периферические TAS2R14/39.',
      tipRu,
    });
  }

  // 3. UGT1A9/10
  {
    const bp = w('black_pepper');
    const needsHigher = w('rd_thermo_fungi') > 0;
    const minOpt = needsHigher ? 0.45 : 0.25;
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Добавьте 0.25–0.55% чёрного перца для защиты флаванолов от первого прохождения.';
    if (bp > 0.9 || pungencyIndex > 1.2) {
      status = 'overload';
      tipRu = 'Перегрузка TRPV1: снизьте перец/имбирь для комфортного вкуса.';
    } else if (bp >= minOpt) {
      status = 'optimal';
      tipRu = needsHigher
        ? 'Усиленная доза пиперина (≥ 0.45%) компенсирует конкуренцию на UGT1A10.'
        : 'Пиперин защищает (-)-эпикатехин и куркуминоиды от глюкуронизации.';
    } else if (bp > 0) {
      status = 'partial';
      tipRu = `Поднимите чёрный перец минимум до ${minOpt.toFixed(2)}% для стабильной блокады.`;
    }
    circuits.push({
      id: 'UGT1A9_10',
      code: 'UGT1A9/10',
      titleRu: 'Защита первого прохождения',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'Пиперин чёрного перца ингибирует кишечную глюкуронизацию UGT1A9/10 и эффлюкс P-gp.',
      tipRu,
    });
  }

  // 4. COMT
  {
    const mor = w('moringa');
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Добавьте 0.25–0.50% листа моринги для продления циркуляции катехинов.';
    if (mor > 0.75) {
      status = 'overload';
      tipRu = 'Свыше 0.75% моринга даёт травяной привкус и приглушает фиолетовый цвет.';
    } else if (mor >= 0.25) {
      status = 'optimal';
      tipRu = 'Кверцетин/изокверцитрин тормозит метилирование эпикатехина и дофамина.';
    } else if (mor > 0) {
      status = 'partial';
      tipRu = 'Увеличьте морингу до 0.25–0.50% для выраженного COMT-эффекта.';
    }
    circuits.push({
      id: 'COMT',
      code: 'COMT',
      titleRu: 'Продление катехинов и дофамина',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'Флавонолы моринги ингибируют COMT, продлевая циркуляцию (-)-эпикатехина и нативного дофамина.',
      tipRu,
    });
  }

  // 5. FAAH
  {
    const maca = w('maca');
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Добавьте 1.0–1.5% желатинизированной маки для пролонгации анандамида.';
    if (maca > 2.5) {
      status = 'overload';
      tipRu = 'Избыток маки (> 2.5%) повышает вязкость и даёт солодовую тяжесть.';
    } else if (maca >= 0.85) {
      status = 'optimal';
      tipRu = 'Макамиды достигают рабочего порога ингибирования FAAH.';
    } else if (maca > 0) {
      status = 'partial';
      tipRu = 'Ниже порога 1.0% мака работает в основном как мягкий вкусовой акцент.';
    }
    circuits.push({
      id: 'FAAH',
      code: 'FAAH',
      titleRu: 'Эндоканнабиноидный тонус',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'Макамиды желатинизированной маки ингибируют FAAH, замедляя распад нативного анандамида какао.',
      tipRu,
    });
  }

  // 6. CB2
  {
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Добавьте 3–6 капель/кг олеорезина копайбы (55% β-кариофиллена).';
    if (copaibaDropsPerKg > 8.0) {
      status = 'overload';
      tipRu = 'Свыше 8 кап/кг появляется смолисто-мыльная нота — снизьте до 3–6 кап/кг.';
    } else if (copaibaDropsPerKg >= 2.5) {
      status = 'optimal';
      tipRu = 'Точная микродоза β-кариофиллена активирует CB2 и подчёркивает амазонский букет.';
    } else if (copaibaDropsTotal > 0) {
      status = 'partial';
      tipRu = 'Ниже 3 кап/кг — деликатный ароматический шлейф.';
    }
    circuits.push({
      id: 'CB2',
      code: 'CB2',
      titleRu: 'Противовоспалительный баланс',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'β-кариофиллен олеорезина копайбы действует как селективный пищевой агонист рецепторов CB2.',
      tipRu,
    });
  }

  // 7. FLAVYLIUM
  {
    const hib = w('hibiscus');
    const maxOpt = A >= 4 ? 0.8 : 1.3;
    const minOpt = A >= 4 ? 0.3 : 0.55;
    let status: LabCircuitStatus = 'inactive';
    let tipRu = 'Добавьте 0.6–1.2% гибискуса для стабилизации фиолетового катиона флавилия.';
    if (hib > 2.0 || (A >= 4 && hib > 1.0)) {
      status = 'overload';
      tipRu = 'Избыток кислоты перегружает вкусовой профиль.';
    } else if (hib >= minOpt && hib <= maxOpt) {
      status = 'optimal';
      tipRu = 'Органические кислоты фиксируют рубиново-фиолетовый цвет напитка и хелатируют фитаты.';
    } else if (hib > 0) {
      status = 'partial';
      tipRu = hib < minOpt ? 'Немного ниже оптимума для яркого флавилиевого сдвига.' : 'На верхней границе кислотности.';
    }
    circuits.push({
      id: 'FLAVYLIUM',
      code: 'FLAVYLIUM',
      titleRu: 'Стабильность флавилия (Цвет)',
      status,
      shortStatusRu: statusLabelRu(status),
      mechanismRu: 'Органические кислоты Flor de Jamaica поддерживают pH 3.8–4.2, сохраняя рубиново-лавандовый цвет антоцианов.',
      tipRu,
    });
  }

  // Synergy Index (0..100)
  const circuitWeights: Record<string, number> = {
    SGLT1: 22,
    TAS2R: 16,
    UGT1A9_10: 18,
    COMT: 12,
    FAAH: 12,
    CB2: 10,
    FLAVYLIUM: 10,
  };
  let synergyScore = 0;
  for (const c of circuits) {
    const maxW = circuitWeights[c.id] ?? 10;
    if (c.status === 'optimal') synergyScore += maxW;
    else if (c.status === 'partial') synergyScore += maxW * 0.45;
    else if (c.status === 'overload') synergyScore += maxW * 0.25;
  }
  // Base native cacao matrix credit (even pure 100% nibs carry high DP1-DP7 + theobromine)
  const cacaoCredit = cacaoPct >= 65 ? 12 : cacaoPct >= 60 ? 6 : 0;
  const synergyIndex = Math.round(clamp(synergyScore * 0.88 + cacaoCredit, 0, 100));

  const effectProfileSummaryRu = buildEffectSummaryRu({
    circuits,
    cacaoPct,
    wPanela: w('panela'),
    wGuayusa: w('guayusa'),
    wLionsMane: w('lions_mane'),
    wRdFungi: w('rd_thermo_fungi'),
    synergyIndex,
  });

  // 5-Axis Flavor & Texture Radar (0..10)
  const customBitter = cleanItems.reduce(
    (sum, i) => sum + (i.ingredient.taste_weights.bitter * w(i.ingredient.id)) / 3,
    0,
  );
  const customSweet = cleanItems.reduce(
    (sum, i) =>
      i.ingredient.id === 'panela'
        ? sum
        : sum + (i.ingredient.taste_weights.sweet * w(i.ingredient.id)) / 1.5,
    0,
  );
  const customAcid = cleanItems.reduce(
    (sum, i) =>
      i.ingredient.id === 'hibiscus'
        ? sum
        : sum + (i.ingredient.taste_weights.acid * w(i.ingredient.id)) / 1.5,
    0,
  );
  const customSpice = cleanItems.reduce((sum, i) => {
    const wp = w(i.ingredient.id);
    if (i.ingredient.id === 'copaiba') return sum + Math.min(2.2, copaibaDropsPerKg * 0.3);
    return sum + i.ingredient.taste_weights.spice * wp * 0.9;
  }, 0);

  const bitternessRaw =
    G * 1.45 +
    (cacaoPct - 65) * 0.08 +
    w('guayusa') * 1.8 +
    w('moringa') * 1.5 +
    customBitter * 0.35 -
    Math.min(2.2, w('sea_salt') * 3.8) -
    Math.min(2.4, w('panela') * 0.075) -
    Math.min(0.8, w('ishpingo') * 1.2);

  const sweetnessRaw =
    w('panela') * 0.26 +
    w('vanilla') * 1.6 +
    w('ishpingo') * 0.8 +
    w('maca') * 0.35 +
    customSweet * 0.3;

  const acidityRaw =
    A * 1.35 + w('hibiscus') * 2.8 + customAcid * 0.4 - Math.min(1.0, w('panela') * 0.025);

  const spiceAromaRaw =
    w('vanilla') * 2.4 +
    w('ishpingo') * 4.5 +
    w('black_pepper') * 4.2 +
    w('ginger') * 3.0 +
    w('turmeric') * 2.4 +
    Math.min(2.5, copaibaDropsPerKg * 0.35) +
    customSpice * 0.35;

  // Fluidity / Silkiness (inversely related to dry non-fat load, directly tied to native lipid phase)
  const fluidityRaw =
    5.0 +
    (totalFatPct - 35.0) * 0.65 -
    Math.max(0, dryNonFatPct - 28.0) * 0.45 -
    Math.max(0, botanicalPowderPct - 2.5) * 0.35;

  const flavorRadar: LabFlavorRadar = {
    bitterness: round1(clamp(bitternessRaw, 0.5, 10)),
    sweetness: round1(clamp(sweetnessRaw, 0, 10)),
    acidity: round1(clamp(acidityRaw, 0.5, 10)),
    spiceAroma: round1(clamp(spiceAromaRaw, 0.5, 10)),
    fluiditySilk: round1(clamp(fluidityRaw, 0.5, 10)),
  };

  // Nutrition calculation (weighted per 100g, then *0.2 for 20g serving)
  const addNut = (acc: LabNutrition, nut: LabNutrition, weightFraction: number) => {
    acc.kcal += nut.kcal * weightFraction;
    acc.fat += nut.fat * weightFraction;
    acc.satFat += nut.satFat * weightFraction;
    acc.carbs += nut.carbs * weightFraction;
    acc.sugars += nut.sugars * weightFraction;
    acc.fiber += nut.fiber * weightFraction;
    acc.protein += nut.protein * weightFraction;
    acc.sodiumMg += nut.sodiumMg * weightFraction;
  };

  const nut100Raw: LabNutrition = {
    kcal: 0,
    fat: 0,
    satFat: 0,
    carbs: 0,
    sugars: 0,
    fiber: 0,
    protein: 0,
    sodiumMg: 0,
  };
  addNut(nut100Raw, nibsIngredient.nutrition_per_100g, cacaoPct / 100);
  for (const row of evaluatedItems) {
    addNut(nut100Raw, row.ingredient.nutrition_per_100g, row.weightPct / 100);
  }

  const nutritionPer100g: LabNutrition = {
    kcal: Math.round(nut100Raw.kcal),
    fat: round1(nut100Raw.fat),
    satFat: round1(nut100Raw.satFat),
    carbs: round1(nut100Raw.carbs),
    sugars: round1(nut100Raw.sugars),
    fiber: round1(nut100Raw.fiber),
    protein: round1(nut100Raw.protein),
    sodiumMg: Math.round(nut100Raw.sodiumMg),
  };

  const nutritionPer20g: LabNutrition = {
    kcal: Math.round(nut100Raw.kcal * 0.2),
    fat: round1(nut100Raw.fat * 0.2),
    satFat: round1(nut100Raw.satFat * 0.2),
    carbs: round1(nut100Raw.carbs * 0.2),
    sugars: round1(nut100Raw.sugars * 0.2),
    fiber: round1(nut100Raw.fiber * 0.2),
    protein: round1(nut100Raw.protein * 0.2),
    sodiumMg: Math.round(nut100Raw.sodiumMg * 0.2),
  };

  // Economics (TZ Section 5.3)
  const nibsEffectivePricePerKgUsd = resolveEffectiveNibsPricePerKg(
    draft.nibsPriceInputUsd,
    draft.nibsPriceIsWholeBean,
    settings.winnow_loss_pct,
  );
  const nibsCostBatchUsd = (nibsMassG / 1000) * nibsEffectivePricePerKgUsd;
  const additivesCostBatchUsd = evaluatedItems.reduce((sum, i) => sum + i.costUsd, 0);
  const rawCostBatchUsd = nibsCostBatchUsd + additivesCostBatchUsd;
  const rawCostPerKgUsd = totalMassKg > 0 ? rawCostBatchUsd / totalMassKg : 0;
  const processLossRate = Math.max(0, settings.process_loss_pct) / 100;
  const processLossPerKgUsd = rawCostPerKgUsd * processLossRate;
  const energyPerKgUsd = Math.max(0, settings.energy_overhead_per_kg_usd);
  const packagingPerKgUsd = Math.max(0, settings.packaging_label_per_kg_usd);
  const cogsPerKgUsd = rawCostPerKgUsd * (1 + processLossRate) + energyPerKgUsd + packagingPerKgUsd;
  const cogsBatchUsd = cogsPerKgUsd * totalMassKg;

  const d2cPricePerKgUsd = Math.max(
    1,
    Number.isFinite(draft.targetD2cPricePerKgUsd) ? draft.targetD2cPricePerKgUsd : 100,
  );
  const d2cMarginPerKgUsd = d2cPricePerKgUsd - cogsPerKgUsd;
  const d2cMarginPct = d2cPricePerKgUsd > 0 ? (d2cMarginPerKgUsd / d2cPricePerKgUsd) * 100 : 0;

  // B2B = -40% fixed discount from lot D2C price (TZ Section 5.3)
  const b2bPricePerKgUsd = round2(d2cPricePerKgUsd * 0.6);
  const b2bMarginPerKgUsd = b2bPricePerKgUsd - cogsPerKgUsd;
  const b2bMarginPct = b2bPricePerKgUsd > 0 ? (b2bMarginPerKgUsd / b2bPricePerKgUsd) * 100 : 0;

  const priceDerivedRarity = resolveLotCategoryIdByPrice(d2cPricePerKgUsd);
  const estimatedBlocksCount = Math.max(1, Math.round(totalMassG / 500));
  const estimatedBatchRevenueD2cUsd = d2cPricePerKgUsd * totalMassKg;
  const estimatedBatchRevenueB2bUsd = b2bPricePerKgUsd * totalMassKg;

  const economics: LabEconomics = {
    nibsEffectivePricePerKgUsd,
    nibsCostBatchUsd: round2(nibsCostBatchUsd),
    additivesCostBatchUsd: round2(additivesCostBatchUsd),
    rawCostBatchUsd: round2(rawCostBatchUsd),
    rawCostPerKgUsd: round2(rawCostPerKgUsd),
    processLossPerKgUsd: round2(processLossPerKgUsd),
    energyPerKgUsd: round2(energyPerKgUsd),
    packagingPerKgUsd: round2(packagingPerKgUsd),
    cogsPerKgUsd: round2(cogsPerKgUsd),
    cogsBatchUsd: round2(cogsBatchUsd),
    d2cPricePerKgUsd: round2(d2cPricePerKgUsd),
    d2cMarginPerKgUsd: round2(d2cMarginPerKgUsd),
    d2cMarginPct: round1(d2cMarginPct),
    b2bPricePerKgUsd,
    b2bMarginPerKgUsd: round2(b2bMarginPerKgUsd),
    b2bMarginPct: round1(b2bMarginPct),
    priceDerivedRarity,
    estimatedBlocksCount,
    estimatedBatchRevenueD2cUsd: round2(estimatedBatchRevenueD2cUsd),
    estimatedBatchRevenueB2bUsd: round2(estimatedBatchRevenueB2bUsd),
  };

  // Clean Label ES/EN Texts
  const texts = generateCleanLabelTexts({
    cacaoPct,
    nibsMassG,
    nibsIngredient,
    evaluatedItems,
    flavorRadar,
    synergyCircuits: circuits,
    rarityTier: draft.rarityTier,
  });

  // Compliance & Thermolabile detection
  const privateActive = evaluatedItems.filter(
    (item) => item.amountGrams > 0 && item.ingredient.private_lab_only,
  );
  const hasPrivateLabOnly = privateActive.length > 0;
  const privateIngredientNamesRu = privateActive.map((item) => item.ingredient.name_ru);
  const hasThermolabileItems = evaluatedItems.some(
    (item) => item.amountGrams > 0 && item.ingredient.addition_stage === 'thermo_36',
  );

  // Warning counts & overall status
  const warningCounts = { info: 0, warning: 0, critical: 0 };
  for (const warn of warnings) {
    warningCounts[warn.level] += 1;
  }
  const overallStatus: 'ok' | 'warning' | 'critical' =
    warningCounts.critical > 0 || rheologyZone === 'critical'
      ? 'critical'
      : warningCounts.warning > 0 || rheologyZone === 'viscous'
        ? 'warning'
        : 'ok';

  const nibsLimits = nibsIngredient.limits;
  const nibsZone: 'optimal' | 'caution' | 'exceeded' =
    cacaoPct < (nibsLimits.hardMinPct ?? 60)
      ? 'exceeded'
      : cacaoPct >= nibsLimits.optMinPct && cacaoPct <= nibsLimits.optMaxPct
        ? 'optimal'
        : 'caution';

  return {
    nibsMassG: round1(nibsMassG),
    totalMassG: round1(totalMassG),
    totalMassKg: round3(totalMassKg),
    cacaoPct: round1(cacaoPct),
    nibsFatContributionPct: round1(nibsFatContributionPct),
    totalFatPct: round1(totalFatPct),
    dryNonFatPct: round1(dryNonFatPct),
    botanicalPowderPct: round2(botanicalPowderPct),
    copaibaDropsTotal,
    copaibaDropsPerKg: round2(copaibaDropsPerKg),
    rheologyZone,
    millLoadStatus,
    millLoadPct,
    nibsLimits,
    nibsZone,
    evaluatedItems,
    warnings,
    overallStatus,
    warningCounts,
    nativeActives20g,
    synergyCircuits: circuits,
    synergyIndex,
    effectProfileSummaryRu,
    flavorRadar,
    nutritionPer100g,
    nutritionPer20g,
    economics,
    texts,
    hasPrivateLabOnly,
    privateIngredientNamesRu,
    hasThermolabileItems,
  };
}

function statusLabelRu(status: LabCircuitStatus): string {
  switch (status) {
    case 'optimal':
      return 'Оптимум';
    case 'partial':
      return 'Частичный';
    case 'overload':
      return 'Перегрузка';
    default:
      return 'Не активен';
  }
}

function buildEffectSummaryRu(params: {
  circuits: LabSynergyCircuit[];
  cacaoPct: number;
  wPanela: number;
  wGuayusa: number;
  wLionsMane: number;
  wRdFungi: number;
  synergyIndex: number;
}): string {
  const optimalCodes = new Set(
    params.circuits.filter((c) => c.status === 'optimal').map((c) => c.id),
  );
  if (params.wRdFungi > 0) {
    return 'Закрытый R&D-контур нейропластичности с низкотемпературным вводом (36–37 °C) — только для внутреннего журнала Lab.';
  }
  if (params.wPanela === 0 && params.cacaoPct >= 95) {
    return 'Чистая церемониальная фиолетовая матрица 100%: высокая плотность эпикатехина DP1–DP7 и нативного теобромина без подсластителей.';
  }
  if (optimalCodes.size >= 5) {
    return 'Полная многоконтурная синергия INCA: устойчивый сосудисто-когнитивный фокус, пролонгация катехинов и мягкий эндоканнабиноидный баланс без кофеинового спайка.';
  }
  if (params.wLionsMane >= 0.8) {
    return 'Ноотропный профиль с ежовиком и фиолетовым какао: вазодилатация + ясная концентрация.';
  }
  if (params.wGuayusa >= 0.4) {
    return 'Бодрый ровный фокус: L-теанин и мягкий кофеин гуаюсы в связке с нативным теобромином.';
  }
  if (optimalCodes.has('SGLT1') && optimalCodes.has('TAS2R')) {
    return 'Чистый терруарный баланс: активированный транспорт флаванолов SGLT1 и шелковистое купирование горечи без лишних специй.';
  }
  if (params.synergyIndex >= 50) {
    return 'Сбалансированный функциональный лот с акцентом на нативные флаванолы фиолетового ядра.';
  }
  return 'Базовая крафтовая сборка от очищенной крупки — можно усилить контуры SGLT1/TAS2R или ботаническую синергию на вкладке «Рецепт».';
}

export function buildComputedSnapshot(
  evaluation: LabEvaluation,
  overrides?: Partial<Pick<LabGeneratedTexts, 'tastingNotesEs' | 'tastingNotesEn' | 'descriptionEs' | 'descriptionEn'>>,
): LabComputedSnapshot {
  return {
    totalMassG: evaluation.totalMassG,
    cacaoPct: evaluation.cacaoPct,
    cogsPerKgUsd: evaluation.economics.cogsPerKgUsd,
    nutritionPer100g: evaluation.nutritionPer100g,
    nutritionPer20g: evaluation.nutritionPer20g,
    ingredientsEs: evaluation.texts.ingredientsEs,
    ingredientsEn: evaluation.texts.ingredientsEn,
    tastingNotesEs: overrides?.tastingNotesEs ?? evaluation.texts.tastingNotesEs,
    tastingNotesEn: overrides?.tastingNotesEn ?? evaluation.texts.tastingNotesEn,
    descriptionEs: overrides?.descriptionEs ?? evaluation.texts.descriptionEs,
    descriptionEn: overrides?.descriptionEn ?? evaluation.texts.descriptionEn,
    synergyIndex: evaluation.synergyIndex,
    flavorRadar: evaluation.flavorRadar,
  };
}

/**
 * Builds the exact Section 7.3 `RecipeToLotPayload` for transferring a verified recipe into Section 01.
 * Throws if the recipe contains any `privateLabOnly: true` component.
 */
export function buildRecipeToLotPayload(params: {
  sourceRecipeId: string;
  draft: LabDraftInput;
  evaluation: LabEvaluation;
  overrides?: Partial<
    Pick<
      LabGeneratedTexts,
      'tastingNotesEs' | 'tastingNotesEn' | 'descriptionEs' | 'descriptionEn'
    >
  >;
}): RecipeToLotPayload {
  if (params.evaluation.hasPrivateLabOnly) {
    throw new Error('PRIVATE_LAB_ONLY_COMPLIANCE_BLOCK');
  }
  const { draft, evaluation, overrides } = params;
  return {
    sourceRecipeId: params.sourceRecipeId,
    sourceRecipeName: draft.name,
    suggestedPricePerKgUsd: evaluation.economics.d2cPricePerKgUsd,
    rarityTier: draft.rarityTier,
    cacaoPercentage: evaluation.cacaoPct,
    ingredientsEs: evaluation.texts.ingredientsEs,
    ingredientsEn: evaluation.texts.ingredientsEn,
    ingredientTags: evaluation.texts.ingredientTags,
    tastingNotesEs: overrides?.tastingNotesEs?.trim() || evaluation.texts.tastingNotesEs,
    tastingNotesEn: overrides?.tastingNotesEn?.trim() || evaluation.texts.tastingNotesEn,
    descriptionEs: overrides?.descriptionEs?.trim() || evaluation.texts.descriptionEs,
    descriptionEn: overrides?.descriptionEn?.trim() || evaluation.texts.descriptionEn,
    nutritionPer100g: evaluation.nutritionPer100g,
    nutritionPer20g: evaluation.nutritionPer20g,
    cogsPerKgUsd: evaluation.economics.cogsPerKgUsd,
    batchCogsUsd: evaluation.economics.cogsBatchUsd,
    totalMassG: evaluation.totalMassG,
    almacenBatchId: draft.almacenBatchId,
  };
}
