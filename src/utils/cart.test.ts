import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { InventoryData } from '../types/inventory';
import {
  addCartRef,
  hasCartRef,
  makeCartBlockKey,
  removeCartRef,
  resolveCartSummary,
  toggleCartRef,
  type CartEntryRef,
} from './cart';
import { buildCartWhatsAppMessage } from './whatsapp';

const SAMPLE_INVENTORY: InventoryData = {
  config: {
    whatsappPhone: '593989857135',
    pricePerGramUsd: 0.1,
    b2bDiscountPercent: 40,
    b2bMinKgPerMonth: 3,
    googleSheetsCsvUrl: '',
  },
  lots: [
    {
      lotId: 'LOTE #01',
      active: true,
      pricePerKgUsd: 100,
      category: 'clasico',
      title: {
        es: 'Cosecha Napurak — Sinergia Ancestral INCA',
        en: 'Napurak Harvest — INCA Ancestral Synergy',
      },
      origin: { es: 'Zamora-Chinchipe', en: 'Zamora-Chinchipe' },
      altitude: '1,150 m s.n.m.',
      harvestDate: { es: 'Noviembre 2026', en: 'November 2026' },
      tastingNotes: { es: 'Mora silvestre', en: 'Wild blackberry' },
      formula: { es: '70% cacao púrpura vivo', en: '70% living purple cacao' },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [
        { blockId: '#01-01', weight_g: 178, status: 'vendido' },
        { blockId: '#01-02', weight_g: 340, status: 'disponible' },
        { blockId: '#01-03', weight_g: 570, status: 'disponible' },
      ],
    },
    {
      lotId: 'LOTE #02',
      active: true,
      pricePerKgUsd: 130,
      category: 'seleccion',
      title: {
        es: 'Cosecha Los Bayanes — Terruño Puro & Vainilla',
        en: 'Los Bayanes Harvest — Pure Terroir & Vanilla',
      },
      origin: { es: 'Zamora-Chinchipe', en: 'Zamora-Chinchipe' },
      altitude: '1,280 m s.n.m.',
      harvestDate: { es: 'Noviembre 2026', en: 'November 2026' },
      tastingNotes: { es: 'Frutos rojos', en: 'Red berries' },
      formula: { es: '70% cacao púrpura vivo', en: '70% living purple cacao' },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [
        { blockId: '#02-01', weight_g: 265, status: 'disponible' },
        { blockId: '#02-02', weight_g: 490, status: 'disponible' },
      ],
    },
    {
      lotId: 'LOTE #03',
      active: false,
      pricePerKgUsd: 160,
      category: 'reserva',
      title: { es: 'Lote Archivado', en: 'Archived Lot' },
      origin: { es: 'Zamora', en: 'Zamora' },
      altitude: '1,350 m s.n.m.',
      harvestDate: '2026',
      tastingNotes: { es: 'Floral', en: 'Floral' },
      formula: { es: '100% cacao', en: '100% cacao' },
      tznk: { badge: 'VERIFICADO', url: 'https://www.incatrailfoods.com/products' },
      blocks: [{ blockId: '#03-01', weight_g: 250, status: 'disponible' }],
    },
  ],
};

