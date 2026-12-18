import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CONTENT } from '../data/content';
import { SCIENCE_CODEX_CONTENT } from '../data/scienceCodexContent';
import type { InventoryConfig, InventoryLot } from '../types/inventory';
import { LOT_CATEGORIES, LOT_CATEGORY_ORDER } from './lotCategories';
import { buildLotWhatsAppCaption } from './lotSummaryPng';
import {
  BENEFIT_SLIDES,
  ORIGIN_SLIDES,
  PRODUCT_SLIDES,
  STATUS_DESIGN_STYLES,
  buildDailyPackWhatsAppCopy,
  buildSlideWhatsAppCaption,
} from './dailyStatusPng';
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  formatBlockPrice,
  resolveLotPricePerGram,
  resolveLotPricePerKg,
} from './whatsapp';
import { getStickerPrintGuide } from './labelInkPalette';
import { buildBlockLabelData } from './labelPng';
import { getUsageLabelCopy } from './usageLabelPng';

const FORBIDDEN_EM_DASH_REGEX = /\u2014/;
const FORBIDDEN_PUBLIC_KG_REGEX = /(?<!\bmg)\/kg|\$\s*\/kg|USD\s*\/kg|por kilo|per-kilo|100\/kg/i;
const FORBIDDEN_HACKNEYED_TERMS_REGEX = /beyond\s+organic|wild-crafted/i;
const FORBIDDEN_EARLY_JARGON_REGEX = /quechers|gc-ms|icp-ms|gae\/g|dp4|dp6|t\/c|cd\s*<\s*0\.3/i;
const FORBIDDEN_DRYING_TEMP_REGEX = /(?:secado|drying|vac[ií]o|vacuum)[^.\n]*75\s*°?c|≤\s*75/i;
const FORBIDDEN_FUMIGATION_REGEX = /fumig/i;
const FORBIDDEN_OLD_ROAST_REGEX = /140\s*°?c|120[–-]145/i;
const FORBIDDEN_SUGAR_CLAIM_REGEX =
  /sin az[uú]car|unsweetened|no added sugar|picos de az[uú]car|sugar spike/i;
const FORBIDDEN_ADVERSARIAL_CHOCOLATE_REGEX =
  /para hacer dulces|make candy|golosina|lo quema|confectionery dessert|amargor quemado|burnt bitterness/i;

