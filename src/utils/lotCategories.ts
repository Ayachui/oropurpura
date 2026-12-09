import type {
  InventoryConfig,
  InventoryLot,
  Lang,
  LocalizedText,
  LotCategoryId,
} from '../types/inventory';
import { resolveLotPricePerKg } from './whatsapp';

export interface LotCategoryMeta {
  id: LotCategoryId;
  rank: 1 | 2 | 3 | 4;
  stars: string;
  /** Internal-only per-kg range hint for Admin/Lab; never render publicly on storefront/home */
  priceRangeLabel: string;
  name: LocalizedText;
  shortTag: LocalizedText;
  explainer: LocalizedText;
  /** Rich gradient for category badges, header ribbons, and active accents */
  gradient: string;
  /** Subtle tinted background for active card/panel highlights */
  softBg: string;
  /** Solid accent color for borders, pills, and indicators */
  accent: string;
  /** High-contrast foreground text on the gradient */
  textOnGradient: string;
  /** Fallback local visual when no AI image has been generated yet */
  fallbackImage: string;
}

export const LOT_CATEGORY_ORDER: LotCategoryId[] = [
  'clasico',
  'seleccion',
  'reserva',
  'edicion',
];

export const LOT_CATEGORIES: Record<LotCategoryId, LotCategoryMeta> = {
  clasico: {
    id: 'clasico',
    rank: 1,
    stars: '★',
    priceRangeLabel: '~$100/kg',
    name: {
      es: 'Cosecha Clásica',
      en: 'Classic Harvest',
    },
    shortTag: {
      es: 'Clásica',
      en: 'Classic',
    },
    explainer: {
      es: 'Cacao púrpura vivo de diario en chakras Shuar tradicionales de Zamora-Chinchipe (700–1,200 m): Wild-Crafted, Direct Trade, 0% fermentación y polifenoles intactos.',
      en: 'Everyday living heirloom purple cacao from traditional Shuar chakras in Zamora-Chinchipe (700–1,200 m) — Wild-Crafted, Direct Trade, 0% fermentation, intact polyphenols.',
    },
    gradient: 'linear-gradient(125deg, #2D0B4E 0%, #5B21B6 55%, #7C3AED 100%)',
    softBg: 'linear-gradient(135deg, rgba(91, 33, 182, 0.08) 0%, rgba(124, 58, 237, 0.04) 100%)',
    accent: '#5B21B6',
    textOnGradient: '#FFFFFF',
    fallbackImage: '/images/helio-v2/lot-napurak-clasico.jpg',
  },
  seleccion: {
    id: 'seleccion',
    rank: 2,
    stars: '★★',
    priceRangeLabel: '$120–155/kg',
    name: {
      es: 'Selección Especial',
      en: 'Special Selection',
    },
    shortTag: {
      es: 'Especial',
      en: 'Special',
    },
    explainer: {
      es: 'Micro-parcelas de montaña (1,200–1,320 m) y recetas botánicas de autor en tirajes cortos numerados.',
      en: 'Higher-altitude mountain micro-plots (1,200–1,320 m) and small-batch botanical signature recipes in numbered runs.',
    },
    gradient: 'linear-gradient(125deg, #064E3B 0%, #0F766E 55%, #10B981 100%)',
    softBg: 'linear-gradient(135deg, rgba(6, 78, 59, 0.09) 0%, rgba(16, 185, 129, 0.05) 100%)',
    accent: '#0F766E',
    textOnGradient: '#FFFFFF',
    fallbackImage: '/images/helio-v2/lot-bayanes-seleccion.jpg',
  },
  reserva: {
    id: 'reserva',
    rank: 3,
    stars: '★★★',
    priceRangeLabel: '$160–210/kg',
    name: {
      es: 'Reserva Rara',
      en: 'Rare Reserve',
    },
    shortTag: {
      es: 'Reserva',
      en: 'Reserve',
    },
    explainer: {
      es: 'Cacao relicto de alta montaña (1,300–1,400 m) moldeado por noches frías sin fungicidas, ríos minerales (Cd < 0.3 mg/kg) y estrés UV: alta densidad de flavanoles en añadas muy limitadas.',
      en: 'High-altitude relic cacao (1,300–1,400 m) shaped by cool fungicide-free nights, clean mineral rivers (Cd < 0.3 mg/kg), and UV stress — elevated flavanol density, strictly limited vintage.',
    },
    gradient: 'linear-gradient(125deg, #4C0519 0%, #9F1239 50%, #D97706 100%)',
    softBg: 'linear-gradient(135deg, rgba(159, 18, 57, 0.09) 0%, rgba(217, 119, 6, 0.06) 100%)',
    accent: '#9F1239',
    textOnGradient: '#FFFFFF',
    fallbackImage: '/images/helio-v2/ruby-lavender-elixir.jpg',
  },
  edicion: {
    id: 'edicion',
    rank: 4,
    stars: '★★★★',
    priceRangeLabel: '$215+/kg',
    name: {
      es: 'Edición de Colección',
      en: "Collector's Edition",
    },
    shortTag: {
      es: 'Colección',
      en: 'Collector',
    },
    explainer: {
      es: 'Añadas numeradas ultra-escasas de árboles centenarios de montaña seleccionados grano a grano: el Grand Cru de los Andes Amazónicos.',
      en: 'Ultra-scarce numbered vintages from individual century-old mountain trees selected bean by bean — Grand Cru of the Amazonian Andes.',
    },
    gradient: 'linear-gradient(125deg, #1E1B4B 0%, #854D0E 52%, #CA8A04 100%)',
    softBg: 'linear-gradient(135deg, rgba(30, 27, 75, 0.09) 0%, rgba(202, 138, 4, 0.08) 100%)',
    accent: '#A16207',
    textOnGradient: '#FFFFFF',
    fallbackImage: '/images/helio-v2/ritual-chunks-cup.jpg',
  },
};

