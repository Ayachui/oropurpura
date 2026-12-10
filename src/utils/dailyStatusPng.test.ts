import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { InventoryConfig, InventoryLot } from '../types/inventory';
import {
  BENEFIT_SLIDES,
  CURATED_STATUS_IMAGES,
  ORIGIN_SLIDES,
  PRODUCT_SLIDES,
  STATUS_DESIGN_STYLES,
  buildDailyPackWhatsAppCopy,
  buildLotDropPackPlan,
  buildSlideWhatsAppCaption,
  generateRandomDailyPackPlan,
  getAllowedStylesForSlide,
  getDefaultDailySelection,
  getDefaultDailyStyles,
  getNextDailySelection,
  pickFactSafeImageForSlide,
  rerollSinglePillar,
  resolveLiveInventorySnapshot,
  type DailyStatusPackPlan,
} from './dailyStatusPng';
import { SOCIAL_SCENE_PRESETS } from './equatorialHelioPrompts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(__dirname, '../../public');

const CONFIG: InventoryConfig = {
  whatsappPhone: '593989857135',
  pricePerGramUsd: 0.1,
  b2bMinKgPerMonth: 3,
  googleSheetsCsvUrl: '',
};

const SAMPLE_LOTS: InventoryLot[] = [
  {
    lotId: 'LOTE #01',
    active: true,
    pricePerKgUsd: 100,
    category: 'clasico',
    title: {
      es: 'Cosecha Napurak - Sinergia Ancestral',
      en: 'Napurak Harvest - Ancestral Synergy',
    },
    origin: { es: 'Zamora-Chinchipe', en: 'Zamora-Chinchipe' },
    altitude: '1,150 m s.n.m.',
    harvestDate: { es: 'Noviembre 2026', en: 'November 2026' },
    tastingNotes: { es: 'Mora silvestre y especias', en: 'Wild blackberry & spices' },
    formula: { es: '70% cacao púrpura vivo pelado', en: '70% living purple cacao' },
    tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
    blocks: [
      { blockId: '#01-01', weight_g: 178, status: 'vendido' },
      { blockId: '#01-02', weight_g: 340, status: 'disponible' },
      { blockId: '#01-03', weight_g: 570, status: 'disponible' },
      { blockId: '#01-04', weight_g: 673, status: 'disponible' },
    ],
  },
];

