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

export type LabProductFormat =
  | 'paste_raw'
  | 'paste_whole'
  | 'chocolate_butter'
  | 'powder_blend';

export type LabBaseFractionId =
  | 'purple_nibs'
  | 'purple_whole_paste'
  | 'fmad_powder_12'
  | 'fmad_powder_18';

export type LabLiquidType =
  | 'none_solid'
  | 'water'
  | 'acidic_water'
  | 'plant_milk'
  | 'dairy_milk';

export type LabPillarTag = 'benefit' | 'beauty' | 'synergy' | 'flavor';

export type LabKnowledgeCategory =
  | 'fmad_tech'
  | 'biochemistry'
  | 'synergy'
  | 'rheology'
  | 'powder_physics'
  | 'terroir'
  | 'recipe_codex'
  | 'external_paper'
  | 'experiment_finding';

export type LabHypothesisStatus =
  | 'proposed'
  | 'planned'
  | 'running'
  | 'validated'
  | 'rejected'
  | 'archived';

export type LabTriggerSource =
  | 'recipe_save'
  | 'batch_brew'
  | 'tasting_delta'
  | 'almacen_lot'
  | 'chat_ai'
  | 'manual';

export type LabPatchStatus = 'pending' | 'approved' | 'rejected' | 'reverted';

export type LabPatchTargetType =
  | 'radar_offset'
  | 'ingredient_limits'
  | 'ingredient_taste'
  | 'guardrail_note'
  | 'knowledge_update';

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

