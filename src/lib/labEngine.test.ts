import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LabDraftInput } from '../types/lab';
import { DEFAULT_LAB_SETTINGS } from '../types/lab';
import {
  buildRecipeToLotPayload,
  evaluateLabRecipe,
  gramsForTargetBatchPct,
  resolveEffectiveNibsPricePerKg,
  scaleRecipeToTargetBatch,
} from './labEngine';
import { buildTemplateItemsFromNibs, SEED_INGREDIENTS } from './seedIngredients';

function makeBaseDraft(overrides: Partial<LabDraftInput> = {}): LabDraftInput {
  return {
    name: 'Napurak Test',
    status: 'draft',
    linkedLotId: null,
    almacenBatchId: null,
    nibsMassG: 2000,
    nibsPriceInputUsd: 22,
    nibsPriceIsWholeBean: true,
    rarityTier: 'clasico',
    nibsSensory: { bitterness: 3, astringency: 3, acidity: 3 },
    items: [],
    targetD2cPricePerKgUsd: 100,
    productionLog: {
      checkedIngredientIds: [],
      completedSteps: [],
      operatorNotes: '',
    },
    ...overrides,
  };
}

describe('ORO PÚRPURA 2.1 Seed Pool Compliance', () => {
  it('contains all 15 standard ingredients with zero added butter, milk, or vella', () => {
    assert.equal(SEED_INGREDIENTS.length, 15);
    const ids = new Set(SEED_INGREDIENTS.map((i) => i.id));
    for (const required of [
      'purple_nibs',
      'panela',
      'sea_salt',
      'vanilla',
      'maca',
      'hibiscus',
      'guayusa',
      'ishpingo',
      'black_pepper',
      'moringa',
      'copaiba',
      'turmeric',
      'ginger',
      'lions_mane',
      'rd_thermo_fungi',
    ]) {
      assert.equal(ids.has(required), true, `Missing seed ingredient: ${required}`);
    }
    for (const ing of SEED_INGREDIENTS) {
      assert.equal(/butter|manteca|milk|leche|vella|cascarilla/i.test(ing.id), false);
      assert.equal(ing.id.startsWith('pf'), false);
    }
    const rd = SEED_INGREDIENTS.find((i) => i.id === 'rd_thermo_fungi');
    assert.equal(rd?.private_lab_only, true);
    assert.equal(rd?.addition_stage, 'thermo_36');
  });
});