describe('dynamic cart state & inventory reconciliation', () => {
  it('adds, deduplicates, removes, and toggles block refs with normalized keys', () => {
    const initial: CartEntryRef[] = [];
    const added1 = addCartRef(initial, ' LOTE #01 ', ' #01-02 ', '2026-12-01T10:00:00.000Z');
    assert.equal(added1.length, 1);
    assert.equal(makeCartBlockKey('lote #01', '#01-02'), 'LOTE #01::#01-02');
    assert.equal(hasCartRef(added1, 'lote #01', '#01-02'), true);

    // Idempotent duplicate add (case-insensitive)
    const duplicate = addCartRef(added1, 'lote #01', '#01-02');
    assert.equal(duplicate.length, 1);
    assert.equal(duplicate, added1);

    // Toggle adds new and removes existing
    const toggledAdd = toggleCartRef(added1, 'LOTE #02', '#02-01', '2026-12-01T10:01:00.000Z');
    assert.equal(toggledAdd.added, true);
    assert.equal(toggledAdd.next.length, 2);

    const toggledRemove = toggleCartRef(toggledAdd.next, 'LOTE #01', '#01-02');
    assert.equal(toggledRemove.added, false);
    assert.equal(toggledRemove.next.length, 1);
    assert.equal(toggledRemove.next[0]?.blockId, '#02-01');

    const cleared = removeCartRef(toggledRemove.next, 'LOTE #02', '#02-01');
    assert.equal(cleared.length, 0);
  });

  it('resolves multi-lot pricing accurately and reconciles sold or inactive lots', () => {
    const refs: CartEntryRef[] = [
      { lotId: 'lote #01', blockId: '#01-02', addedAt: '2026-12-01T10:00:00.000Z' }, // 340g * 0.10 = $34.00
      { lotId: 'LOTE #02', blockId: '#02-01', addedAt: '2026-12-01T10:01:00.000Z' }, // 265g * 0.13 = $34.45
      { lotId: 'LOTE #01', blockId: '#01-01', addedAt: '2026-12-01T10:02:00.000Z' }, // sold!
      { lotId: 'LOTE #03', blockId: '#03-01', addedAt: '2026-12-01T10:03:00.000Z' }, // inactive lot!
      { lotId: 'LOTE #99', blockId: '#99-01', addedAt: '2026-12-01T10:04:00.000Z' }, // nonexistent!
    ];

    const summary = resolveCartSummary(refs, SAMPLE_INVENTORY, 'es');
    assert.equal(summary.itemCount, 2);
    assert.deepEqual(summary.lotIds, ['LOTE #01', 'LOTE #02']);
    assert.deepEqual(summary.blockIds, ['#01-02', '#02-01']);
    assert.equal(summary.totalWeightGrams, 605);
    assert.equal(summary.totalUsd, 68.45);
    assert.equal(summary.totalFormatted, '$68.45');
    assert.equal(summary.lotGroups.length, 2);
    assert.equal(summary.lotGroups[0]?.subtotalFormatted, '$34.00');
    assert.equal(summary.lotGroups[1]?.subtotalFormatted, '$34.45');
    assert.equal(summary.removedRefs.length, 3);
    assert.deepEqual(
      summary.removedRefs.map((r) => r.blockId),
      ['#01-01', '#03-01', '#99-01'],
    );
  });

  it('builds localized WhatsApp cart messages with lot numbers, block IDs, total sum, and optional city without /kg or /g', () => {
    const summary = resolveCartSummary(
      [
        { lotId: 'LOTE #01', blockId: '#01-02', addedAt: '2026-12-01T10:00:00.000Z' },
        { lotId: 'LOTE #02', blockId: '#02-01', addedAt: '2026-12-01T10:01:00.000Z' },
      ],
      SAMPLE_INVENTORY,
      'es',
    );

    const msgEsWithCity = buildCartWhatsAppMessage({
      lang: 'es',
      items: summary.items,
      city: 'Quito',
    });
    assert.equal(/\/kg|\/g\b/i.test(msgEsWithCity), false);
    assert.match(msgEsWithCity, /LOTE #01/);
    assert.match(msgEsWithCity, /LOTE #02/);
    assert.match(msgEsWithCity, /#01-02/);
    assert.match(msgEsWithCity, /#02-01/);
    assert.match(msgEsWithCity, /340 g/);
    assert.match(msgEsWithCity, /265 g/);
    assert.match(msgEsWithCity, /Lotes: LOTE #01, LOTE #02/);
    assert.match(msgEsWithCity, /2 bloques · 605 g total/);
    assert.match(msgEsWithCity, /\*\$68\.45 USD\*/);
    assert.match(msgEsWithCity, /Ciudad para envío Servientrega: Quito/);

    const summaryEn = resolveCartSummary(
      [{ lotId: 'LOTE #01', blockId: '#01-02', addedAt: '2026-12-01T10:00:00.000Z' }],
      SAMPLE_INVENTORY,
      'en',
    );
    const msgEnNoCity = buildCartWhatsAppMessage({
      lang: 'en',
      items: summaryEn.items,
    });
    assert.equal(/\/kg|\/g\b/i.test(msgEnNoCity), false);
    assert.match(msgEnNoCity, /Lot: LOTE #01/);
    assert.match(msgEnNoCity, /1 block · 340 g total/);
    assert.match(msgEnNoCity, /\*\$34\.00 USD\*/);
    assert.match(msgEnNoCity, /My city for Servientrega shipping calculation is:/);
  });
});
