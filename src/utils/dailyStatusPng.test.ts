import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { InventoryConfig, InventoryLot } from '../types/inventory';
import {
  BENEFIT_SLIDES,
  CURATED_STATUS_IMAGES,
  DAILY_CAMPAIGN_PLAYBOOKS,
  ORIGIN_SLIDES,
  PRODUCT_SLIDES,
  STATUS_DESIGN_STYLES,
  buildDailyPackWhatsAppCopy,
  buildSlideWhatsAppCaption,
  getDefaultDailySelection,
  getDefaultDailyStyles,
  getNextDailySelection,
  resolveLiveInventorySnapshot,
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

describe('dailyStatusPng - slides, 6 styles, 16 curated assets, playbooks & live captions', () => {
  it('provides 8 bilingual slides per pillar (24 total), 6 design styles, 7 playbooks, and 6 social presets with unique IDs', () => {
    assert.equal(PRODUCT_SLIDES.length, 8);
    assert.equal(BENEFIT_SLIDES.length, 8);
    assert.equal(ORIGIN_SLIDES.length, 8);
    assert.equal(STATUS_DESIGN_STYLES.length, 6);
    assert.equal(DAILY_CAMPAIGN_PLAYBOOKS.length, 7);
    assert.equal(CURATED_STATUS_IMAGES.length, 16);
    assert.equal(SOCIAL_SCENE_PRESETS.length, 6);

    const allSlideIds = [...PRODUCT_SLIDES, ...BENEFIT_SLIDES, ...ORIGIN_SLIDES].map((s) => s.id);
    assert.equal(new Set(allSlideIds).size, 24);

    for (const pb of DAILY_CAMPAIGN_PLAYBOOKS) {
      assert.ok(pb.selection.productIndex >= 0 && pb.selection.productIndex < PRODUCT_SLIDES.length);
      assert.ok(pb.selection.benefitIndex >= 0 && pb.selection.benefitIndex < BENEFIT_SLIDES.length);
      assert.ok(pb.selection.originIndex >= 0 && pb.selection.originIndex < ORIGIN_SLIDES.length);
      assert.equal(new Set([pb.styles.product, pb.styles.benefit, pb.styles.origin]).size, 3);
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

  it('references only existing images on disk under public/ and includes 8 native 9:16 assets without banned macro bean or bee imagery', () => {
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

    const allRefs = new Set<string>([
      ...CURATED_STATUS_IMAGES.map((i) => i.src),
      ...PRODUCT_SLIDES.map((s) => s.image),
      ...BENEFIT_SLIDES.map((s) => s.image),
      ...ORIGIN_SLIDES.map((s) => s.image),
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
    assert.equal(pollinatorSlide.image, '/images/helio-v2/wa-forcipomyia-pollinator-9x16.jpg');
    assert.match(pollinatorSlide.es.body + pollinatorSlide.es.statusCaption, /Forcipomyia/i);
    assert.match(pollinatorSlide.en.body + pollinatorSlide.en.statusCaption, /Forcipomyia/i);
  });

  it('rotates daily selection cleanly and guarantees 3 distinct styles per default pack', () => {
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
