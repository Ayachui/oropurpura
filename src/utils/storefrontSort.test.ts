import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { InventoryConfig, InventoryLot } from '../types/inventory';
import {
  collectAllAvailableBlocks,
  extractLotSequenceNumber,
  filterLotsByCategory,
  getAvailableBlocks,
  getStarterBlockId,
  sortLotAvailableBlocks,
  sortStorefrontLots,
} from './storefrontSort';

const CONFIG: Pick<InventoryConfig, 'pricePerGramUsd'> = {
  pricePerGramUsd: 0.1,
};

function makeLot(overrides: Partial<InventoryLot> & { lotId: string }): InventoryLot {
  return {
    active: true,
    title: { es: overrides.lotId, en: overrides.lotId },
    origin: { es: 'Zamora', en: 'Zamora' },
    altitude: '1,150 m s.n.m.',
    harvestDate: 'Noviembre 2026',
    tastingNotes: { es: 'Mora silvestre', en: 'Wild blackberry' },
    formula: { es: '70% cacao púrpura', en: '70% purple cacao' },
    tznk: { badge: 'VERIFICADO', url: 'https://incatrailfoods.com/products' },
    blocks: [],
    ...overrides,
  };
}

describe('storefrontSort - available-only filtering and deterministic sorting', () => {
  it('excludes sold blocks completely from getAvailableBlocks, sortLotAvailableBlocks, and collectAllAvailableBlocks', () => {
    const lotA = makeLot({
      lotId: 'LOTE #05',
      pricePerKgUsd: 100,
      category: 'clasico',
      blocks: [
        { blockId: '#05-01', weight_g: 200, status: 'vendido' },
        { blockId: '#05-02', weight_g: 200, status: 'vendido' },
        { blockId: '#05-03', weight_g: 310, status: 'disponible' },
        { blockId: '#05-04', weight_g: 185, status: 'disponible' },
      ],
    });
    const lotSoldOut = makeLot({
      lotId: 'LOTE #02',
      pricePerKgUsd: 130,
      category: 'seleccion',
      blocks: [{ blockId: '#02-01', weight_g: 250, status: 'vendido' }],
    });

    assert.deepEqual(
      getAvailableBlocks(lotA).map((b) => b.blockId),
      ['#05-03', '#05-04'],
    );
    assert.deepEqual(getAvailableBlocks(lotSoldOut), []);

    const sortedSingle = sortLotAvailableBlocks(lotA, CONFIG, 'weight-asc');
    assert.deepEqual(
      sortedSingle.map((e) => e.block.blockId),
      ['#05-04', '#05-03'],
    );
    assert.equal(
      sortedSingle.some((e) => e.block.status === 'vendido'),
      false,
    );

    const allBlocks = collectAllAvailableBlocks([lotA, lotSoldOut], CONFIG, 'price-asc');
    assert.deepEqual(
      allBlocks.map((e) => e.block.blockId),
      ['#05-04', '#05-03'],
    );
  });

  it('extracts numeric lot sequence accurately and handles fallback IDs', () => {
    assert.equal(extractLotSequenceNumber('LOTE #05'), 5);
    assert.equal(extractLotSequenceNumber('LOTE #10'), 10);
    assert.equal(extractLotSequenceNumber('BATCH-12-A'), 12);
    assert.equal(extractLotSequenceNumber('CUSTOM-LOT'), -1);
  });

  it('sorts lots in all 4 modes while always placing in-stock lots ahead of sold-out lots', () => {
    const lot10SoldOut = makeLot({
      lotId: 'LOTE #10',
      pricePerKgUsd: 95,
      category: 'clasico',
      blocks: [{ blockId: '#10-01', weight_g: 200, status: 'vendido' }],
    });
    const lot02Reserva = makeLot({
      lotId: 'LOTE #02',
      pricePerKgUsd: 165,
      category: 'reserva',
      blocks: [{ blockId: '#02-01', weight_g: 110, status: 'disponible' }],
    });
    const lot05Clasica = makeLot({
      lotId: 'LOTE #05',
      pricePerKgUsd: 100,
      category: 'clasico',
      blocks: [
        { blockId: '#05-01', weight_g: 200, status: 'disponible' },
        { blockId: '#05-02', weight_g: 250, status: 'disponible' },
        { blockId: '#05-03', weight_g: 300, status: 'disponible' },
      ],
    });
    const lot08Especial = makeLot({
      lotId: 'LOTE #08',
      pricePerKgUsd: 135,
      category: 'seleccion',
      blocks: [
        { blockId: '#08-01', weight_g: 220, status: 'disponible' },
        { blockId: '#08-02', weight_g: 310, status: 'disponible' },
      ],
    });

    const source = [lot10SoldOut, lot02Reserva, lot05Clasica, lot08Especial];
    const snapshot = source.map((l) => l.lotId);

    const byPriceAsc = sortStorefrontLots(source, CONFIG, 'price-asc');
    assert.deepEqual(
      byPriceAsc.map((l) => l.lotId),
      ['LOTE #05', 'LOTE #08', 'LOTE #02', 'LOTE #10'],
    );

    const byPriceDesc = sortStorefrontLots(source, CONFIG, 'price-desc');
    assert.deepEqual(
      byPriceDesc.map((l) => l.lotId),
      ['LOTE #02', 'LOTE #08', 'LOTE #05', 'LOTE #10'],
    );

    const byStockDesc = sortStorefrontLots(source, CONFIG, 'stock-desc');
    assert.deepEqual(
      byStockDesc.map((l) => l.lotId),
      ['LOTE #05', 'LOTE #08', 'LOTE #02', 'LOTE #10'],
    );

    const byNewest = sortStorefrontLots(source, CONFIG, 'newest');
    assert.deepEqual(
      byNewest.map((l) => l.lotId),
      ['LOTE #08', 'LOTE #05', 'LOTE #02', 'LOTE #10'],
    );

    // Ensure input array was never mutated
    assert.deepEqual(
      source.map((l) => l.lotId),
      snapshot,
    );
  });

  it('filters lots by explicit category or price-derived fallback category', () => {
    const lotClasico = makeLot({ lotId: 'LOTE #01', pricePerKgUsd: 100 });
    const lotReservaDerived = makeLot({ lotId: 'LOTE #03', pricePerKgUsd: 170 });
    const lotEdicionExplicit = makeLot({
      lotId: 'LOTE #04',
      pricePerKgUsd: 240,
      category: 'edicion',
    });

    const list = [lotClasico, lotReservaDerived, lotEdicionExplicit];
    assert.equal(filterLotsByCategory(list, CONFIG, 'ALL').length, 3);
    assert.deepEqual(
      filterLotsByCategory(list, CONFIG, 'clasico').map((l) => l.lotId),
      ['LOTE #01'],
    );
    assert.deepEqual(
      filterLotsByCategory(list, CONFIG, 'reserva').map((l) => l.lotId),
      ['LOTE #03'],
    );
    assert.deepEqual(
      filterLotsByCategory(list, CONFIG, 'edicion').map((l) => l.lotId),
      ['LOTE #04'],
    );
  });

  it('keeps starter badge pinned to lightest available block even when sorting weight-desc', () => {
    const lot = makeLot({
      lotId: 'LOTE #05',
      pricePerKgUsd: 100,
      blocks: [
        { blockId: '#05-01', weight_g: 150, status: 'vendido' },
        { blockId: '#05-02', weight_g: 420, status: 'disponible' },
        { blockId: '#05-03', weight_g: 210, status: 'disponible' },
        { blockId: '#05-04', weight_g: 310, status: 'disponible' },
      ],
    });

    assert.equal(getStarterBlockId(lot), '#05-03');

    const descBlocks = sortLotAvailableBlocks(lot, CONFIG, 'weight-desc');
    assert.deepEqual(
      descBlocks.map((e) => e.block.blockId),
      ['#05-02', '#05-04', '#05-03'],
    );
    assert.equal(descBlocks[0]?.isStarter, false);
    assert.equal(descBlocks[2]?.isStarter, true);
  });

  it('distinguishes price-asc vs weight-asc in collectAllAvailableBlocks across varying $/kg lots', () => {
    // 140g * $165/kg = $23.10
    const lotReserva = makeLot({
      lotId: 'LOTE #04',
      pricePerKgUsd: 165,
      category: 'reserva',
      blocks: [{ blockId: '#04-01', weight_g: 140, status: 'disponible' }],
    });
    // 200g * $100/kg = $20.00
    const lotClasica = makeLot({
      lotId: 'LOTE #05',
      pricePerKgUsd: 100,
      category: 'clasico',
      blocks: [{ blockId: '#05-04', weight_g: 200, status: 'disponible' }],
    });
    // 190g * $130/kg = $24.70
    const lotEspecial = makeLot({
      lotId: 'LOTE #02',
      pricePerKgUsd: 130,
      category: 'seleccion',
      blocks: [{ blockId: '#02-01', weight_g: 190, status: 'disponible' }],
    });

    const byPriceAsc = collectAllAvailableBlocks(
      [lotReserva, lotClasica, lotEspecial],
      CONFIG,
      'price-asc',
    );
    assert.deepEqual(
      byPriceAsc.map((e) => e.block.blockId),
      ['#05-04', '#04-01', '#02-01'],
    );

    const byWeightAsc = collectAllAvailableBlocks(
      [lotReserva, lotClasica, lotEspecial],
      CONFIG,
      'weight-asc',
    );
    assert.deepEqual(
      byWeightAsc.map((e) => e.block.blockId),
      ['#04-01', '#02-01', '#05-04'],
    );

    const byPriceDesc = collectAllAvailableBlocks(
      [lotReserva, lotClasica, lotEspecial],
      CONFIG,
      'price-desc',
    );
    assert.deepEqual(
      byPriceDesc.map((e) => e.block.blockId),
      ['#02-01', '#04-01', '#05-04'],
    );
  });
});
