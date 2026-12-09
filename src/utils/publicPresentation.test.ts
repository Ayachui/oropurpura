import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CONTENT } from '../data/content';
import type { InventoryConfig, InventoryLot } from '../types/inventory';
import { LOT_CATEGORIES, LOT_CATEGORY_ORDER } from './lotCategories';
import { buildLotWhatsAppCaption } from './lotSummaryPng';
import {
  formatBlockPrice,
  resolveLotPricePerGram,
  resolveLotPricePerKg,
} from './whatsapp';

const FORBIDDEN_PUBLIC_KG_REGEX = /(?<!\bmg)\/kg|\$\s*\/kg|USD\s*\/kg|por kilo|per-kilo|100\/kg/i;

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

describe('publicPresentation — non-commodity Grand Cru positioning & no public $/kg', () => {
  it('contains zero /kg, $/kg, por kilo, or per-kilo copy across CONTENT.es and CONTENT.en', () => {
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
          /\bshuar\b/i.test(entry.text),
          false,
          `Unexpected Shuar-only generalization in ${entry.path}: "${entry.text}"`,
        );
      }

      const combinedCopy = allEntries.map((entry) => entry.text).join('\n');
      assert.match(combinedCopy, /700–1,400\s*m/i);
      assert.match(combinedCopy, /T\/C/);
      assert.match(combinedCopy, /Melipon/i);
      assert.match(combinedCopy, /Beyond Organic/i);

      assert.equal(c.origin.pillars.length, 5);
      assert.equal(c.origin.beyondMatrix.rows.length, 6);
      assert.ok(c.showcase.provenancePillars.length >= 4);
    }

    for (const id of LOT_CATEGORY_ORDER) {
      const cat = LOT_CATEGORIES[id];
      for (const lang of ['es', 'en'] as const) {
        assert.equal(FORBIDDEN_PUBLIC_KG_REGEX.test(cat.explainer[lang]), false);
        assert.equal(FORBIDDEN_PUBLIC_KG_REGEX.test(cat.name[lang]), false);
        assert.equal(/\u00AD/.test(cat.explainer[lang]), false);
        assert.equal(/\u00AD/.test(cat.name[lang]), false);
        assert.equal(/\bshuar\b/i.test(cat.explainer[lang]), false);
        assert.equal(/\bshuar\b/i.test(cat.name[lang]), false);
      }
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
        es: 'Reserva Alta Montaña — Zamora',
        en: 'High-Altitude Reserve — Zamora',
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
    assert.match(captionEs, /LOTE #07/);
    assert.match(captionEs, /1,362 m s\.n\.m\./);
    assert.match(captionEs, /Cosecha 2026/);
    assert.match(captionEs, /Edición limitada \(4 bloques\)/);
    assert.match(captionEs, /\*\$50\.00\*/);
    assert.match(captionEs, /\*\$60\.00\*/);

    const captionEn = buildLotWhatsAppCaption(lot, config, 'en');
    assert.equal(/\/kg|\/g\b/i.test(captionEn), false);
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
});