describe('labEngine — Core Mass, Drops, Fat Phase, Nutrition, COGS & B2B', () => {
  it('computes Edition Pura (70% nibs) masses, baker %, fat phase, nutrition, and COGS accurately', () => {
    const items = buildTemplateItemsFromNibs('edicion_pura', 2100, DEFAULT_LAB_SETTINGS);
    const draft = makeBaseDraft({
      nibsMassG: 2100,
      items,
      targetD2cPricePerKgUsd: 130,
      rarityTier: 'seleccion',
    });
    const res = evaluateLabRecipe(draft, SEED_INGREDIENTS, DEFAULT_LAB_SETTINGS);

    assert.equal(res.totalMassG, 3000);
    assert.equal(res.cacaoPct, 70);
    assert.equal(res.totalFatPct, 37.1);
    assert.equal(res.dryNonFatPct, 30);
    assert.equal(res.rheologyZone, 'optimal');

    const panela = res.evaluatedItems.find((i) => i.ingredient.id === 'panela')!;
    assert.equal(panela.amountGrams, 870);
    assert.equal(Math.round(panela.weightPct * 10) / 10, 29.0);
    assert.equal(Math.round(panela.bakersPct * 10) / 10, 41.4);

    // Winnowing loss 13.5%: $22 / 0.865 = $25.43/kg
    assert.equal(resolveEffectiveNibsPricePerKg(22, true, 13.5), 25.43);
    assert.equal(resolveEffectiveNibsPricePerKg(25, false, 13.5), 25);
    assert.equal(res.economics.nibsEffectivePricePerKgUsd, 25.43);

    // COGS/kg includes raw * 1.02 + $1.16 energy + $1.15 pack
    assert.ok(res.economics.cogsPerKgUsd > 20 && res.economics.cogsPerKgUsd < 24);
    // B2B = -40% of $130 = $78.00
    assert.equal(res.economics.b2bPricePerKgUsd, 78);
    assert.equal(res.economics.priceDerivedRarity, 'seleccion');

    // Nutrition sanity check matching Tech Cards 2.0 (~532 kcal / 100g, ~106 kcal / 20g)
    assert.ok(res.nutritionPer100g.kcal >= 520 && res.nutritionPer100g.kcal <= 555);
    assert.ok(res.nutritionPer20g.kcal >= 100 && res.nutritionPer20g.kcal <= 115);
    assert.ok(res.nutritionPer100g.sodiumMg >= 165 && res.nutritionPer100g.sodiumMg <= 205);
  });

  it('calculates copaiba drops at 50 drops/g and INCA Synergy all-circuit activation', () => {
    const items = buildTemplateItemsFromNibs('edicion_alquimia', 2010, DEFAULT_LAB_SETTINGS);
    const draft = makeBaseDraft({
      nibsMassG: 2010,
      items,
      rarityTier: 'seleccion',
      targetD2cPricePerKgUsd: 130,
    });
    const res = evaluateLabRecipe(draft, SEED_INGREDIENTS, DEFAULT_LAB_SETTINGS);

    assert.equal(res.cacaoPct, 67);
    assert.equal(res.copaibaDropsTotal, 15);
    assert.equal(Math.round(res.copaibaDropsPerKg), 5);

    const copaiba = res.evaluatedItems.find((i) => i.ingredient.id === 'copaiba')!;
    assert.equal(copaiba.dropsCount, 15);
    assert.equal(Math.round(copaiba.amountGrams * 100) / 100, 0.3);

    // All 7 circuits should be optimal on INCA Synergy
    const optimalCount = res.synergyCircuits.filter((c) => c.status === 'optimal').length;
    assert.equal(optimalCount, 7, `Expected 7 optimal circuits, got ${optimalCount}`);
    assert.ok(res.synergyIndex >= 90);
  });

  it('scales recipe cleanly in target_total batch mode and target % helper', () => {
    const items = buildTemplateItemsFromNibs('edicion_pura', 1400, DEFAULT_LAB_SETTINGS);
    const scaled = scaleRecipeToTargetBatch({
      targetTotalMassG: 4000,
      targetCacaoPct: 70,
      currentItems: items,
      ingredients: SEED_INGREDIENTS,
      settings: DEFAULT_LAB_SETTINGS,
    });
    assert.equal(scaled.nibsMassG, 2800);
    const evalScaled = evaluateLabRecipe(
      makeBaseDraft({ nibsMassG: scaled.nibsMassG, items: scaled.items }),
      SEED_INGREDIENTS,
      DEFAULT_LAB_SETTINGS,
    );
    assert.equal(Math.round(evalScaled.totalMassG), 4000);
    assert.equal(evalScaled.cacaoPct, 70);

    const gFor10Pct = gramsForTargetBatchPct(10, 900);
    assert.equal(Math.round(gFor10Pct), 100);
  });
});

