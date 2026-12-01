import type { LotCategoryId } from './inventory';

export type LabIngredientCategory =
  | 'base'
  | 'balance'
  | 'botanical'
  | 'experimental'
  | 'custom';

export type LabUnitMode = 'grams' | 'drops';

export type LabAdditionStage = 'grind' | 'aroma_45' | 'thermo_36';

export type LabRecipeStatus = 'draft' | 'in_production' | 'brewed' | 'linked_to_lot';

export type LabBatchMode = 'from_nibs' | 'target_total';

export interface LabNutrition {
  kcal: number;
  fat: number;
  satFat: number;
  carbs: number;
  sugars: number;
  fiber: number;
  protein: number;
  sodiumMg: number;
}

export interface LabIngredientLimits {
  optMinPct: number;
  optMaxPct: number;
  hardMaxPct: number;
  hardMinPct?: number;
}

export interface LabTasteWeights {
  bitter: number;
  sweet: number;
  acid: number;
  spice: number;
}

export interface LabIngredient {
  id: string;
  is_system: boolean;
  private_lab_only: boolean;
  name_ru: string;
  name_es: string;
  name_en: string;
  role_ru?: string;
  category: LabIngredientCategory;
  unit_mode: LabUnitMode;
  drops_per_gram: number | null;
  addition_stage: LabAdditionStage;
  price_per_kg_usd: number;
  nutrition_per_100g: LabNutrition;
  limits: LabIngredientLimits;
  taste_weights: LabTasteWeights;
  synergy_tags: string[];
  created_at?: number;
  updated_at?: number;
}

export interface LabNibsSensory {
  bitterness: 1 | 2 | 3 | 4 | 5;
  astringency: 1 | 2 | 3 | 4 | 5;
  acidity: 1 | 2 | 3 | 4 | 5;
}

export interface LabRecipeItemInput {
  ingredientId: string;
  /** Mass in grams. For drops-mode ingredients, derived from dropsCount / dropsPerGram when dropsCount is provided. */
  amountGrams: number;
  dropsCount?: number;
}

export interface LabSettings {
  winnow_loss_pct: number;
  process_loss_pct: number;
  energy_overhead_per_kg_usd: number;
  packaging_label_per_kg_usd: number;
  copaiba_drops_per_gram: number;
  mill_capacity_g: number;
  updated_at?: number;
}

export const DEFAULT_LAB_SETTINGS: LabSettings = {
  winnow_loss_pct: 13.5,
  process_loss_pct: 2.0,
  energy_overhead_per_kg_usd: 1.16,
  packaging_label_per_kg_usd: 1.15,
  copaiba_drops_per_gram: 50,
  mill_capacity_g: 7000,
};

export interface LabProductionLog {
  checkedIngredientIds: string[];
  completedSteps: string[];
  operatorNotes: string;
  brewedAt?: number;
}

export interface LabFlavorRadar {
  bitterness: number;
  sweetness: number;
  acidity: number;
  spiceAroma: number;
  fluiditySilk: number;
}

export interface LabComputedSnapshot {
  totalMassG: number;
  cacaoPct: number;
  cogsPerKgUsd: number;
  nutritionPer100g: LabNutrition;
  nutritionPer20g: LabNutrition;
  ingredientsEs: string;
  ingredientsEn: string;
  tastingNotesEs: string;
  tastingNotesEn: string;
  descriptionEs: string;
  descriptionEn: string;
  synergyIndex: number;
  flavorRadar: LabFlavorRadar;
}

export interface LabRecipe {
  id: string;
  name: string;
  status: LabRecipeStatus;
  linked_lot_id: string | null;
  almacen_batch_id?: string | null;
  nibs_mass_g: number;
  nibs_price_input_usd: number;
  nibs_price_is_whole_bean: boolean;
  rarity_tier: LotCategoryId;
  nibs_sensory: LabNibsSensory;
  items: LabRecipeItemInput[];
  target_d2c_price_per_kg_usd: number;
  computed_snapshot: LabComputedSnapshot | null;
  production_log: LabProductionLog;
  created_at: number;
  updated_at: number;
}

export interface LabDraftInput {
  id?: string;
  name: string;
  status: LabRecipeStatus;
  linkedLotId: string | null;
  almacenBatchId: string | null;
  nibsMassG: number;
  nibsPriceInputUsd: number;
  nibsPriceIsWholeBean: boolean;
  rarityTier: LotCategoryId;
  nibsSensory: LabNibsSensory;
  items: LabRecipeItemInput[];
  targetD2cPricePerKgUsd: number;
  productionLog: LabProductionLog;
}

export type LabWarningLevel = 'info' | 'warning' | 'critical';

