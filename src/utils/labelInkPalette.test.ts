import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { InventoryBlock, InventoryConfig, InventoryLot } from '../types/inventory';
import {
  analyzeRgbaCmykInk,
  getCategoryPrintAccent,
  getStickerPalette,
  getStickerPrintGuide,
  rgbToCmyk,
} from './labelInkPalette';
import { buildBlockLabelData } from './labelPng';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatioOnWhite(hex: string): number {
  const l1 = 1; // #FFFFFF
  const l2 = relativeLuminance(hex);
  return (l1 + 0.05) / (l2 + 0.05);
}

describe('labelInkPalette - CMYK ink balance, WCAG contrast & block label data', () => {
  it('computes accurate GCR CMYK channels across pure white and brand pigments', () => {
    const white = rgbToCmyk(255, 255, 255);
    assert.deepEqual(white, { c: 0, m: 0, y: 0, k: 0 });

    const purple = rgbToCmyk(...hexToRgb('#7B24B0'));
    assert.ok(purple.m > purple.y && purple.c > purple.y, 'Purple should lean on M + C');

    const gold = rgbToCmyk(...hexToRgb('#C88A0E'));
    assert.ok(gold.y > 0.8 && gold.y > gold.m && gold.c < 0.05, 'Gold stroke should lean strongly on Y');

    const emerald = rgbToCmyk(...hexToRgb('#0F7A5C'));
    assert.ok(
      emerald.c > 0.7 && emerald.y > 0.2 && emerald.m < emerald.y,
      'Emerald should use C + Y ahead of M',
    );

    const graphite = rgbToCmyk(...hexToRgb('#322E3B'));
    assert.ok(graphite.k > 0.6 && graphite.k < 0.85, 'Graphite ink saves K compared to pure black');
  });

  it('measures 0% ink for white canvas and detects balanced 4-channel CMYK coverage', () => {
    const whitePixels = new Uint8ClampedArray(100 * 4).fill(255);
    const whiteReport = analyzeRgbaCmykInk(whitePixels);
    assert.equal(whiteReport.tacPct, 0);
    assert.equal(whiteReport.totalCoveragePct, 0);
    assert.equal(whiteReport.isBalanced, false);

    // Build a synthetic 100-pixel eco-sticker buffer: 91% white paper, 9% distributed accents
    const pixels = new Uint8ClampedArray(100 * 4);
    for (let i = 0; i < 100; i += 1) {
      let rgb: [number, number, number] = [255, 255, 255];
      if (i < 2) rgb = hexToRgb('#7B24B0');
      else if (i < 5) rgb = hexToRgb('#0E634C');
      else if (i < 7) rgb = hexToRgb('#C88A0E');
      else if (i < 9) rgb = hexToRgb('#322E3B');
      pixels[i * 4] = rgb[0];
      pixels[i * 4 + 1] = rgb[1];
      pixels[i * 4 + 2] = rgb[2];
      pixels[i * 4 + 3] = 255;
    }

    const report = analyzeRgbaCmykInk(pixels);
    assert.ok(report.tacPct > 4 && report.tacPct < 20, `Expected low TAC, got ${report.tacPct}%`);
    assert.equal(
      report.channels.c + report.channels.m + report.channels.y + report.channels.k,
      100,
    );
    assert.equal(report.isBalanced, true);

    // Thermal monochrome buffer (gcr = 1.0): 90% white, 10% pure black -> 100% K share, 0% C/M/Y
    const thermalPixels = new Uint8ClampedArray(100 * 4);
    for (let i = 0; i < 100; i += 1) {
      const v = i < 10 ? 0 : 255;
      thermalPixels[i * 4] = v;
      thermalPixels[i * 4 + 1] = v;
      thermalPixels[i * 4 + 2] = v;
      thermalPixels[i * 4 + 3] = 255;
    }
    const thermalReport = analyzeRgbaCmykInk(thermalPixels, 1, 1.0);
    assert.equal(thermalReport.tacPct, 10);
    assert.deepEqual(thermalReport.channels, { c: 0, m: 0, y: 0, k: 100 });
  });

  it('enforces WCAG AA/AAA contrast on pure #FFFFFF paper for all Eco-CMYK text pigments and QR', () => {
    const p = getStickerPalette('brand');
    assert.equal(p.bg, '#FFFFFF');
    assert.equal(p.surface, '#FFFFFF');

    assert.ok(contrastRatioOnWhite(p.ink) >= 12.0, 'Primary ink should exceed 12:1');
    assert.ok(contrastRatioOnWhite(p.muted) >= 6.0, 'Muted ink should exceed 6:1');
    assert.ok(contrastRatioOnWhite(p.purple) >= 7.0, 'Purple text should exceed 7:1');
    assert.ok(contrastRatioOnWhite(p.emerald) >= 4.8, 'Emerald text should exceed 4.8:1');
    assert.ok(contrastRatioOnWhite(p.gold) >= 4.5, 'Gold text should meet WCAG AA >= 4.5:1');
    assert.ok(contrastRatioOnWhite(p.qrInk) >= 7.0, 'Deep Forest QR ink should meet AAA >= 7:1');

    for (const cat of ['clasico', 'seleccion', 'reserva', 'edicion'] as const) {
      const acc = getCategoryPrintAccent(cat, 'brand');
      assert.ok(contrastRatioOnWhite(acc) >= 4.5, `Category ${cat} accent ${acc} contrast >= 4.5`);
    }
  });

  it('builds localized ES/EN block label data with servings math, price toggle, and zero /kg leaks', () => {
    const config: Pick<InventoryConfig, 'pricePerGramUsd'> = { pricePerGramUsd: 0.1 };
    const block: InventoryBlock = { blockId: '#01-02', weight_g: 340, status: 'disponible' };
    const lot: InventoryLot = {
      lotId: 'LOTE #01',
      active: true,
      pricePerKgUsd: 100,
      category: 'clasico',
      title: {
        es: 'Cosecha Napurak — Sinergia Ancestral',
        en: 'Napurak Harvest — Ancestral Synergy',
      },
      origin: {
        es: 'Zamora-Chinchipe, Ecuador',
        en: 'Zamora-Chinchipe, Ecuador',
      },
      altitude: '1,150 m s.n.m.',
      harvestDate: { es: 'Noviembre 2026', en: 'November 2026' },
      tastingNotes: { es: 'Mora silvestre e ishpingo', en: 'Wild blackberry & ishpingo' },
      formula: {
        es: '70% cacao púrpura vivo pelado, panela orgánica, sal marina',
        en: '70% peeled living purple cacao nibs, organic panela, sea salt',
      },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [
        { blockId: '#01-01', weight_g: 178, status: 'vendido' },
        block,
        { blockId: '#01-03', weight_g: 570, status: 'disponible' },
      ],
    };

    const esVisible = buildBlockLabelData(lot, block, config, {
      lang: 'es',
      theme: 'brand',
      showPrice: true,
    });
    const { category: _esCat, ...esRendered } = esVisible;
    assert.equal(esVisible.blockSequence, '2/3');
    assert.equal(esVisible.editionLabel, 'EDICIÓN 3 BLOQUES');
    assert.equal(esVisible.servingsCount, 17);
    assert.equal(esVisible.servingsLabel, '≈ 17 tazas (20 g)');
    assert.equal(esVisible.priceFormatted, '$34.00');
    assert.equal(esVisible.showPrice, true);
    assert.equal(/\u2014/.test(esVisible.title), false);
    assert.equal(/\/kg/i.test(JSON.stringify(esRendered)), false);

    const enHidden = buildBlockLabelData(lot, block, config, {
      lang: 'en',
      theme: 'thermal',
      showPrice: false,
    });
    assert.equal(enHidden.showPrice, false);
    assert.equal(enHidden.categoryAccent, '#000000');
    assert.equal(enHidden.servingsLabel, '≈ 17 cups (20 g)');
    assert.equal(enHidden.editionLabel, 'EDITION OF 3 BLOCKS');
    assert.match(enHidden.prepValue, /Break chunks/);
    assert.equal(/\u2014/.test(enHidden.title), false);

    const guideEs = getStickerPrintGuide('es', 'brand');
    const guideEn = getStickerPrintGuide('en', 'thermal');
    assert.equal(guideEs.printerTips.length, 3);
    assert.equal(guideEn.printerTips.length, 3);
  });
});