describe('labEngine — All 10 Dynamic Guardrails & Compliance Block', () => {
  it('Rule 1: warns on viscous matrix (>32% dry) and triggers critical Sugar Seizing (>35% dry)', () => {
    const viscous = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1340,
        items: [{ ingredientId: 'panela', amountGrams: 660 }], // 33% dry
      }),
    );
    assert.equal(viscous.rheologyZone, 'viscous');
    assert.ok(viscous.warnings.some((w) => w.id === 'rule1_high_viscosity' && w.level === 'warning'));

    const critical = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1200,
        items: [{ ingredientId: 'panela', amountGrams: 800 }], // 40% dry, 31.8% fat
      }),
    );
    assert.equal(critical.rheologyZone, 'critical');
    assert.equal(critical.overallStatus, 'critical');
    assert.ok(critical.warnings.some((w) => w.id === 'rule1_sugar_seizing' && w.level === 'critical'));
  });

  it('Rule 2: triggers Rarity Guard for Reserva/Edicion with >1.5% bright spices or >2 copaiba drops/kg', () => {
    const res = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        rarityTier: 'reserva',
        items: [
          { ingredientId: 'panela', amountGrams: 540 },
          { ingredientId: 'hibiscus', amountGrams: 24 },
          { ingredientId: 'ishpingo', amountGrams: 12 },
          { ingredientId: 'black_pepper', amountGrams: 10 },
        ],
      }),
    );
    assert.ok(res.warnings.some((w) => w.id === 'rule2_rarity_guard' && w.level === 'warning'));

    const resCopaiba = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1000,
        rarityTier: 'edicion',
        items: [{ ingredientId: 'copaiba', amountGrams: 0.1, dropsCount: 5 }], // 5 drops/kg > 2
      }),
    );
    assert.ok(resCopaiba.warnings.some((w) => w.id === 'rule2_rarity_guard'));
  });

  it('Rule 3: adapts dynamic limits and warnings to Bitterness, Astringency, and Acidity scales', () => {
    const highAcid = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        nibsSensory: { bitterness: 4, astringency: 4, acidity: 5 },
        items: [
          { ingredientId: 'panela', amountGrams: 560 },
          { ingredientId: 'hibiscus', amountGrams: 24 }, // ~1.2% > 0.8% and > 1.0%
          { ingredientId: 'sea_salt', amountGrams: 4 }, // 0.2% < 0.35%
          { ingredientId: 'guayusa', amountGrams: 10 },
        ],
      }),
    );
    assert.ok(highAcid.warnings.some((w) => w.id === 'rule3_high_acidity_hibiscus'));
    assert.ok(highAcid.warnings.some((w) => w.id === 'rule3_high_bitterness_salt'));
    assert.ok(highAcid.warnings.some((w) => w.id === 'rule3_high_astringency_round'));
    assert.ok(highAcid.warnings.some((w) => w.id === 'rule3_high_astringency_hibiscus'));

    const hib = highAcid.evaluatedItems.find((i) => i.ingredient.id === 'hibiscus')!;
    assert.equal(hib.dynamicLimits.optMinPct, 0.3);
    assert.equal(hib.dynamicLimits.optMaxPct, 0.7);

    const salt = highAcid.evaluatedItems.find((i) => i.ingredient.id === 'sea_salt')!;
    assert.equal(salt.dynamicLimits.optMinPct, 0.45);
    assert.equal(salt.dynamicLimits.optMaxPct, 0.55);

    const guayusa = highAcid.evaluatedItems.find((i) => i.ingredient.id === 'guayusa')!;
    assert.equal(guayusa.dynamicLimits.hardMaxPct, 1.05); // 1.5 * 0.7
  });

  it('Rule 4: guides SGLT1 salt pairing and recognizes 100% unsweetened ceremonial mode', () => {
    const noSalt = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        items: [{ ingredientId: 'panela', amountGrams: 600 }],
      }),
    );
    assert.ok(noSalt.warnings.some((w) => w.id === 'rule4_sglt1_salt_needed'));

    const pure100 = evaluateLabRecipe(makeBaseDraft({ nibsMassG: 1500, items: [] }));
    assert.ok(pure100.warnings.some((w) => w.id === 'rule4_unsweetened_ceremonial'));
  });

  it('Rule 5 & Rule 6: enforces UGT1A9/10 pepper pairing and TRPV1 pungency warning', () => {
    const turmericAlone = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        items: [
          { ingredientId: 'panela', amountGrams: 580 },
          { ingredientId: 'turmeric', amountGrams: 16 },
        ],
      }),
    );
    assert.ok(turmericAlone.warnings.some((w) => w.id === 'rule5_turmeric_needs_pepper'));

    const rdLowPepper = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        items: [
          { ingredientId: 'panela', amountGrams: 540 },
          { ingredientId: 'rd_thermo_fungi', amountGrams: 30 },
          { ingredientId: 'black_pepper', amountGrams: 5 }, // 0.25% < 0.40%
        ],
      }),
    );
    assert.ok(rdLowPepper.warnings.some((w) => w.id === 'rule5_rd_fungi_needs_pepper'));
    assert.equal(rdLowPepper.hasPrivateLabOnly, true);
    assert.equal(rdLowPepper.hasThermolabileItems, true);

    const spicy = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        items: [
          { ingredientId: 'panela', amountGrams: 540 },
          { ingredientId: 'black_pepper', amountGrams: 18 }, // 0.9%
          { ingredientId: 'ginger', amountGrams: 20 }, // 1.0% -> 0.9 + 0.5 = 1.4 > 1.2
        ],
      }),
    );
    assert.ok(spicy.warnings.some((w) => w.id === 'rule6_trpv1_pungency'));
  });

  it('Rules 7, 8, 9, 10: triggers guayusa, copaiba, maca/moringa, and botanical >5.5% guardrails', () => {
    const overload = evaluateLabRecipe(
      makeBaseDraft({
        nibsMassG: 1400,
        items: [
          { ingredientId: 'panela', amountGrams: 460 },
          { ingredientId: 'guayusa', amountGrams: 45 }, // >2.0% critical
          { ingredientId: 'copaiba', amountGrams: 0.6, dropsCount: 30 }, // ~15 drops/kg critical
          { ingredientId: 'maca', amountGrams: 10 }, // ~0.5% < 0.85% info
          { ingredientId: 'moringa', amountGrams: 20 }, // ~1.0% > 0.75% warning
          { ingredientId: 'lions_mane', amountGrams: 50 }, // pushes botanical powders > 5.5%
        ],
      }),
    );
    assert.ok(overload.warnings.some((w) => w.id === 'rule7_guayusa_critical' && w.level === 'critical'));
    assert.ok(overload.warnings.some((w) => w.id === 'rule8_copaiba_critical' && w.level === 'critical'));
    assert.ok(overload.warnings.some((w) => w.id === 'rule9_maca_subthreshold' && w.level === 'info'));
    assert.ok(overload.warnings.some((w) => w.id === 'rule9_moringa_high' && w.level === 'warning'));
    assert.ok(overload.warnings.some((w) => w.id === 'rule10_botanical_sandiness' && w.level === 'warning'));
    assert.ok(overload.nativeActives20g.caffeineMg > 10);
  });

  it('Clean Label rule: sorts ingredients descending, omits pharmacology jargon, and blocks privateLabOnly export', () => {
    const items = buildTemplateItemsFromNibs('edicion_alquimia', 2010, DEFAULT_LAB_SETTINGS);
    const draft = makeBaseDraft({ nibsMassG: 2010, items, targetD2cPricePerKgUsd: 130, rarityTier: 'seleccion' });
    const res = evaluateLabRecipe(draft);

    // Clean label starts with cacao + percentage and excludes pharmacology acronyms
    assert.ok(res.texts.ingredientsEs.includes('(67%)'));
    assert.ok(res.texts.ingredientsEn.includes('(67%)'));
    const combinedOutput = [
      res.texts.ingredientsEs,
      res.texts.ingredientsEn,
      res.texts.tastingNotesEs,
      res.texts.tastingNotesEn,
      res.texts.descriptionEs,
      res.texts.descriptionEn,
    ].join(' ');
    for (const forbidden of ['UGT1A9', 'UGT1A10', 'COMT', 'FAAH', 'SGLT1', 'TAS2R', 'CB2', 'chocolate artesanal', 'cura enfermedades', 'celda de 20.8']) {
      assert.equal(combinedOutput.includes(forbidden), false, `Forbidden term found in Clean Label output: ${forbidden}`);
    }

    // Valid export produces full RecipeToLotPayload
    const payload = buildRecipeToLotPayload({
      sourceRecipeId: 'uuid-test-1',
      draft,
      evaluation: res,
    });
    assert.equal(payload.sourceRecipeId, 'uuid-test-1');
    assert.equal(payload.suggestedPricePerKgUsd, 130);
    assert.equal(payload.cacaoPercentage, 67);
    assert.ok(payload.ingredientTags.includes('Panela orgánica'));
    assert.ok(payload.ingredientTags.includes('Copaiba'));

    // Private R&D ingredient blocks public export
    const rdDraft = makeBaseDraft({
      nibsMassG: 1400,
      items: [
        { ingredientId: 'panela', amountGrams: 540 },
        { ingredientId: 'rd_thermo_fungi', amountGrams: 30 },
      ],
    });
    const rdEval = evaluateLabRecipe(rdDraft);
    assert.equal(rdEval.hasPrivateLabOnly, true);
    assert.throws(
      () => buildRecipeToLotPayload({ sourceRecipeId: 'uuid-rd', draft: rdDraft, evaluation: rdEval }),
      /PRIVATE_LAB_ONLY_COMPLIANCE_BLOCK/,
    );
  });
});