export interface LabBaseActivesProfile {
  epicatechinMgPerG: number;
  procyanidinsDp2Dp7MgPerG: number;
  polyphenolsGaeMgPerG: number;
  theobromineMgPerG: number;
  caffeineMgPerG: number;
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
  base_fat_free_actives?: LabBaseActivesProfile;
  hygroscopicity_weight?: number;
  lipophilic?: boolean;
  is_base_fraction?: boolean;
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

export interface LabFlavorRadar {
  bitterness: number;
  sweetness: number;
  acidity: number;
  spiceAroma: number;
  fluiditySilk: number;
}

export interface LabCustomGuardrailNote {
  id: string;
  ruleCode: string;
  titleRu: string;
  conditionSummaryRu: string;
  active: boolean;
  appliedAt: number;
}

export interface LabCalibrationProfile {
  radarOffsets: LabFlavorRadar;
  ingredientLimitOverrides: Record<string, Partial<LabIngredientLimits>>;
  ingredientTasteOverrides: Record<string, Partial<LabTasteWeights>>;
  fractionActivesMultiplier: Record<string, number>;
  customGuardrailNotes: LabCustomGuardrailNote[];
}

export const DEFAULT_LAB_CALIBRATIONS: LabCalibrationProfile = {
  radarOffsets: {
    bitterness: 0,
    sweetness: 0,
    acidity: 0,
    spiceAroma: 0,
    fluiditySilk: 0,
  },
  ingredientLimitOverrides: {},
  ingredientTasteOverrides: {},
  fractionActivesMultiplier: {},
  customGuardrailNotes: [],
};

export interface LabSettings {
  winnow_loss_pct: number;
  process_loss_pct: number;
  energy_overhead_per_kg_usd: number;
  packaging_label_per_kg_usd: number;
  copaiba_drops_per_gram: number;
  mill_capacity_g: number;
  active_calibrations?: LabCalibrationProfile;
  updated_at?: number;
}

export const DEFAULT_LAB_SETTINGS: LabSettings = {
  winnow_loss_pct: 13.5,
  process_loss_pct: 2.0,
  energy_overhead_per_kg_usd: 1.16,
  packaging_label_per_kg_usd: 1.15,
  copaiba_drops_per_gram: 50,
  mill_capacity_g: 7000,
  active_calibrations: DEFAULT_LAB_CALIBRATIONS,
};

export interface LabProductionLog {
  checkedIngredientIds: string[];
  completedSteps: string[];
  operatorNotes: string;
  brewedAt?: number;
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
  productFormat?: LabProductFormat;
  baseFractionId?: LabBaseFractionId;
  servingSizeG?: number;
}

export interface LabRecipe {
  id: string;
  name: string;
  status: LabRecipeStatus;
  linked_lot_id: string | null;
  almacen_batch_id?: string | null;
  product_format?: LabProductFormat;
  base_fraction_id?: LabBaseFractionId;
  powder_fat_override_pct?: number | null;
  serving_size_g?: number;
  research_notes?: string;
  last_evaluation_score?: number | null;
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
  productFormat?: LabProductFormat;
  baseFractionId?: LabBaseFractionId;
  powderFatOverridePct?: number | null;
  servingSizeG?: number;
  researchNotes?: string;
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

export interface LabBioavailabilitySummary {
  servingSizeG: number;
  epicatechinNominalMg: number;
  epicatechinEffectiveMg: number;
  epicatechinMultiplier: number;
  procyanidinsDp2Dp7Mg: number;
  polyphenolsGaeMg: number;
  theobromineMg: number;
  caffeineMg: number;
  piperineMg: number;
  capsaicinMg: number;
  curcuminMultiplier: number;
  mineralMultiplier: number;
  anandamideMultiplier: number;
  cckLipidBrake: boolean;
  trpv1Active: boolean;
  appliedCalibrationsCount: number;
}

export interface LabLiquidSimulation {
  id: Exclude<LabLiquidType, 'none_solid'>;
  labelRu: string;
  estimatedPh: number;
  colorHex: string;
  colorNameRu: string;
  flavyliumStabilityPct: number;
  bioavailabilityImpactRu: string;
  recommendationRu: string;
}

export interface LabPowderMetrics {
  baseFatPct: number;
  fatFreeCocoaSolidsPct: number;
  activeConcentrationFactor: number;
  wettabilityScore: number;
  wettabilityLabelRu: string;
  sedimentRisk: 'low' | 'moderate' | 'high';
  insolubleFiberPct: number;
  hygroscopicityIndex: number;
  cakingRisk: 'low' | 'moderate' | 'high';
  storageProtocolRu: string;
  liquidProfiles: LabLiquidSimulation[];
}

export interface LabTemperingProfile {
  matrixNameRu: string;
  spiceBloomingActive: boolean;
  freeButterPct: number;
  preCoolingTempC: number;
  seedingTempC: number;
  silkPct: number;
  mixingMinutes: number;
  castingTempC: number;
  coolingTunnelTempC: string;
  coolingMinutes: number;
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
  ingredientsRu: string;
  ingredientsEs: string;
  ingredientsEn: string;
  ingredientTags: string[];
  tastingNotesRu: string;
  tastingNotesEs: string;
  tastingNotesEn: string;
  functionalProfileRu: string;
  functionalProfileEs: string;
  functionalProfileEn: string;
  descriptionRu: string;
  descriptionEs: string;
  descriptionEn: string;
}

export interface LabEvaluation {
  productFormat: LabProductFormat;
  baseFractionId: LabBaseFractionId;
  baseFractionLabelRu: string;
  servingSizeG: number;
  nibsMassG: number;
  totalMassG: number;
  totalMassKg: number;
  cacaoPct: number;
  nibsFatContributionPct: number;
  freeButterPct: number;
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
  bioavailability: LabBioavailabilitySummary;
  powderMetrics: LabPowderMetrics | null;
  temperingProfile: LabTemperingProfile | null;
  appliedCalibrationNotes: string[];
  synergyCircuits: LabSynergyCircuit[];
  synergyIndex: number;
  effectProfileSummaryRu: string;
  flavorRadar: LabFlavorRadar;
  nutritionPer100g: LabNutrition;
  nutritionPer20g: LabNutrition;
  nutritionPerServing: LabNutrition;
  economics: LabEconomics;
  texts: LabGeneratedTexts;
  hasPrivateLabOnly: boolean;
  privateIngredientNamesRu: string[];
  hasThermolabileItems: boolean;
}

export interface LabCitation {
  title: string;
  url?: string;
  pmid?: string;
  year?: string;
}

export interface LabKeyMetric {
  label: string;
  value: string;
}

export interface LabKnowledgeEntry {
  id: string;
  is_seed: boolean;
  category: LabKnowledgeCategory;
  title: string;
  summary: string;
  content_md: string;
  tags: string[];
  key_metrics: LabKeyMetric[];
  sources: LabCitation[];
  linked_recipe_ids: string[];
  confidence: 'established' | 'working' | 'hypothesis';
  created_at: number;
  updated_at: number;
}

export interface LabHypothesisRecord {
  id: string;
  title: string;
  pillar_tags: LabPillarTag[];
  status: LabHypothesisStatus;
  trigger_source: LabTriggerSource;
  trigger_summary: string;
  hypothesis_statement: string;
  control_spec: string;
  variant_spec: string;
  metrics_to_measure: string[];
  expected_outcome: string;
  linked_recipe_id?: string | null;
  almacen_batch_id?: string | null;
  external_citations: LabCitation[];
  conclusion?: string;
  created_at: number;
  updated_at: number;
}

export interface LabEvaluationScores {
  overallBalance: number;
  bitternessActual: number;
  astringencyActual: number;
  acidityActual: number;
  sweetnessActual: number;
  textureSolubility: number;
  colorBeauty: number;
  bodyEffect: number;
  commercialPotential: number;
}

export interface LabEvaluationDeltas {
  bitterness: number;
  sweetness: number;
  acidity: number;
  texture: number;
}

export interface LabEvaluationRecord {
  id: string;
  recipe_id: string;
  recipe_name: string;
  product_format: LabProductFormat;
  almacen_batch_id?: string | null;
  evaluated_at: number;
  scores: LabEvaluationScores;
  predicted_radar?: LabFlavorRadar | null;
  deltas?: LabEvaluationDeltas;
  liquid_tested?: LabLiquidType;
  voice_transcript?: string;
  operator_notes: string;
  ai_summary?: string;
  generated_patch_ids: string[];
  generated_hypothesis_ids: string[];
  created_at: number;
}

export interface LabRulePatchRecord {
  id: string;
  status: LabPatchStatus;
  source_type: 'tasting_delta' | 'chat_ai' | 'manual' | 'experiment';
  source_id?: string | null;
  title: string;
  rationale: string;
  evidence_summary: string;
  target_type: LabPatchTargetType;
  target_id: string;
  payload: Record<string, unknown>;
  previous_snapshot?: Record<string, unknown> | null;
  created_at: number;
  decided_at?: number | null;
}

export type LabChatProposedAction =
  | {
      id: string;
      type: 'apply_recipe_draft';
      label: string;
      summary: string;
      draftPatch: {
        name?: string;
        productFormat?: LabProductFormat;
        baseFractionId?: LabBaseFractionId;
        nibsMassG?: number;
        powderFatOverridePct?: number | null;
        servingSizeG?: number;
        items?: LabRecipeItemInput[];
      };
    }
  | {
      id: string;
      type: 'create_hypothesis';
      label: string;
      summary: string;
      hypothesis: {
        title: string;
        pillar_tags: LabPillarTag[];
        hypothesis_statement: string;
        control_spec: string;
        variant_spec: string;
        metrics_to_measure: string[];
        expected_outcome: string;
      };
    }
  | {
      id: string;
      type: 'save_knowledge';
      label: string;
      summary: string;
      knowledge: {
        category: LabKnowledgeCategory;
        title: string;
        summary: string;
        content_md: string;
        tags: string[];
        key_metrics: LabKeyMetric[];
        sources: LabCitation[];
      };
    }
  | {
      id: string;
      type: 'propose_patch';
      label: string;
      summary: string;
      patch: {
        title: string;
        rationale: string;
        target_type: LabPatchTargetType;
        target_id: string;
        payload: Record<string, unknown>;
      };
    };

export interface LabChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  created_at: number;
  citations?: LabCitation[];
  proposed_actions?: LabChatProposedAction[];
  applied_action_ids?: string[];
}

export interface LabChatSessionRecord {
  id: string;
  title: string;
  recipe_id?: string | null;
  messages: LabChatMessage[];
  created_at: number;
  updated_at: number;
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
