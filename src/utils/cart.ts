import type { InventoryData, Lang, LotCategoryId } from '../types/inventory';
import { resolveLotCategory, resolveLotImageUrl } from './lotCategories';
import {
  formatUsdPrice,
  resolveLotPricePerGram,
  type CartWhatsAppItem,
} from './whatsapp';

export const CART_STORAGE_KEY = 'oro_purpura_cart_v1';

export interface CartEntryRef {
  lotId: string;
  blockId: string;
  addedAt: string;
}

export interface PersistedCartState {
  items: CartEntryRef[];
  city: string;
}

export interface ResolvedCartItem extends CartWhatsAppItem {
  key: string;
  lotImageUrl: string;
  categoryId: LotCategoryId;
  categoryName: string;
  categoryAccent: string;
  categoryGradient: string;
  altitude: string;
  pricePerGramUsd: number;
  cupsEstimate: number;
  addedAt: string;
}

export interface ResolvedCartLotGroup {
  lotId: string;
  lotTitle: string;
  items: ResolvedCartItem[];
  subtotalUsd: number;
  subtotalFormatted: string;
  totalWeightGrams: number;
}

export interface ResolvedCartSummary {
  items: ResolvedCartItem[];
  lotGroups: ResolvedCartLotGroup[];
  lotIds: string[];
  blockIds: string[];
  itemCount: number;
  totalWeightGrams: number;
  totalCupsEstimate: number;
  totalUsd: number;
  totalFormatted: string;
  removedRefs: CartEntryRef[];
}

export function makeCartBlockKey(lotId: string, blockId: string): string {
  return `${lotId.trim().toUpperCase()}::${blockId.trim().toUpperCase()}`;
}

export function hasCartRef(refs: CartEntryRef[], lotId: string, blockId: string): boolean {
  const targetKey = makeCartBlockKey(lotId, blockId);
  return refs.some((ref) => makeCartBlockKey(ref.lotId, ref.blockId) === targetKey);
}

export function addCartRef(
  refs: CartEntryRef[],
  lotId: string,
  blockId: string,
  nowIso = new Date().toISOString(),
): CartEntryRef[] {
  const cleanLotId = lotId.trim();
  const cleanBlockId = blockId.trim();
  if (!cleanLotId || !cleanBlockId) return refs;
  if (hasCartRef(refs, cleanLotId, cleanBlockId)) {
    return refs;
  }
  return [
    ...refs,
    {
      lotId: cleanLotId,
      blockId: cleanBlockId,
      addedAt: nowIso,
    },
  ];
}

export function removeCartRef(
  refs: CartEntryRef[],
  lotId: string,
  blockId: string,
): CartEntryRef[] {
  const targetKey = makeCartBlockKey(lotId, blockId);
  const next = refs.filter((ref) => makeCartBlockKey(ref.lotId, ref.blockId) !== targetKey);
  return next.length === refs.length ? refs : next;
}

export function toggleCartRef(
  refs: CartEntryRef[],
  lotId: string,
  blockId: string,
  nowIso = new Date().toISOString(),
): { next: CartEntryRef[]; added: boolean } {
  if (hasCartRef(refs, lotId, blockId)) {
    return {
      next: removeCartRef(refs, lotId, blockId),
      added: false,
    };
  }
  return {
    next: addCartRef(refs, lotId, blockId, nowIso),
    added: true,
  };
}