export function resolveLotCategoryIdByPrice(pricePerKgUsd: number): LotCategoryId {
  if (pricePerKgUsd > 210) return 'edicion';
  if (pricePerKgUsd > 155) return 'reserva';
  if (pricePerKgUsd > 115) return 'seleccion';
  return 'clasico';
}

export function resolveLotCategory(
  lot: Pick<InventoryLot, 'category' | 'pricePerKgUsd'>,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
): LotCategoryMeta {
  if (lot.category && lot.category in LOT_CATEGORIES) {
    return LOT_CATEGORIES[lot.category];
  }
  const pricePerKg = resolveLotPricePerKg(lot, config);
  return LOT_CATEGORIES[resolveLotCategoryIdByPrice(pricePerKg)];
}

const LEGACY_IMAGE_REMAP: Record<string, string> = {
  '/hero-oro-purpura-full.jpg': '/images/helio-v2/hero-oro-purpura-full.jpg',
  '/hero-oro-purpura.jpg': '/images/helio-v2/hero-oro-purpura.jpg',
  '/images/apothecary-packaging.jpg': '/images/helio-v2/apothecary-packaging.jpg',
  '/images/bg-b2b.jpg': '/images/helio-v2/bg-b2b.jpg',
  '/images/bg-beneficios.jpg': '/images/helio-v2/bg-beneficios.jpg',
  '/images/bg-diferencia.jpg': '/images/helio-v2/bg-diferencia.jpg',
  '/images/glassy-fracture.jpg': '/images/helio-v2/glassy-fracture.jpg',
  '/images/knife-shavings-scale.jpg': '/images/helio-v2/knife-shavings-scale.jpg',
  '/images/lot-bayanes-seleccion.jpg': '/images/helio-v2/lot-bayanes-seleccion.jpg',
  '/images/lot-napurak-clasico.jpg': '/images/helio-v2/lot-napurak-clasico.jpg',
  '/images/ritual-chunks-cup.jpg': '/images/helio-v2/ritual-chunks-cup.jpg',
  '/images/ruby-lavender-elixir.jpg': '/images/helio-v2/ruby-lavender-elixir.jpg',
  '/images/zamora-origin.jpg': '/images/helio-v2/zamora-origin.jpg',
  '/images/helio/hero-oro-purpura-full.jpg': '/images/helio-v2/hero-oro-purpura-full.jpg',
  '/images/helio/hero-oro-purpura.jpg': '/images/helio-v2/hero-oro-purpura.jpg',
  '/images/helio/apothecary-packaging.jpg': '/images/helio-v2/apothecary-packaging.jpg',
  '/images/helio/bg-b2b.jpg': '/images/helio-v2/bg-b2b.jpg',
  '/images/helio/bg-beneficios.jpg': '/images/helio-v2/bg-beneficios.jpg',
  '/images/helio/bg-diferencia.jpg': '/images/helio-v2/bg-diferencia.jpg',
  '/images/helio/glassy-fracture.jpg': '/images/helio-v2/glassy-fracture.jpg',
  '/images/helio/knife-shavings-scale.jpg': '/images/helio-v2/knife-shavings-scale.jpg',
  '/images/helio/lot-bayanes-seleccion.jpg': '/images/helio-v2/lot-bayanes-seleccion.jpg',
  '/images/helio/lot-napurak-clasico.jpg': '/images/helio-v2/lot-napurak-clasico.jpg',
  '/images/helio/ritual-chunks-cup.jpg': '/images/helio-v2/ritual-chunks-cup.jpg',
  '/images/helio/ruby-lavender-elixir.jpg': '/images/helio-v2/ruby-lavender-elixir.jpg',
  '/images/helio/zamora-origin.jpg': '/images/helio-v2/zamora-origin.jpg',
};