export interface LabWarning {
  id: string;
  rule: number;
  level: LabWarningLevel;
  title: string;
  message: string;
  ingredientId?: string;
}

export type LabSynergyCircuitId =
  | 'SGLT1'
  | 'TAS2R'
  | 'UGT1A9_10'
  | 'COMT'
  | 'FAAH'
  | 'CB2'
  | 'FLAVYLIUM';

export type LabCircuitStatus = 'inactive' | 'partial' | 'optimal' | 'overload';

export interface LabSynergyCircuit {
  id: LabSynergyCircuitId;
  code: string;
  titleRu: string;
  status: LabCircuitStatus;
  shortStatusRu: string;
  mechanismRu: string;
  tipRu: string;
}

export interface LabEvaluatedItem {
  ingredient: LabIngredient;
  amountGrams: number;
  dropsCount?: number;
  dropsPerKg?: number;
  weightPct: number;
  bakersPct: number;
  costUsd: number;
  dynamicLimits: LabIngredientLimits;
  limitZone: 'below' | 'optimal' | 'caution' | 'exceeded';
  microHints: LabWarning[];
}

export type LabRheologyZone = 'optimal' | 'viscous' | 'critical';

export interface LabNativeActives20g {
  nibsGrams20g: number;
  epicatechinMg: number;
  polyphenolsGaeMg: number;
  theobromineMg: number;
  caffeineMg: number;
}

export interface LabEconomics {
  nibsEffectivePricePerKgUsd: number;
  nibsCostBatchUsd: number;
  additivesCostBatchUsd: number;
  rawCostBatchUsd: number;
  rawCostPerKgUsd: number;
  processLossPerKgUsd: number;
  energyPerKgUsd: number;
  packagingPerKgUsd: number;
  cogsPerKgUsd: number;
  cogsBatchUsd: number;
  d2cPricePerKgUsd: number;
  d2cMarginPerKgUsd: number;
  d2cMarginPct: number;
  b2bPricePerKgUsd: number;
  b2bMarginPerKgUsd: number;
  b2bMarginPct: number;
  priceDerivedRarity: LotCategoryId;
  estimatedBlocksCount: number;
  estimatedBatchRevenueD2cUsd: number;
  estimatedBatchRevenueB2bUsd: number;
}

export interface LabGeneratedTexts {
  ingredientsEs: string;
  ingredientsEn: string;
  ingredientTags: string[];
  tastingNotesEs: string;
  tastingNotesEn: string;
  functionalProfileEs: string;
  functionalProfileEn: string;
  descriptionEs: string;
  descriptionEn: string;
}

export interface LabEvaluation {
  nibsMassG: number;
  totalMassG: number;
  totalMassKg: number;
  cacaoPct: number;
  nibsFatContributionPct: number;
  totalFatPct: number;
  dryNonFatPct: number;
  botanicalPowderPct: number;
  copaibaDropsTotal: number;
  copaibaDropsPerKg: number;
  rheologyZone: LabRheologyZone;
  millLoadStatus: 'ok' | 'underload' | 'overload';
  millLoadPct: number;
  nibsLimits: LabIngredientLimits;
  nibsZone: 'optimal' | 'caution' | 'exceeded';
  evaluatedItems: LabEvaluatedItem[];
  warnings: LabWarning[];
  overallStatus: 'ok' | 'warning' | 'critical';
  warningCounts: { info: number; warning: number; critical: number };
  nativeActives20g: LabNativeActives20g;
  synergyCircuits: LabSynergyCircuit[];
  synergyIndex: number;
  effectProfileSummaryRu: string;
  flavorRadar: LabFlavorRadar;
  nutritionPer100g: LabNutrition;
  nutritionPer20g: LabNutrition;
  economics: LabEconomics;
  texts: LabGeneratedTexts;
  hasPrivateLabOnly: boolean;
  privateIngredientNamesRu: string[];
  hasThermolabileItems: boolean;
}

/**
 * Exact Section 7.3 contract passed from Lab to Section 01 (Create Lot) in `/admin`.
 */
export interface RecipeToLotPayload {
  sourceRecipeId: string;
  sourceRecipeName: string;
  suggestedPricePerKgUsd: number;
  rarityTier: LotCategoryId;
  cacaoPercentage: number;
  ingredientsEs: string;
  ingredientsEn: string;
  ingredientTags: string[];
  tastingNotesEs: string;
  tastingNotesEn: string;
  descriptionEs: string;
  descriptionEn: string;
  nutritionPer100g: LabNutrition;
  nutritionPer20g: LabNutrition;
  cogsPerKgUsd: number;
  batchCogsUsd: number;
  totalMassG: number;
  almacenBatchId?: string | null;
}