function collectAllPublicStrings(value: unknown, path = 'CONTENT'): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path, text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectAllPublicStrings(item, `${path}[${idx}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) =>
      collectAllPublicStrings(v, `${path}.${k}`),
    );
  }
  return [];
}

describe('publicPresentation - non-commodity Grand Cru positioning & no public $/kg', () => {
  it('keeps main buyer journey free of $/kg, hackneyed terms, drying temp leaks, fumigation, sugar-free claims, adversarial chocolate wording, and early jargon while validating #sinergia and /ciencia codex', () => {
    for (const lang of ['es', 'en'] as const) {
      const c = CONTENT[lang];
      const staticStrings = collectAllPublicStrings(c, `CONTENT.${lang}`);
      const dynamicStrings: Array<{ path: string; text: string }> = [
        { path: `${lang}.common.floatingBlocksCount`, text: c.common.floatingBlocksCount(5) },
        { path: `${lang}.ticker.stream`, text: c.ticker.stream(5) },
        { path: `${lang}.hero.stockNote`, text: c.hero.stockNote(5) },
        { path: `${lang}.homeLots.viewAllBtn`, text: c.homeLots.viewAllBtn(5) },
        { path: `${lang}.homeLots.fromPrice`, text: c.homeLots.fromPrice('$18.00') },
        { path: `${lang}.homeLots.availableCount`, text: c.homeLots.availableCount(3) },
        { path: `${lang}.homeLots.editionSize`, text: c.homeLots.editionSize(4) },
        { path: `${lang}.homeLots.availableOfTotal`, text: c.homeLots.availableOfTotal(2, 4) },
        { path: `${lang}.homeLots.perCupHint`, text: c.homeLots.perCupHint('$4.00') },
        { path: `${lang}.homeCtas.closingSub`, text: c.homeCtas.closingSub(5) },
        { path: `${lang}.showcase.fromPriceLabel`, text: c.showcase.fromPriceLabel('$18.00') },
        { path: `${lang}.showcase.allBlocksCta`, text: c.showcase.allBlocksCta(5) },
        { path: `${lang}.showcase.allBlocksSubtitle`, text: c.showcase.allBlocksSubtitle(5, 2) },
        { path: `${lang}.showcase.harvestCountLabel`, text: c.showcase.harvestCountLabel(2) },
        { path: `${lang}.showcase.blocksCountHeading`, text: c.showcase.blocksCountHeading(3) },
        {
          path: `${lang}.showcase.editionSubline`,
          text: c.showcase.editionSubline(4, '1,362 m s.n.m.', '$4.00'),
        },
        { path: `${lang}.showcase.editionShort`, text: c.showcase.editionShort(4) },
        { path: `${lang}.showcase.editionBadge`, text: c.showcase.editionBadge(4) },
        {
          path: `${lang}.showcase.blocksRemainingOfTotal`,
          text: c.showcase.blocksRemainingOfTotal(2, 4),
        },
        { path: `${lang}.showcase.cupRateFormat`, text: c.showcase.cupRateFormat('$4.00') },
        { path: `${lang}.showcase.servingsFormat`, text: c.showcase.servingsFormat(10) },
        { path: `${lang}.showcase.availableShort`, text: c.showcase.availableShort(3) },
      ];

      const allEntries = [...staticStrings, ...dynamicStrings];
      for (const entry of allEntries) {
        assert.equal(
          FORBIDDEN_PUBLIC_KG_REGEX.test(entry.text),
          false,
          `Unexpected public kg pricing reference in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          /\u00AD/.test(entry.text),
          false,
          `Unexpected soft hyphen in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_EM_DASH_REGEX.test(entry.text),
          false,
          `Unexpected em dash in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          /\bshuar\b/i.test(entry.text),
          false,
          `Unexpected Shuar-only generalization in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_HACKNEYED_TERMS_REGEX.test(entry.text),
          false,
          `Unexpected hackneyed organic term in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_DRYING_TEMP_REGEX.test(entry.text),
          false,
          `Proprietary drying temperature leaked in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_FUMIGATION_REGEX.test(entry.text),
          false,
          `Port fumigation reference should be removed in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_OLD_ROAST_REGEX.test(entry.text),
          false,
          `Old roasting temperature benchmark found in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_SUGAR_CLAIM_REGEX.test(entry.text),
          false,
          `Sugar-free/sugar-spike claim should be removed in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_ADVERSARIAL_CHOCOLATE_REGEX.test(entry.text),
          false,
          `Adversarial chocolate comparison copy found in ${entry.path}: "${entry.text}"`,
        );
      }

      // Assert #diferencia craft boundary & #sinergia structure & updated 180 °C roast benchmark
      assert.ok(c.difference.craftBoundary.title.length > 10);
      assert.ok(c.difference.craftBoundary.body.length > 40);
      assert.equal(c.synergy.pillars.length, 4);
      assert.equal(c.synergy.worlds.length, 3);
      assert.match(c.difference.subtitle, /180\s*°C/);
      assert.match(c.difference.rows[1].conventional, /180\s*°C/);

      // Early buyer sections must stay free of melipona lead-ins & dense chemistry acronyms
      const earlySections = collectAllPublicStrings(
        {
          ticker: c.ticker.stream(5),
          hero: c.hero,
          difference: c.difference,
          synergy: c.synergy,
          homeLots: c.homeLots,
          benefits: c.benefits,
          showcase: c.showcase,
        },
        `EARLY.${lang}`,
      );
      for (const entry of earlySections) {
        assert.equal(
          /melipon/i.test(entry.text),
          false,
          `Melipona mention should not lead early in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_EARLY_JARGON_REGEX.test(entry.text),
          false,
          `Heavy biochemical jargon belongs on /ciencia, not ${entry.path}: "${entry.text}"`,
        );
      }

      assert.equal(c.origin.pillars.length, 3);
      assert.match(collectAllPublicStrings(c.origin).map((e) => e.text).join('\n'), /melipon/i);
      assert.ok(c.showcase.provenancePillars.length >= 4);

      // Validate /ciencia Biohacker Codex completeness & cleanliness
      const codex = SCIENCE_CODEX_CONTENT[lang];
      const codexStrings = collectAllPublicStrings(codex, `CODEX.${lang}`);
      for (const entry of codexStrings) {
        assert.equal(
          FORBIDDEN_PUBLIC_KG_REGEX.test(entry.text),
          false,
          `Unexpected public kg pricing reference in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(/\u00AD/.test(entry.text), false);
        assert.equal(
          FORBIDDEN_EM_DASH_REGEX.test(entry.text),
          false,
          `Unexpected em dash in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(/\bshuar\b/i.test(entry.text), false);
        assert.equal(FORBIDDEN_HACKNEYED_TERMS_REGEX.test(entry.text), false);
        assert.equal(
          FORBIDDEN_DRYING_TEMP_REGEX.test(entry.text),
          false,
          `Proprietary drying temp leaked in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_FUMIGATION_REGEX.test(entry.text),
          false,
          `Port fumigation found in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_OLD_ROAST_REGEX.test(entry.text),
          false,
          `Old roast temp found in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_SUGAR_CLAIM_REGEX.test(entry.text),
          false,
          `Sugar claim found in ${entry.path}: "${entry.text}"`,
        );
        assert.equal(
          FORBIDDEN_ADVERSARIAL_CHOCOLATE_REGEX.test(entry.text),
          false,
          `Adversarial chocolate comparison copy found in ${entry.path}: "${entry.text}"`,
        );
      }
      assert.equal(codex.hero.kpis.length, 4);
      assert.equal(codex.biochemistry.cards.length, 5);
      assert.equal(codex.terroir.cards.length, 4);
      assert.ok(codex.terroir.meliponaSpotlight.whyImportantBody.length > 40);
      assert.equal(codex.matrix.rows.length, 6);
      assert.equal(codex.glossary.items.length, 8);
    }

    for (const id of LOT_CATEGORY_ORDER) {
      const cat = LOT_CATEGORIES[id];
      for (const lang of ['es', 'en'] as const) {
        assert.equal(FORBIDDEN_PUBLIC_KG_REGEX.test(cat.explainer[lang]), false);
        assert.equal(FORBIDDEN_PUBLIC_KG_REGEX.test(cat.name[lang]), false);
        assert.equal(/\u00AD/.test(cat.explainer[lang]), false);
        assert.equal(/\u00AD/.test(cat.name[lang]), false);
        assert.equal(FORBIDDEN_EM_DASH_REGEX.test(cat.explainer[lang]), false);
        assert.equal(FORBIDDEN_EM_DASH_REGEX.test(cat.name[lang]), false);
        assert.equal(/\bshuar\b/i.test(cat.explainer[lang]), false);
        assert.equal(/\bshuar\b/i.test(cat.name[lang]), false);
        assert.equal(FORBIDDEN_HACKNEYED_TERMS_REGEX.test(cat.explainer[lang]), false);
      }
    }

    for (const entry of collectAllPublicStrings(
      DEFAULT_WHATSAPP_TEMPLATES,
      'DEFAULT_WHATSAPP_TEMPLATES',
    )) {
      assert.equal(
        FORBIDDEN_EM_DASH_REGEX.test(entry.text),
        false,
        `Unexpected em dash in ${entry.path}: "${entry.text}"`,
      );
    }
  });

  it('keeps all 24 daily WhatsApp status slides, 4 editorial styles, and broadcast captions aligned with public brand rules', () => {
    const config: InventoryConfig = {
      whatsappPhone: '593989857135',
      pricePerGramUsd: 0.1,
      b2bMinKgPerMonth: 3,
      googleSheetsCsvUrl: '',
    };
    const lot: InventoryLot = {
      lotId: 'LOTE #01',
      active: true,
      pricePerKgUsd: 100,
      category: 'clasico',
      title: {
        es: 'Cosecha Napurak - Sinergia Ancestral',
        en: 'Napurak Harvest - Ancestral Synergy',
      },
      origin: {
        es: 'Zamora-Chinchipe, Ecuador',
        en: 'Zamora-Chinchipe, Ecuador',
      },
      altitude: '1,150 m s.n.m.',
      harvestDate: { es: 'Noviembre 2026', en: 'November 2026' },
      tastingNotes: { es: 'Mora silvestre y especias', en: 'Wild blackberry & spices' },
      formula: { es: '70% cacao púrpura vivo', en: '70% living purple cacao' },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [
        { blockId: '#01-01', weight_g: 250, status: 'disponible' },
        { blockId: '#01-02', weight_g: 420, status: 'disponible' },
      ],
    };

    const statusStrings = [
      ...collectAllPublicStrings(PRODUCT_SLIDES, 'PRODUCT_SLIDES'),
      ...collectAllPublicStrings(BENEFIT_SLIDES, 'BENEFIT_SLIDES'),
      ...collectAllPublicStrings(ORIGIN_SLIDES, 'ORIGIN_SLIDES'),
      ...collectAllPublicStrings(STATUS_DESIGN_STYLES, 'STATUS_DESIGN_STYLES'),
    ];

    for (const slide of [...PRODUCT_SLIDES, ...BENEFIT_SLIDES, ...ORIGIN_SLIDES]) {
      for (const lang of ['es', 'en'] as const) {
        statusStrings.push({
          path: `caption.${slide.id}.${lang}`,
          text: buildSlideWhatsAppCaption(slide, config, [lot], lang, lot.lotId),
        });
      }
    }

    for (let idx = 0; idx < 8; idx += 1) {
      for (const lang of ['es', 'en'] as const) {
        statusStrings.push({
          path: `broadcast.pack_${idx}.${lang}`,
          text: buildDailyPackWhatsAppCopy(
            { productIndex: idx, benefitIndex: idx, originIndex: idx },
            config,
            [lot],
            lang,
            lot.lotId,
          ),
        });
      }
    }

    for (const entry of statusStrings) {
      assert.equal(
        FORBIDDEN_PUBLIC_KG_REGEX.test(entry.text),
        false,
        `Unexpected public kg pricing reference in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(/\u00AD/.test(entry.text), false, `Soft hyphen in ${entry.path}`);
      assert.equal(
        FORBIDDEN_EM_DASH_REGEX.test(entry.text),
        false,
        `Unexpected em dash in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        /\bshuar\b/i.test(entry.text),
        false,
        `Unexpected Shuar-only generalization in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_HACKNEYED_TERMS_REGEX.test(entry.text),
        false,
        `Forbidden hackneyed term in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_DRYING_TEMP_REGEX.test(entry.text),
        false,
        `Proprietary drying temp leaked in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_FUMIGATION_REGEX.test(entry.text),
        false,
        `Fumigation reference in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_OLD_ROAST_REGEX.test(entry.text),
        false,
        `Old roasting temp in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_SUGAR_CLAIM_REGEX.test(entry.text),
        false,
        `Sugar claim in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_ADVERSARIAL_CHOCOLATE_REGEX.test(entry.text),
        false,
        `Adversarial chocolate copy in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_EARLY_JARGON_REGEX.test(entry.text),
        false,
        `Dense lab jargon belongs on /ciencia, not ${entry.path}: "${entry.text}"`,
      );
    }
  });

  it('builds localized WhatsApp captions with vintage, edition count, and block prices without /kg or /g', () => {
    const config: InventoryConfig = {
      whatsappPhone: '593989857135',
      pricePerGramUsd: 0.1,
      b2bMinKgPerMonth: 3,
      googleSheetsCsvUrl: '',
    };
    const lot: InventoryLot = {
      lotId: 'LOTE #07',
      active: true,
      pricePerKgUsd: 200,
      category: 'reserva',
      title: {
        es: 'Reserva Alta Montaña - Zamora',
        en: 'High-Altitude Reserve - Zamora',
      },
      origin: {
        es: 'Comunidad Shuar Zamora-Chinchipe',
        en: 'Shuar Community Zamora-Chinchipe',
      },
      altitude: '1,362 m s.n.m.',
      harvestDate: {
        es: 'Cosecha 2026',
        en: '2026 Vintage',
      },
      tastingNotes: { es: 'Frutos rojos', en: 'Red berries' },
      formula: { es: '100% cacao púrpura vivo', en: '100% living purple cacao' },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [
        { blockId: '#07-01', weight_g: 250, status: 'disponible' },
        { blockId: '#07-02', weight_g: 300, status: 'disponible' },
        { blockId: '#07-03', weight_g: 400, status: 'vendido' },
        { blockId: '#07-04', weight_g: 500, status: 'vendido' },
      ],
    };

    const captionEs = buildLotWhatsAppCaption(lot, config, 'es');
    assert.equal(/\/kg|\/g\b/i.test(captionEs), false);
    assert.equal(FORBIDDEN_EM_DASH_REGEX.test(captionEs), false);
    assert.match(captionEs, /LOTE #07/);
    assert.match(captionEs, /1,362 m s\.n\.m\./);
    assert.match(captionEs, /Cosecha 2026/);
    assert.match(captionEs, /Edición limitada \(4 bloques\)/);
    assert.match(captionEs, /\*\$50\.00\*/);
    assert.match(captionEs, /\*\$60\.00\*/);

    const captionEn = buildLotWhatsAppCaption(lot, config, 'en');
    assert.equal(/\/kg|\/g\b/i.test(captionEn), false);
    assert.equal(FORBIDDEN_EM_DASH_REGEX.test(captionEn), false);
    assert.match(captionEn, /LOTE #07/);
    assert.match(captionEn, /1,362 m s\.n\.m\./);
    assert.match(captionEn, /2026 Vintage/);
    assert.match(captionEn, /Limited edition \(4 blocks\)/);
    assert.match(captionEn, /\*\$50\.00\*/);
    assert.match(captionEn, /\*\$60\.00\*/);
  });

  it('retains internal $/kg block price auto-calculation helpers accurately', () => {
    const config = { pricePerGramUsd: 0.1 };
    const lot200 = { pricePerKgUsd: 200 };
    assert.equal(resolveLotPricePerKg(lot200, config), 200);
    assert.equal(resolveLotPricePerGram(lot200, config), 0.2);
    assert.equal(formatBlockPrice(250, resolveLotPricePerGram(lot200, config)), '$50.00');

    const lot130 = { pricePerKgUsd: 130 };
    assert.equal(resolveLotPricePerKg(lot130, config), 130);
    assert.equal(formatBlockPrice(180, resolveLotPricePerGram(lot130, config)), '$23.40');

    const lotFallback = {};
    assert.equal(resolveLotPricePerKg(lotFallback, config), 100);
    assert.equal(resolveLotPricePerGram(lotFallback, config), 0.1);
    assert.equal(formatBlockPrice(340, resolveLotPricePerGram(lotFallback, config)), '$34.00');
  });

  it('keeps 10x10 usage stickers, block labels, and print guides free of em dashes, $/kg leaks, drying temps, shavings, and banned claims', () => {
    const config: InventoryConfig = {
      whatsappPhone: '593989857135',
      pricePerGramUsd: 0.1,
      b2bMinKgPerMonth: 3,
      googleSheetsCsvUrl: '',
    };
    const lot: InventoryLot = {
      lotId: 'LOTE #01',
      active: true,
      pricePerKgUsd: 100,
      category: 'clasico',
      title: {
        es: 'Cosecha Napurak - Sinergia Ancestral',
        en: 'Napurak Harvest - Ancestral Synergy',
      },
      origin: {
        es: 'Zamora-Chinchipe, Ecuador',
        en: 'Zamora-Chinchipe, Ecuador',
      },
      altitude: '1,150 m s.n.m.',
      harvestDate: { es: 'Noviembre 2026', en: 'November 2026' },
      tastingNotes: { es: 'Mora silvestre y especias', en: 'Wild blackberry & spices' },
      formula: {
        es: '70% cacao púrpura vivo pelado (sin cascarilla), panela orgánica, sal marina',
        en: '70% peeled living purple cacao nibs (hull-free), organic panela, sea salt',
      },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [
        { blockId: '#01-01', weight_g: 250, status: 'disponible' },
        { blockId: '#01-02', weight_g: 340, status: 'disponible' },
      ],
    };

    const stickerStrings: Array<{ path: string; text: string }> = [];
    for (const lang of ['es', 'en'] as const) {
      stickerStrings.push(...collectAllPublicStrings(getUsageLabelCopy(lang), `usageLabel.${lang}`));
      stickerStrings.push(
        ...collectAllPublicStrings(getStickerPrintGuide(lang, 'brand'), `printGuide.${lang}`),
      );
      const blockData = buildBlockLabelData(lot, lot.blocks[1], config, {
        lang,
        theme: 'brand',
        showPrice: true,
      });
      const { category: _cat, ...renderedFields } = blockData;
      stickerStrings.push(...collectAllPublicStrings(renderedFields, `blockLabel.${lang}`));
    }

    for (const entry of stickerStrings) {
      assert.equal(
        FORBIDDEN_PUBLIC_KG_REGEX.test(entry.text),
        false,
        `Unexpected /kg pricing in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(/\u00AD/.test(entry.text), false, `Soft hyphen in ${entry.path}`);
      assert.equal(
        FORBIDDEN_EM_DASH_REGEX.test(entry.text),
        false,
        `Unexpected em dash in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        /\bshuar\b/i.test(entry.text),
        false,
        `Unexpected Shuar-only template text in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_HACKNEYED_TERMS_REGEX.test(entry.text),
        false,
        `Hackneyed organic term in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_DRYING_TEMP_REGEX.test(entry.text),
        false,
        `Proprietary drying temp leaked in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_FUMIGATION_REGEX.test(entry.text),
        false,
        `Fumigation mention in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_OLD_ROAST_REGEX.test(entry.text),
        false,
        `Old roast temp in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_SUGAR_CLAIM_REGEX.test(entry.text),
        false,
        `Sugar claim in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        FORBIDDEN_ADVERSARIAL_CHOCOLATE_REGEX.test(entry.text),
        false,
        `Adversarial chocolate phrasing in ${entry.path}: "${entry.text}"`,
      );
      assert.equal(
        /virutas|shavings/i.test(entry.text),
        false,
        `Outdated shavings wording in ${entry.path}: "${entry.text}"`,
      );
    }
  });
});