export function resolveLotImageUrl(
  lot: Pick<
    InventoryLot,
    'imageUrl' | 'imagePromptSummary' | 'category' | 'pricePerKgUsd' | 'incaTrailLot'
  >,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
): string {
  const categoryFallback = resolveLotCategory(lot, config).fallbackImage;
  const rawUrl = lot.imageUrl?.trim();
  if (rawUrl) {
    if (rawUrl in LEGACY_IMAGE_REMAP) {
      return LEGACY_IMAGE_REMAP[rawUrl];
    }
    return rawUrl;
  }
  if (lot.incaTrailLot?.heroImageUrl?.trim()) {
    return lot.incaTrailLot.heroImageUrl.trim();
  }
  return categoryFallback;
}

const GENERIC_BASE_INGREDIENT_PATTERNS = [
  /cacao/i,
  /panela/i,
  /az[uú]car/i,
  /sugar/i,
  /cascarilla/i,
  /hull-free/i,
];

function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Extracts concise, distinctive botanical / recipe highlight pills from a lot formula
 * so customers can tell batches apart in 1 second.
 */
export function extractIngredientHighlights(
  formulaText: string,
  lang: Lang,
  maxItems = 4,
): string[] {
  const normalized = formulaText
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+y\s+/gi, ', ')
    .replace(/\s+&\s+/g, ', ')
    .replace(/\s+and\s+/gi, ', ');

  const rawParts = normalized
    .split(/[,;•·]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const cacaoMatch = formulaText.match(/\b(\d{2,3}\s*%\s*cacao[^,]*)/i);
  const cacaoBadge = cacaoMatch
    ? `${cacaoMatch[1].match(/\d{2,3}%/)?.[0] ?? '70%'} ${lang === 'es' ? 'cacao vivo' : 'living cacao'}`
    : null;

  const distinctive: string[] = [];
  for (const part of rawParts) {
    const clean = part
      .replace(/^\d+\s*%\s*/i, '')
      .replace(/[.,;:]+$/g, '')
      .trim();
    if (!clean || clean.length < 2) continue;
    if (GENERIC_BASE_INGREDIENT_PATTERNS.some((re) => re.test(clean))) continue;

    let truncated = clean;
    if (clean.length > 32) {
      const slice = clean.slice(0, 31).trim();
      const lastSpace = slice.lastIndexOf(' ');
      const cut = lastSpace >= 16 ? slice.slice(0, lastSpace).trim() : slice;
      truncated = `${cut}…`;
    }
    const label = capitalizeFirst(truncated);
    if (!distinctive.some((existing) => existing.toLowerCase() === label.toLowerCase())) {
      distinctive.push(label);
    }
    if (distinctive.length >= maxItems) break;
  }

  if (distinctive.length === 0 && cacaoBadge) {
    return [cacaoBadge];
  }

  return distinctive;
}

export function formatAltitudeFromMeters(altitudeM?: number): string {
  if (typeof altitudeM !== 'number' || !Number.isFinite(altitudeM) || altitudeM <= 0) {
    return '1,150 m s.n.m.';
  }
  return `${Math.round(altitudeM).toLocaleString('en-US')} m s.n.m.`;
}