function makeDeterministicRng(seed = 1234567): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('dailyStatusPng - 4 editorial styles, 24 concise slides, fact-safe randomizer & live captions', () => {
  it('provides 8 concise bilingual slides per pillar (24 total), 4 editorial styles, 16 curated assets, and 6 social presets', () => {
    assert.equal(PRODUCT_SLIDES.length, 8);
    assert.equal(BENEFIT_SLIDES.length, 8);
    assert.equal(ORIGIN_SLIDES.length, 8);
    assert.equal(STATUS_DESIGN_STYLES.length, 4);
    assert.equal(CURATED_STATUS_IMAGES.length, 16);
    assert.equal(SOCIAL_SCENE_PRESETS.length, 6);

    const allSlides = [...PRODUCT_SLIDES, ...BENEFIT_SLIDES, ...ORIGIN_SLIDES];
    assert.equal(new Set(allSlides.map((s) => s.id)).size, 24);

    for (const pillarGroup of [PRODUCT_SLIDES, BENEFIT_SLIDES, ORIGIN_SLIDES]) {
      assert.ok(
        pillarGroup.some((s) => s.audience === 'prospect'),
        `Pillar ${pillarGroup[0].pillar} must contain prospect slides`,
      );
      assert.ok(
        pillarGroup.some((s) => s.audience === 'client'),
        `Pillar ${pillarGroup[0].pillar} must contain client slides`,
      );
    }

    for (const slide of allSlides) {
      assert.ok(['prospect', 'client', 'both'].includes(slide.audience));
      assert.ok(slide.allowedImages.length >= 1, `${slide.id} missing allowedImages`);
      assert.equal(
        slide.allowedImages.includes(slide.image),
        true,
        `${slide.id} default image must be in allowedImages`,
      );

      for (const lang of ['es', 'en'] as const) {
        const c = slide[lang];
        assert.ok(c.heroStat.trim().length > 0, `${slide.id}.${lang} missing heroStat`);
        assert.ok(c.statLabel.trim().length > 0, `${slide.id}.${lang} missing statLabel`);
        assert.ok(c.ctaText.trim().length > 0 && c.ctaText.length <= 54, `${slide.id}.${lang} CTA too long`);
        assert.ok(
          c.body.trim().length > 0 && c.body.length <= 135,
          `${slide.id}.${lang} body too long (${c.body.length} chars): "${c.body}"`,
        );
      }
    }

    for (const preset of SOCIAL_SCENE_PRESETS) {
      assert.ok(
        preset.templateMode === 'hero_scroll' ||
          preset.templateMode === 'ritual_lifestyle' ||
          preset.templateMode === 'lot_card',
      );
      assert.ok(preset.customAngle.length <= 180);
    }
  });

  it('references only existing images on disk under public/ without banned macro bean or bee imagery', () => {
    const verticalCount = CURATED_STATUS_IMAGES.filter((img) => img.aspect === '9:16').length;
    assert.equal(verticalCount, 8);

    const bannedSubstrings = [
      'knife-shavings',
      'wa-two-technologies',
      'wa-melipona',
      'glassy-fracture',
      'bg-diferencia',
      'bg-beneficios',
      'ruby-lavender-elixir',
    ];

    const allSlides = [...PRODUCT_SLIDES, ...BENEFIT_SLIDES, ...ORIGIN_SLIDES];
    const allRefs = new Set<string>([
      ...CURATED_STATUS_IMAGES.map((i) => i.src),
      ...allSlides.map((s) => s.image),
      ...allSlides.flatMap((s) => s.allowedImages),
    ]);

    for (const relPath of allRefs) {
      for (const banned of bannedSubstrings) {
        assert.equal(
          relPath.includes(banned),
          false,
          `Removed image (${banned}) should not appear: ${relPath}`,
        );
      }
      const absPath = resolve(PUBLIC_DIR, relPath.replace(/^\//, ''));
      assert.equal(existsSync(absPath), true, `Missing asset on disk: ${absPath}`);
    }

    const pollinatorSlide = ORIGIN_SLIDES[1];
    assert.equal(pollinatorSlide.id, 'origin-pollinators');
    assert.deepEqual(pollinatorSlide.allowedImages, [
      '/images/helio-v2/wa-forcipomyia-pollinator-9x16.jpg',
    ]);
    assert.match(pollinatorSlide.es.body + pollinatorSlide.es.statusCaption, /Forcipomyia/i);
    assert.match(pollinatorSlide.en.body + pollinatorSlide.en.statusCaption, /Forcipomyia/i);
  });

  it('stress-tests fact-safe randomization across 60 packs for aspect compatibility, style diversity, and conflict avoidance', () => {
    const rng = makeDeterministicRng(20261209);
    const curatedBySrc = new Map(CURATED_STATUS_IMAGES.map((img) => [img.src, img]));
    const lightStyles = new Set(['porcelain_poster', 'editorial_metric']);
    const validStyles = new Set(STATUS_DESIGN_STYLES.map((s) => s.id));
    const soldOutLots: InventoryLot[] = [
      {
        ...SAMPLE_LOTS[0],
        blocks: SAMPLE_LOTS[0].blocks.map((b) => ({ ...b, status: 'vendido' as const })),
      },
    ];

    let prev: DailyStatusPackPlan | undefined;
    for (let i = 0; i < 60; i += 1) {
      const lotsArg = i % 2 === 0 ? SAMPLE_LOTS : soldOutLots;
      const plan = generateRandomDailyPackPlan(lotsArg, CONFIG, prev, rng);

      const pSlide = PRODUCT_SLIDES[plan.selection.productIndex];
      const bSlide = BENEFIT_SLIDES[plan.selection.benefitIndex];
      const oSlide = ORIGIN_SLIDES[plan.selection.originIndex];

      if (prev) {
        assert.notEqual(plan.selection.productIndex, prev.selection.productIndex);
        assert.notEqual(plan.selection.benefitIndex, prev.selection.benefitIndex);
        assert.notEqual(plan.selection.originIndex, prev.selection.originIndex);
      }

      // Prevent duplicate topics in a pack
      assert.equal(
        pSlide.id === 'product-b2b' && oSlide.id === 'origin-b2b-ecuador',
        false,
        'Should never pair product-b2b and origin-b2b-ecuador together',
      );
      assert.equal(
        pSlide.id === 'product-live-drop' && oSlide.id === 'origin-reserve',
        false,
        'Should never pair product-live-drop and origin-reserve together',
      );

      // Style constraints
      const chosenStyles = [plan.styles.product, plan.styles.benefit, plan.styles.origin];
      assert.equal(new Set(chosenStyles).size, 3, 'Pack must have 3 distinct styles');
      for (const s of chosenStyles) {
        assert.equal(validStyles.has(s), true, `Unknown style: ${s}`);
      }
      assert.ok(
        chosenStyles.some((s) => lightStyles.has(s)),
        'Pack must include at least 1 light editorial card',
      );
      assert.ok(
        chosenStyles.some((s) => !lightStyles.has(s)),
        'Pack must include at least 1 dark or atmospheric card',
      );

      // Image & aspect safety
      const pairs = [
        { slide: pSlide, style: plan.styles.product, img: plan.images.product },
        { slide: bSlide, style: plan.styles.benefit, img: plan.images.benefit },
        { slide: oSlide, style: plan.styles.origin, img: plan.images.origin },
      ];
      for (const { slide, style, img } of pairs) {
        assert.equal(
          slide.allowedImages.includes(img),
          true,
          `Image ${img} is not allowed for slide ${slide.id}`,
        );
        assert.equal(
          getAllowedStylesForSlide(slide).includes(style),
          true,
          `Style ${style} is not allowed for slide ${slide.id}`,
        );
        if (style === 'atmospheric_story') {
          const meta = curatedBySrc.get(img);
          assert.ok(
            meta && (meta.aspect === '9:16' || meta.aspect === '3:4'),
            `atmospheric_story requires 9:16 or 3:4 image, got ${img} (${meta?.aspect})`,
          );
        }
      }

      prev = plan;
    }

    // Verify per-pillar reroll and lot drop planner
    const dropPlan = buildLotDropPackPlan(SAMPLE_LOTS, CONFIG, 'LOTE #01', rng);
    assert.equal(PRODUCT_SLIDES[dropPlan.selection.productIndex].id, 'product-live-drop');
    assert.equal(dropPlan.styles.product, 'editorial_metric');
    assert.equal(
      PRODUCT_SLIDES[dropPlan.selection.productIndex].allowedImages.includes(dropPlan.images.product),
      true,
    );

    const rerolledLook = rerollSinglePillar('origin', dropPlan, SAMPLE_LOTS, CONFIG, 'look', rng);
    assert.equal(rerolledLook.selection.originIndex, dropPlan.selection.originIndex);
    assert.notEqual(rerolledLook.styles.origin, dropPlan.styles.origin);
    const oSlide = ORIGIN_SLIDES[rerolledLook.selection.originIndex];
    assert.equal(oSlide.allowedImages.includes(rerolledLook.images.origin), true);

    const rerolledSlide = rerollSinglePillar('benefit', dropPlan, SAMPLE_LOTS, CONFIG, 'slide', rng);
    assert.notEqual(rerolledSlide.selection.benefitIndex, dropPlan.selection.benefitIndex);
    const bSlide = BENEFIT_SLIDES[rerolledSlide.selection.benefitIndex];
    assert.equal(bSlide.allowedImages.includes(rerolledSlide.images.benefit), true);

    // pickFactSafeImageForSlide exclude check
    const excluded = pickFactSafeImageForSlide(
      PRODUCT_SLIDES[0],
      'porcelain_poster',
      rng,
      PRODUCT_SLIDES[0].allowedImages[0],
    );
    assert.equal(PRODUCT_SLIDES[0].allowedImages.includes(excluded), true);
  });

  it('rotates deterministic helpers cleanly and guarantees 3 distinct default styles', () => {
    const sel0 = getDefaultDailySelection(new Date('2026-12-09T12:00:00Z'));
    const sel1 = getNextDailySelection(sel0);
    assert.equal(sel1.productIndex, (sel0.productIndex + 1) % PRODUCT_SLIDES.length);
    assert.equal(sel1.benefitIndex, (sel0.benefitIndex + 1) % BENEFIT_SLIDES.length);
    assert.equal(sel1.originIndex, (sel0.originIndex + 1) % ORIGIN_SLIDES.length);

    const styles = getDefaultDailyStyles(new Date('2026-12-09T12:00:00Z'));
    assert.equal(new Set([styles.product, styles.benefit, styles.origin]).size, 3);
  });

  it('resolves live stock metrics and builds ES/EN WhatsApp captions and broadcast copy for both in-stock and sold-out states', () => {
    const snap = resolveLiveInventorySnapshot(SAMPLE_LOTS, CONFIG, 'LOTE #01');
    assert.equal(snap.totalAvailableBlocks, 3);
    assert.equal(snap.minBlockPriceFormatted, '$34.00');
    assert.equal(snap.perCupFormatted, '$2.00');
    assert.equal(snap.topAvailableBlocks.length, 3);

    const captionEs = buildSlideWhatsAppCaption(PRODUCT_SLIDES[0], CONFIG, SAMPLE_LOTS, 'es', 'LOTE #01');
    assert.match(captionEs, /3 bloques/);
    assert.match(captionEs, /\$34\.00/);
    assert.match(captionEs, /\+593 98 985 7135/);
    assert.equal(/\/kg/i.test(captionEs), false);

    const broadcastEs = buildDailyPackWhatsAppCopy(
      { productIndex: 0, benefitIndex: 0, originIndex: 0 },
      CONFIG,
      SAMPLE_LOTS,
      'es',
      'LOTE #01',
    );
    assert.match(broadcastEs, /#01-02/);
    assert.match(broadcastEs, /340 g/);
    assert.match(broadcastEs, /\$34\.00/);
    assert.equal(/\/kg/i.test(broadcastEs), false);

    const soldOutLots: InventoryLot[] = [
      {
        ...SAMPLE_LOTS[0],
        blocks: SAMPLE_LOTS[0].blocks.map((b) => ({ ...b, status: 'vendido' as const })),
      },
    ];
    const soldOutCaptionEn = buildSlideWhatsAppCaption(ORIGIN_SLIDES[0], CONFIG, soldOutLots, 'en');
    assert.match(soldOutCaptionEn, /Next fresh pressing in preparation/i);

    const soldOutBroadcastEn = buildDailyPackWhatsAppCopy(
      { productIndex: 1, benefitIndex: 2, originIndex: 1 },
      CONFIG,
      soldOutLots,
      'en',
    );
    assert.match(soldOutBroadcastEn, /priority waitlist/i);
    assert.equal(/\/kg/i.test(soldOutBroadcastEn), false);
  });
});
