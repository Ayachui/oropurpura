import type { InventoryConfig, InventoryLot } from '../types/inventory';
import { resolveLotPricePerGram, resolveLotPricePerKg } from './whatsapp';

export interface LotEconomics {
  lot: InventoryLot;
  pricePerKgUsd: number;
  pricePerGramUsd: number;
  totalBlocks: number;
  soldBlocks: number;
  availableBlocks: number;
  totalGrams: number;
  soldGrams: number;
  availableGrams: number;
  sellThroughWeightPct: number;
  soldRevenueUsd: number;
  availableStockValueUsd: number;
  totalPotentialRevenueUsd: number;
  hasCost: boolean;
  costUsd: number | null;
  costPerKgUsd: number | null;
  projectedProfitUsd: number | null;
  projectedMarginPct: number | null;
  realizedNetUsd: number | null;
  breakEvenRemainingUsd: number | null;
  costCovered: boolean;
}

export interface BusinessInsight {
  id: string;
  tone: 'emerald' | 'amber' | 'purple';
  title: string;
  detail: string;
  actionTab?: 'stock' | 'produccion' | 'marketing';
  lotId?: string;
}

export interface BusinessSummary {
  lots: LotEconomics[];
  totalLots: number;
  activeLots: number;
  lotsWithCost: number;
  lotsMissingCost: number;
  totalBlocks: number;
  soldBlocks: number;
  availableBlocks: number;
  totalGrams: number;
  soldGrams: number;
  availableGrams: number;
  sellThroughWeightPct: number;
  sellThroughBlocksPct: number;
  soldRevenueUsd: number;
  availableStockValueUsd: number;
  totalPotentialRevenueUsd: number;
  totalRecordedCostUsd: number;
  /** Margin & profit computed strictly on lots that have a recorded cost so missing costs never skew percentages */
  costedPotentialRevenueUsd: number;
  costedSoldRevenueUsd: number;
  costedProjectedProfitUsd: number | null;
  costedProjectedMarginPct: number | null;
  costedRealizedNetUsd: number | null;
  avgSoldBlockUsd: number | null;
  avgSoldBlockGrams: number | null;
  insights: BusinessInsight[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatUsd(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatKg(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`;
  }
  return `${Math.round(grams)} g`;
}

export function computeLotEconomics(
  lot: InventoryLot,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
): LotEconomics {
  const pricePerKgUsd = resolveLotPricePerKg(lot, config);
  const pricePerGramUsd = resolveLotPricePerGram(lot, config);

  let soldBlocks = 0;
  let availableBlocks = 0;
  let soldGrams = 0;
  let availableGrams = 0;
  let soldRevenueUsd = 0;
  let availableStockValueUsd = 0;

  for (const block of lot.blocks) {
    const blockValue = round2(block.weight_g * pricePerGramUsd);
    if (block.status === 'vendido') {
      soldBlocks += 1;
      soldGrams += block.weight_g;
      soldRevenueUsd += blockValue;
    } else {
      availableBlocks += 1;
      availableGrams += block.weight_g;
      availableStockValueUsd += blockValue;
    }
  }

  soldRevenueUsd = round2(soldRevenueUsd);
  availableStockValueUsd = round2(availableStockValueUsd);
  const totalBlocks = lot.blocks.length;
  const totalGrams = soldGrams + availableGrams;
  const totalPotentialRevenueUsd = round2(soldRevenueUsd + availableStockValueUsd);
  const sellThroughWeightPct =
    totalGrams > 0 ? Math.round((soldGrams / totalGrams) * 100) : 0;

  const hasCost =
    typeof lot.productionCostUsd === 'number' &&
    Number.isFinite(lot.productionCostUsd) &&
    lot.productionCostUsd >= 0;

  const costUsd = hasCost ? round2(lot.productionCostUsd!) : null;
  const costPerKgUsd =
    costUsd !== null && totalGrams > 0 ? round2(costUsd / (totalGrams / 1000)) : null;
  const projectedProfitUsd =
    costUsd !== null ? round2(totalPotentialRevenueUsd - costUsd) : null;
  const projectedMarginPct =
    projectedProfitUsd !== null && totalPotentialRevenueUsd > 0
      ? Math.round((projectedProfitUsd / totalPotentialRevenueUsd) * 100)
      : null;
  const realizedNetUsd = costUsd !== null ? round2(soldRevenueUsd - costUsd) : null;
  const breakEvenRemainingUsd =
    costUsd !== null ? round2(Math.max(0, costUsd - soldRevenueUsd)) : null;
  const costCovered = costUsd !== null && soldRevenueUsd >= costUsd;

  return {
    lot,
    pricePerKgUsd,
    pricePerGramUsd,
    totalBlocks,
    soldBlocks,
    availableBlocks,
    totalGrams,
    soldGrams,
    availableGrams,
    sellThroughWeightPct,
    soldRevenueUsd,
    availableStockValueUsd,
    totalPotentialRevenueUsd,
    hasCost,
    costUsd,
    costPerKgUsd,
    projectedProfitUsd,
    projectedMarginPct,
    realizedNetUsd,
    breakEvenRemainingUsd,
    costCovered,
  };
}

export function computeBusinessSummary(
  lots: InventoryLot[],
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
): BusinessSummary {
  const lotStats = lots.map((lot) => computeLotEconomics(lot, config));

  let activeLots = 0;
  let lotsWithCost = 0;
  let totalBlocks = 0;
  let soldBlocks = 0;
  let availableBlocks = 0;
  let totalGrams = 0;
  let soldGrams = 0;
  let availableGrams = 0;
  let soldRevenueUsd = 0;
  let availableStockValueUsd = 0;
  let totalRecordedCostUsd = 0;
  let costedPotentialRevenueUsd = 0;
  let costedSoldRevenueUsd = 0;

  for (const s of lotStats) {
    if (s.lot.active) activeLots += 1;
    totalBlocks += s.totalBlocks;
    soldBlocks += s.soldBlocks;
    availableBlocks += s.availableBlocks;
    totalGrams += s.totalGrams;
    soldGrams += s.soldGrams;
    availableGrams += s.availableGrams;
    soldRevenueUsd += s.soldRevenueUsd;
    availableStockValueUsd += s.availableStockValueUsd;

    if (s.hasCost && s.costUsd !== null) {
      lotsWithCost += 1;
      totalRecordedCostUsd += s.costUsd;
      costedPotentialRevenueUsd += s.totalPotentialRevenueUsd;
      costedSoldRevenueUsd += s.soldRevenueUsd;
    }
  }

  soldRevenueUsd = round2(soldRevenueUsd);
  availableStockValueUsd = round2(availableStockValueUsd);
  const totalPotentialRevenueUsd = round2(soldRevenueUsd + availableStockValueUsd);
  totalRecordedCostUsd = round2(totalRecordedCostUsd);
  costedPotentialRevenueUsd = round2(costedPotentialRevenueUsd);
  costedSoldRevenueUsd = round2(costedSoldRevenueUsd);

  const lotsMissingCost = lotStats.length - lotsWithCost;
  const sellThroughWeightPct =
    totalGrams > 0 ? Math.round((soldGrams / totalGrams) * 100) : 0;
  const sellThroughBlocksPct =
    totalBlocks > 0 ? Math.round((soldBlocks / totalBlocks) * 100) : 0;

  const costedProjectedProfitUsd =
    lotsWithCost > 0 ? round2(costedPotentialRevenueUsd - totalRecordedCostUsd) : null;
  const costedProjectedMarginPct =
    costedProjectedProfitUsd !== null && costedPotentialRevenueUsd > 0
      ? Math.round((costedProjectedProfitUsd / costedPotentialRevenueUsd) * 100)
      : null;
  const costedRealizedNetUsd =
    lotsWithCost > 0 ? round2(costedSoldRevenueUsd - totalRecordedCostUsd) : null;

  const avgSoldBlockUsd = soldBlocks > 0 ? round2(soldRevenueUsd / soldBlocks) : null;
  const avgSoldBlockGrams = soldBlocks > 0 ? Math.round(soldGrams / soldBlocks) : null;

  // Build concise, practical daily operational insights
  const insights: BusinessInsight[] = [];

  if (lotsMissingCost > 0) {
    const missingNames = lotStats
      .filter((s) => !s.hasCost)
      .map((s) => s.lot.lotId)
      .join(', ');
    insights.push({
      id: 'missing-costs',
      tone: 'amber',
      title: `Falta ingresar costo de producción en ${lotsMissingCost} ${lotsMissingCost === 1 ? 'lote' : 'lotes'}`,
      detail: `Ingresa el costo total en ${missingNames} (en la tabla de abajo o en Stock & Ventas) para ver tu ganancia neta y margen real.`,
    });
  }

  const lowStockLots = lotStats.filter(
    (s) => s.lot.active && s.availableBlocks > 0 && s.availableBlocks <= 2,
  );
  if (lowStockLots.length > 0) {
    insights.push({
      id: 'low-stock',
      tone: 'amber',
      title: `Stock bajo en ${lowStockLots.map((s) => s.lot.lotId).join(', ')}`,
      detail: `Quedan muy pocos bloques disponibles (${lowStockLots.map((s) => `${s.lot.lotId}: ${s.availableBlocks} disp.`).join(' · ')}). Conviene planificar nueva producción.`,
      actionTab: 'produccion',
    });
  }

  if (availableBlocks > 0) {
    insights.push({
      id: 'available-cash-potential',
      tone: 'purple',
      title: `${formatUsd(availableStockValueUsd)} en inventario listo para vender`,
      detail: `Tienes ${availableBlocks} ${availableBlocks === 1 ? 'bloque' : 'bloques'} (${formatKg(availableGrams)}) disponibles. Comparte tarjetas de lote o 3 estados diarios en WhatsApp para mover stock hoy.`,
      actionTab: 'marketing',
    });
  }

  if (avgSoldBlockUsd !== null && avgSoldBlockGrams !== null) {
    insights.push({
      id: 'avg-ticket',
      tone: 'emerald',
      title: `Ticket promedio por bloque vendido: ${formatUsd(avgSoldBlockUsd)}`,
      detail: `Peso medio vendido: ${avgSoldBlockGrams} g por bloque · Rotación acumulada: ${sellThroughWeightPct}% del peso total producido (${formatKg(soldGrams)} vendidos).`,
    });
  }

  const bestMarginLot = [...lotStats]
    .filter((s) => s.projectedMarginPct !== null)
    .sort((a, b) => (b.projectedMarginPct ?? -999) - (a.projectedMarginPct ?? -999))[0];
  if (bestMarginLot && bestMarginLot.projectedMarginPct !== null) {
    insights.push({
      id: 'best-margin',
      tone: 'emerald',
      title: `Mejor margen proyectado: ${bestMarginLot.lot.lotId} (${bestMarginLot.projectedMarginPct}%)`,
      detail: `Tarifa $${bestMarginLot.pricePerKgUsd}/kg frente a un costo de ${bestMarginLot.costPerKgUsd !== null ? formatUsd(bestMarginLot.costPerKgUsd) : '-'}/kg (${bestMarginLot.costCovered ? 'costo ya cubierto con ventas' : `faltan ${formatUsd(bestMarginLot.breakEvenRemainingUsd ?? 0)} para cubrir costo`}).`,
    });
  }

  return {
    lots: lotStats,
    totalLots: lotStats.length,
    activeLots,
    lotsWithCost,
    lotsMissingCost,
    totalBlocks,
    soldBlocks,
    availableBlocks,
    totalGrams,
    soldGrams,
    availableGrams,
    sellThroughWeightPct,
    sellThroughBlocksPct,
    soldRevenueUsd,
    availableStockValueUsd,
    totalPotentialRevenueUsd,
    totalRecordedCostUsd,
    costedPotentialRevenueUsd,
    costedSoldRevenueUsd,
    costedProjectedProfitUsd,
    costedProjectedMarginPct,
    costedRealizedNetUsd,
    avgSoldBlockUsd,
    avgSoldBlockGrams,
    insights,
  };
}
