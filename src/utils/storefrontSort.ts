import type {
  InventoryBlock,
  InventoryConfig,
  InventoryLot,
  LotCategoryId,
} from '../types/inventory';
import { resolveLotCategory } from './lotCategories';
import { resolveLotPricePerGram, resolveLotPricePerKg } from './whatsapp';

export type LotSortMode = 'price-asc' | 'price-desc' | 'stock-desc' | 'newest';

export type BlockSortMode = 'weight-asc' | 'weight-desc' | 'price-asc' | 'price-desc';

export type CategoryFilter = 'ALL' | LotCategoryId;

export interface AvailableBlockEntry {
  lot: InventoryLot;
  block: InventoryBlock;
  pricePerKgUsd: number;
  pricePerGramUsd: number;
  blockPriceUsd: number;
  isStarter: boolean;
}

export function getAvailableBlocks(lot: InventoryLot): InventoryBlock[] {
  return lot.blocks.filter((b) => b.status === 'disponible');
}

export function getStarterBlockId(lot: InventoryLot): string | null {
  const available = getAvailableBlocks(lot);
  if (available.length === 0) return null;

  const sorted = [...available].sort((a, b) => {
    if (a.weight_g !== b.weight_g) return a.weight_g - b.weight_g;
    return a.blockId.localeCompare(b.blockId);
  });
  return sorted[0]?.blockId ?? null;
}

export function extractLotSequenceNumber(lotId: string): number {
  const hashMatch = lotId.match(/#(\d+)/);
  if (hashMatch?.[1]) {
    return Number.parseInt(hashMatch[1], 10);
  }
  const lastNumberMatch = lotId.match(/(\d+)(?!.*\d)/);
  if (lastNumberMatch?.[1]) {
    return Number.parseInt(lastNumberMatch[1], 10);
  }
  return -1;
}

export function sortStorefrontLots(
  lots: InventoryLot[],
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  mode: LotSortMode = 'price-asc',
): InventoryLot[] {
  return [...lots].sort((a, b) => {
    const aAvail = getAvailableBlocks(a).length;
    const bAvail = getAvailableBlocks(b).length;

    const aHasStock = aAvail > 0 ? 1 : 0;
    const bHasStock = bAvail > 0 ? 1 : 0;
    if (aHasStock !== bHasStock) {
      return bHasStock - aHasStock;
    }

    const aPrice = resolveLotPricePerKg(a, config);
    const bPrice = resolveLotPricePerKg(b, config);
    const aRank = resolveLotCategory(a, config).rank;
    const bRank = resolveLotCategory(b, config).rank;
    const aSeq = extractLotSequenceNumber(a.lotId);
    const bSeq = extractLotSequenceNumber(b.lotId);

    switch (mode) {
      case 'price-asc': {
        if (aPrice !== bPrice) return aPrice - bPrice;
        if (aRank !== bRank) return aRank - bRank;
        if (aAvail !== bAvail) return bAvail - aAvail;
        if (aSeq !== bSeq) return bSeq - aSeq;
        return a.lotId.localeCompare(b.lotId);
      }
      case 'price-desc': {
        if (aPrice !== bPrice) return bPrice - aPrice;
        if (aRank !== bRank) return bRank - aRank;
        if (aAvail !== bAvail) return bAvail - aAvail;
        if (aSeq !== bSeq) return bSeq - aSeq;
        return a.lotId.localeCompare(b.lotId);
      }
      case 'stock-desc': {
        if (aAvail !== bAvail) return bAvail - aAvail;
        if (aPrice !== bPrice) return aPrice - bPrice;
        if (aSeq !== bSeq) return bSeq - aSeq;
        return a.lotId.localeCompare(b.lotId);
      }
      case 'newest': {
        if (aSeq !== bSeq) return bSeq - aSeq;
        if (aPrice !== bPrice) return aPrice - bPrice;
        return a.lotId.localeCompare(b.lotId);
      }
    }
  });
}

export function filterLotsByCategory(
  lots: InventoryLot[],
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  category: CategoryFilter,
): InventoryLot[] {
  if (category === 'ALL') {
    return lots;
  }
  return lots.filter((lot) => resolveLotCategory(lot, config).id === category);
}

function compareBlockEntries(
  a: AvailableBlockEntry,
  b: AvailableBlockEntry,
  mode: BlockSortMode,
): number {
  switch (mode) {
    case 'weight-asc': {
      if (a.block.weight_g !== b.block.weight_g) {
        return a.block.weight_g - b.block.weight_g;
      }
      if (a.blockPriceUsd !== b.blockPriceUsd) {
        return a.blockPriceUsd - b.blockPriceUsd;
      }
      break;
    }
    case 'weight-desc': {
      if (a.block.weight_g !== b.block.weight_g) {
        return b.block.weight_g - a.block.weight_g;
      }
      if (a.blockPriceUsd !== b.blockPriceUsd) {
        return b.blockPriceUsd - a.blockPriceUsd;
      }
      break;
    }
    case 'price-asc': {
      if (a.blockPriceUsd !== b.blockPriceUsd) {
        return a.blockPriceUsd - b.blockPriceUsd;
      }
      if (a.block.weight_g !== b.block.weight_g) {
        return a.block.weight_g - b.block.weight_g;
      }
      break;
    }
    case 'price-desc': {
      if (a.blockPriceUsd !== b.blockPriceUsd) {
        return b.blockPriceUsd - a.blockPriceUsd;
      }
      if (a.block.weight_g !== b.block.weight_g) {
        return b.block.weight_g - a.block.weight_g;
      }
      break;
    }
  }

  const lotCmp = a.lot.lotId.localeCompare(b.lot.lotId);
  if (lotCmp !== 0) return lotCmp;
  return a.block.blockId.localeCompare(b.block.blockId);
}

export function sortLotAvailableBlocks(
  lot: InventoryLot,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  mode: BlockSortMode = 'weight-asc',
): AvailableBlockEntry[] {
  const pricePerKgUsd = resolveLotPricePerKg(lot, config);
  const pricePerGramUsd = resolveLotPricePerGram(lot, config);
  const starterBlockId = getStarterBlockId(lot);

  const entries: AvailableBlockEntry[] = getAvailableBlocks(lot).map((block) => ({
    lot,
    block,
    pricePerKgUsd,
    pricePerGramUsd,
    blockPriceUsd: Math.round(block.weight_g * pricePerGramUsd * 100) / 100,
    isStarter: starterBlockId !== null && block.blockId === starterBlockId,
  }));

  return entries.sort((a, b) => compareBlockEntries(a, b, mode));
}

export function collectAllAvailableBlocks(
  lots: InventoryLot[],
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  mode: BlockSortMode = 'price-asc',
): AvailableBlockEntry[] {
  const allEntries: AvailableBlockEntry[] = lots.flatMap((lot) =>
    sortLotAvailableBlocks(lot, config, mode),
  );
  return allEntries.sort((a, b) => compareBlockEntries(a, b, mode));
}