export function resolveCartSummary(
  refs: CartEntryRef[],
  inventory: InventoryData,
  lang: Lang,
): ResolvedCartSummary {
  const items: ResolvedCartItem[] = [];
  const removedRefs: CartEntryRef[] = [];
  const seenKeys = new Set<string>();

  for (const ref of refs) {
    const key = makeCartBlockKey(ref.lotId, ref.blockId);
    if (seenKeys.has(key)) {
      removedRefs.push(ref);
      continue;
    }

    const normalizedLotId = ref.lotId.trim().toUpperCase();
    const normalizedBlockId = ref.blockId.trim().toUpperCase();

    const matchedLot = inventory.lots.find(
      (lot) => lot.active && lot.lotId.trim().toUpperCase() === normalizedLotId,
    );

    const matchedBlock = matchedLot?.blocks.find(
      (block) =>
        block.status === 'disponible' &&
        block.blockId.trim().toUpperCase() === normalizedBlockId,
    );

    if (!matchedLot || !matchedBlock) {
      removedRefs.push(ref);
      continue;
    }

    seenKeys.add(key);

    const pricePerGramUsd = resolveLotPricePerGram(matchedLot, inventory.config);
    const priceUsd = Math.round(matchedBlock.weight_g * pricePerGramUsd * 100) / 100;
    const priceFormatted = formatUsdPrice(priceUsd);
    const category = resolveLotCategory(matchedLot, inventory.config);
    const lotImageUrl = resolveLotImageUrl(matchedLot, inventory.config);
    const cupsEstimate = Math.max(1, Math.round(matchedBlock.weight_g / 20));

    items.push({
      key,
      lotId: matchedLot.lotId,
      lotTitle: matchedLot.title[lang],
      lotImageUrl,
      categoryId: category.id,
      categoryName: category.name[lang],
      categoryAccent: category.accent,
      categoryGradient: category.gradient,
      altitude: matchedLot.altitude,
      blockId: matchedBlock.blockId,
      weight_g: matchedBlock.weight_g,
      pricePerGramUsd,
      priceUsd,
      priceFormatted,
      cupsEstimate,
      addedAt: ref.addedAt,
    });
  }

  const groupMap = new Map<string, { lotId: string; lotTitle: string; items: ResolvedCartItem[] }>();
  for (const item of items) {
    const existing = groupMap.get(item.lotId);
    if (existing) {
      existing.items.push(item);
    } else {
      groupMap.set(item.lotId, {
        lotId: item.lotId,
        lotTitle: item.lotTitle,
        items: [item],
      });
    }
  }

  const lotGroups: ResolvedCartLotGroup[] = Array.from(groupMap.values()).map((group) => {
    const subtotalUsd =
      Math.round(group.items.reduce((sum, item) => sum + item.priceUsd, 0) * 100) / 100;
    const totalWeightGrams = group.items.reduce((sum, item) => sum + item.weight_g, 0);
    return {
      lotId: group.lotId,
      lotTitle: group.lotTitle,
      items: group.items,
      subtotalUsd,
      subtotalFormatted: formatUsdPrice(subtotalUsd),
      totalWeightGrams,
    };
  });

  const totalWeightGrams = items.reduce((sum, item) => sum + item.weight_g, 0);
  const totalCupsEstimate = items.reduce((sum, item) => sum + item.cupsEstimate, 0);
  const totalUsd = Math.round(items.reduce((sum, item) => sum + item.priceUsd, 0) * 100) / 100;

  return {
    items,
    lotGroups,
    lotIds: lotGroups.map((group) => group.lotId),
    blockIds: items.map((item) => item.blockId),
    itemCount: items.length,
    totalWeightGrams,
    totalCupsEstimate,
    totalUsd,
    totalFormatted: formatUsdPrice(totalUsd),
    removedRefs,
  };
}

export function readStoredCart(): PersistedCartState {
  if (typeof window === 'undefined') {
    return { items: [], city: '' };
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { items: [], city: '' };
    const parsed = JSON.parse(raw) as Partial<PersistedCartState>;
    const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
    const items: CartEntryRef[] = [];
    for (const item of rawItems) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.lotId === 'string' &&
        typeof item.blockId === 'string' &&
        item.lotId.trim() &&
        item.blockId.trim()
      ) {
        if (!hasCartRef(items, item.lotId, item.blockId)) {
          items.push({
            lotId: item.lotId.trim(),
            blockId: item.blockId.trim(),
            addedAt:
              typeof item.addedAt === 'string' && item.addedAt
                ? item.addedAt
                : new Date().toISOString(),
          });
        }
      }
    }
    const city = typeof parsed?.city === 'string' ? parsed.city.slice(0, 80) : '';
    return { items, city };
  } catch {
    return { items: [], city: '' };
  }
}

export function writeStoredCart(state: PersistedCartState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
