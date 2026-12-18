import QRCode from 'qrcode';
import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import { resolveLotCategory, resolveLotImageUrl, type LotCategoryMeta } from './lotCategories';
import {
  WHATSAPP_CLUB_URL,
  formatBlockPrice,
  resolveActiveWhatsAppPhone,
  resolveLotPricePerGram,
} from './whatsapp';

export type StatusPillar = 'product' | 'benefit' | 'origin';

export type StatusDesignStyle =
  | 'porcelain_poster'
  | 'obsidian_manifesto'
  | 'atmospheric_story'
  | 'editorial_metric';

export type StatusAudience = 'prospect' | 'client' | 'both';

export interface DailyStatusSelection {
  productIndex: number;
  benefitIndex: number;
  originIndex: number;
}

export interface DailyStatusPackPlan {
  selection: DailyStatusSelection;
  styles: Record<StatusPillar, StatusDesignStyle>;
  images: Record<StatusPillar, string>;
}

export interface DailyStatusRenderOptions {
  customImages?: Partial<Record<StatusPillar, string>>;
  styles?: Partial<Record<StatusPillar, StatusDesignStyle>>;
  featuredLotId?: string;
  includeQr?: boolean;
}

export interface DailyStatusRenderResult {
  pillar: StatusPillar;
  slideId: string;
  style: StatusDesignStyle;
  audience: StatusAudience;
  pillarLabel: string;
  title: string;
  caption: string;
  imageUsed: string;
  blob: Blob;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

export interface StatusDesignStyleMeta {
  id: StatusDesignStyle;
  label: { es: string; en: string };
  shortLabel: { es: string; en: string };
  surface: 'light' | 'dark' | 'photo';
}

export interface CuratedStatusImage {
  id: string;
  src: string;
  aspect: '9:16' | '3:4' | '4:3' | '16:9';
  focalX: number;
  focalY: number;
  pillars: StatusPillar[];
  label: { es: string; en: string };
}

interface StatusCopyBlock {
  eyebrow: string;
  headline: string;
  body: string;
  heroStat: string;
  statLabel: string;
  geoTag?: string;
  footerStamp?: string;
  chips?: string[];
  ctaText: string;
  statusCaption: string;
}

export interface StatusSlideBlueprint {
  id: string;
  pillar: StatusPillar;
  audience: StatusAudience;
  image: string;
  allowedImages: string[];
  accentHex: string;
  accentOnDark: string;
  es: StatusCopyBlock;
  en: StatusCopyBlock;
}

export const STATUS_DESIGN_STYLES: StatusDesignStyleMeta[] = [
  {
    id: 'porcelain_poster',
    label: {
      es: 'Cartel Porcelana (Swiss Claro)',
      en: 'Porcelain Poster (Swiss Light)',
    },
    shortLabel: { es: 'Porcelana', en: 'Porcelain' },
    surface: 'light',
  },
  {
    id: 'obsidian_manifesto',
    label: {
      es: 'Manifiesto Obsidiana (Oscuro)',
      en: 'Obsidian Manifesto (Dark)',
    },
    shortLabel: { es: 'Obsidiana', en: 'Obsidian' },
    surface: 'dark',
  },
  {
    id: 'atmospheric_story',
    label: {
      es: 'Velo Atmosférico (9:16 Inmersivo)',
      en: 'Atmospheric Story (9:16 Veil)',
    },
    shortLabel: { es: 'Atmosférico', en: 'Atmospheric' },
    surface: 'photo',
  },
  {
    id: 'editorial_metric',
    label: {
      es: 'Cifra Editorial / Drop Vivo',
      en: 'Editorial Metric / Live Drop',
    },
    shortLabel: { es: 'Métrica / Drop', en: 'Metric / Drop' },
    surface: 'light',
  },
];

export const CURATED_STATUS_IMAGES: CuratedStatusImage[] = [
  {
    id: 'wa-morning-elixir',
    src: '/images/helio-v2/wa-morning-elixir-9x16.jpg',
    aspect: '9:16',
    focalX: 0.5,
    focalY: 0.46,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Elixir humeante + trozos y hierba luisa (9:16)',
      en: 'Steaming elixir + chunks & verbena (9:16)',
    },
  },
  {
    id: 'wa-synergy-spices',
    src: '/images/helio-v2/wa-synergy-spices-9x16.jpg',
    aspect: '9:16',
    focalX: 0.5,
    focalY: 0.5,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Sinergia amazónica: hibisco, vainilla, maca y pimienta (9:16)',
      en: 'Amazonian synergy flat-lay with botanicals (9:16)',
    },
  },
  {
    id: 'wa-ceremonial-cleave',
    src: '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    aspect: '9:16',
    focalX: 0.5,
    focalY: 0.44,
    pillars: ['product', 'benefit', 'origin'],
    label: {
      es: 'Ritual de corte con cuchillo y vaso caliente (9:16)',
      en: 'Artisan block cleaving & hot elixir glass (9:16)',
    },
  },
  {
    id: 'wa-purple-fracture',
    src: '/images/helio-v2/wa-purple-fracture-9x16.jpg',
    aspect: '9:16',
    focalX: 0.5,
    focalY: 0.42,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Fractura violeta-ciruela + nibs púrpuras sin cáscara (9:16)',
      en: 'Violet-plum fracture + husk-free purple nibs (9:16)',
    },
  },
  {
    id: 'wa-zamora-canopy',
    src: '/images/helio-v2/wa-zamora-canopy-9x16.jpg',
    aspect: '9:16',
    focalX: 0.48,
    focalY: 0.3,
    pillars: ['origin'],
    label: {
      es: 'Cacao Nacional (verde/amarillo) en Zamora (9:16)',
      en: 'Cacao Nacional (green/golden pods) in Zamora (9:16)',
    },
  },
  {
    id: 'wa-forcipomyia-pollinator',
    src: '/images/helio-v2/wa-forcipomyia-pollinator-9x16.jpg',
    aspect: '9:16',
    focalX: 0.52,
    focalY: 0.38,
    pillars: ['origin', 'benefit'],
    label: {
      es: 'Mosquita Forcipomyia en flor de Cacao Nacional (9:16)',
      en: 'Native Forcipomyia midge on Cacao Nacional blossom (9:16)',
    },
  },
  {
    id: 'wa-monolith-vacuum',
    src: '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    aspect: '9:16',
    focalX: 0.5,
    focalY: 0.48,
    pillars: ['product', 'origin'],
    label: {
      es: 'Monolito + bolsa plateada sellada al vacío (9:16)',
      en: 'Monolith block + vacuum barrier pouch (9:16)',
    },
  },
  {
    id: 'wa-gourmet-eat',
    src: '/images/helio-v2/wa-gourmet-eat-9x16.jpg',
    aspect: '9:16',
    focalX: 0.5,
    focalY: 0.48,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Trozos gourmet sobre basalto + sal y vainilla (9:16)',
      en: 'Gourmet chunks on slate + salt & vanilla (9:16)',
    },
  },
  {
    id: 'hero-oro-purpura-full',
    src: '/images/helio-v2/hero-oro-purpura-full.jpg',
    aspect: '3:4',
    focalX: 0.5,
    focalY: 0.44,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Elixir clásico con cáustica violeta (3:4)',
      en: 'Signature elixir & violet caustics (3:4)',
    },
  },
  {
    id: 'ritual-chunks-cup',
    src: '/images/helio-v2/ritual-chunks-cup.jpg',
    aspect: '4:3',
    focalX: 0.5,
    focalY: 0.46,
    pillars: ['product', 'benefit', 'origin'],
    label: {
      es: 'Manos cortando bloque + taza borosilicato',
      en: 'Hands cleaving block + borosilicate glass',
    },
  },
  {
    id: 'apothecary-packaging',
    src: '/images/helio-v2/apothecary-packaging.jpg',
    aspect: '4:3',
    focalX: 0.5,
    focalY: 0.48,
    pillars: ['origin', 'product'],
    label: {
      es: 'Bolsa hermética al vacío + trozos y nibs',
      en: 'Vacuum pouch + chunks & pure nibs',
    },
  },
  {
    id: 'lot-napurak-clasico',
    src: '/images/helio-v2/lot-napurak-clasico.jpg',
    aspect: '4:3',
    focalX: 0.5,
    focalY: 0.48,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Sinergia ancestral: hibisco, maca, guayusa y pimienta',
      en: 'Ancestral synergy: hibiscus, maca, guayusa & pepper',
    },
  },
  {
    id: 'lot-bayanes-seleccion',
    src: '/images/helio-v2/lot-bayanes-seleccion.jpg',
    aspect: '4:3',
    focalX: 0.5,
    focalY: 0.48,
    pillars: ['product', 'benefit', 'origin'],
    label: {
      es: 'Vainilla nativa + sal marina sobre piedra andina',
      en: 'Native vanilla + sea salt on Andean stone',
    },
  },
  {
    id: 'hero-oro-purpura',
    src: '/images/helio-v2/hero-oro-purpura.jpg',
    aspect: '16:9',
    focalX: 0.48,
    focalY: 0.48,
    pillars: ['product', 'benefit'],
    label: {
      es: 'Hero panorámico porcelana y piedra andina',
      en: 'Wide hero on porcelain & Andean stone',
    },
  },
  {
    id: 'bg-b2b',
    src: '/images/helio-v2/bg-b2b.jpg',
    aspect: '16:9',
    focalX: 0.54,
    focalY: 0.46,
    pillars: ['product', 'origin'],
    label: {
      es: 'Serie de 5 bloques monolitos + cuchillo acero',
      en: 'Row of 5 monolith blocks + steel knife',
    },
  },
  {
    id: 'zamora-origin',
    src: '/images/helio-v2/zamora-origin.jpg',
    aspect: '16:9',
    focalX: 0.46,
    focalY: 0.42,
    pillars: ['origin'],
    label: {
      es: 'Chakra Cacao Nacional (mazorcas verdes y amarillas)',
      en: 'Zamora Cacao Nacional chakra (green & golden pods)',
    },
  },
];

export const PRODUCT_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'product-living',
    pillar: 'product',
    audience: 'prospect',
    image: '/images/helio-v2/hero-oro-purpura.jpg',
    allowedImages: [
      '/images/helio-v2/hero-oro-purpura.jpg',
      '/images/helio-v2/wa-morning-elixir-9x16.jpg',
      '/images/helio-v2/hero-oro-purpura-full.jpg',
      '/images/helio-v2/wa-purple-fracture-9x16.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'CACAO PÚRPURA VIVO · 0% TUESTE',
      heroStat: '0%',
      statLabel: 'FERMENTACIÓN NI TUESTE',
      headline: 'NO ES CHOCOLATE.\nES CACAO VIVO.',
      body: 'Pasta viva de Cacao Nacional relicto con 0% fermentación ni tueste. Conserva su color púrpura y potencia intacta.',
      chips: ['0% FERMENTACIÓN', '0% TUESTE', 'SIN CASCARILLA'],
      ctaText: 'Responde BLOQUES para ver el stock hoy',
      statusCaption:
        '🟣 *NO ES CHOCOLATE. ES CACAO PÚRPURA VIVO.*\n0% fermentación, 0% tueste y sin cascarilla. Conserva intactos sus antioxidantes y su color natural.\n\nResponde *BLOQUES* para recibir los pesos disponibles hoy.',
    },
    en: {
      eyebrow: 'LIVING PURPLE CACAO · 0% ROAST',
      heroStat: '0%',
      statLabel: 'FERMENTATION OR ROAST',
      headline: 'NOT CHOCOLATE.\nLIVING CACAO.',
      body: 'Living heirloom Nacional cacao paste with 0% fermentation and 0% roasting. Preserves true purple potency.',
      chips: ['0% FERMENTATION', '0% ROAST', 'HULL-FREE'],
      ctaText: 'Reply BLOCKS for today’s live stock',
      statusCaption:
        '🟣 *NOT CHOCOLATE. LIVING PURPLE CACAO.*\n0% fermentation, 0% roasting, completely hull-free. Preserves native polyphenols and true violet color.\n\nReply *BLOCKS* to receive today’s available weights.',
    },
  },
  {
    id: 'product-two-tech',
    pillar: 'product',
    audience: 'prospect',
    image: '/images/helio-v2/wa-purple-fracture-9x16.jpg',
    allowedImages: [
      '/images/helio-v2/wa-purple-fracture-9x16.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'DOS TECNOLOGÍAS · CERO RIVALIDAD',
      heroStat: '180 °C',
      statLabel: 'TUESTE CLÁSICO VS. VACÍO SUAVE',
      headline: 'DOS TECNOLOGÍAS.\nOTRA MISIÓN.',
      body: 'El chocolate fermenta y tuesta hasta 180 °C. Nuestra misión difiere: vacío suave sin tueste para preservar el grano.',
      chips: ['MISMA MATERIA PRIMA', 'VACÍO SUAVE PROPIO', 'BIOQUÍMICA VIVA'],
      ctaText: 'Descubre la diferencia en tu taza hoy',
      statusCaption:
        '⚖️ *¿POR QUÉ ES PÚRPURA Y NO MARRÓN?*\nRespetamos el arte chocolatero (que fermenta y tuesta hasta 180 °C). Nosotros usamos vacío suave sin tueste para preservar el grano vivo.\n\nResponde *BLOQUES* para probarlo.',
    },
    en: {
      eyebrow: 'TWO TECHNOLOGIES · ZERO RIVALRY',
      heroStat: '180 °C',
      statLabel: 'CLASSIC ROAST VS. GENTLE VACUUM',
      headline: 'TWO TECHNOLOGIES.\nA DIFFERENT MISSION.',
      body: 'Fine chocolate ferments and roasts up to 180 °C. Our mission differs: gentle vacuum with no roast to keep cacao alive.',
      chips: ['SAME NOBLE BEAN', 'PROPRIETARY VACUUM', 'LIVING CHEMISTRY'],
      ctaText: 'Taste the difference in your cup today',
      statusCaption:
        '⚖️ *WHY PURPLE AND NOT BROWN?*\nFine chocolate ferments and roasts up to 180 °C. We use gentle vacuum stabilization with zero roast so living phytonutrients survive.\n\nReply *BLOCKS* to order your first monolith.',
    },
  },
  {
    id: 'product-synergy',
    pillar: 'product',
    audience: 'both',
    image: '/images/helio-v2/lot-napurak-clasico.jpg',
    allowedImages: [
      '/images/helio-v2/lot-napurak-clasico.jpg',
      '/images/helio-v2/wa-synergy-spices-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'ARQUITECTURA DE 4 FUERZAS',
      heroStat: '4×',
      statLabel: 'FUERZAS EN UN SOLO BLOQUE',
      headline: 'MÁS QUE CRUDO:\nSINERGIA REAL.',
      body: 'Cacao vivo unido a ishpingo, vainilla nativa, hibisco, maca, guayusa y copaiba para multiplicar su absorción.',
      chips: ['4 FUERZAS UNIDAS', 'ALTA ABSORCIÓN', 'ESPECIAS DE SELVA'],
      ctaText: 'Pide la carta de fórmulas botánicas',
      statusCaption:
        '🌿 *MÁS QUE GRANO CRUDO: SINERGIA AMAZÓNICA*\nCada bloque une Cacao Nacional relicto, altura (700–1,400 m), vacío suave sin tueste y especias de la selva.\n\nResponde *LOTES* para ver las fórmulas disponibles.',
    },
    en: {
      eyebrow: '4-FORCE ARCHITECTURE',
      heroStat: '4×',
      statLabel: 'FORCES IN ONE MONOLITH',
      headline: 'BEYOND RAW:\nAMAZONIAN SYNERGY.',
      body: 'Living cacao paired with ishpingo, native vanilla, hibiscus, maca, guayusa, and copaiba to boost absorption.',
      chips: ['4 FORCES COMBINED', 'HIGH ABSORPTION', 'JUNGLE BOTANICALS'],
      ctaText: 'Explore active botanical formulas',
      statusCaption:
        '🌿 *MORE THAN RAW CACAO: AMAZONIAN SYNERGY*\nFour forces in one block: relic Nacional cacao, montane chakras (700–1,400 m), gentle vacuum, and activating jungle spices.\n\nReply *LOTS* for active harvests.',
    },
  },
  {
    id: 'product-ritual',
    pillar: 'product',
    audience: 'client',
    image: '/images/helio-v2/ritual-chunks-cup.jpg',
    allowedImages: [
      '/images/helio-v2/ritual-chunks-cup.jpg',
      '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
      '/images/helio-v2/wa-morning-elixir-9x16.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'CONSEJO PARA CLIENTES · TAZA PERFECTA',
      heroStat: '72–75 °C',
      statLabel: 'TEMPERATURA IDEAL EN TAZA',
      headline: 'NUNCA HIERVAS\nTU CACAO VIVO.',
      body: 'Dos cucharadas (20 g) en 180 ml de agua a 72–75 °C sin hervir. Bate 20 s y logra espuma sedosa en taza.',
      chips: ['20 g = 1 TAZA', '72–75 °C SIN HERVIR', 'SIN BALANZA'],
      ctaText: 'Tu ritual diario listo en 30 segundos',
      statusCaption:
        '☕ *TU RITUAL EN 30 SEGUNDOS (SIN BALANZA)*\n1. Parte trozos con cuchillo\n2. Mide 2 cdas. soperas (20 g)\n3. Bate 20 s en agua caliente a 72–75 °C sin hervir.\n\nResponde *QUIERO* para reponer tu bloque.',
    },
    en: {
      eyebrow: 'CLIENT BREWING TIP · 30-SECOND RITUAL',
      heroStat: '72–75 °C',
      statLabel: 'IDEAL BREWING WATER',
      headline: 'NEVER BOIL YOUR\nLIVING CACAO.',
      body: 'Whisk 2 tbsp (20 g) in 180 ml hot water at 72–75 °C (never boiling) for 20 s to craft a silky plum elixir.',
      chips: ['20 g = 1 CUP', '72–75 °C NO BOIL', 'NO SCALE NEEDED'],
      ctaText: 'Your daily ritual ready in 30 seconds',
      statusCaption:
        '☕ *30-SECOND DAILY RITUAL (NO SCALE NEEDED)*\n1. Cleave chunks with a knife\n2. Scoop 2 tbsp (20 g)\n3. Whisk 20 s in hot water at 72–75 °C (never boiling).\n\nReply *BLOCKS* to restock today.',
    },
  },
  {
    id: 'product-three-worlds',
    pillar: 'product',
    audience: 'client',
    image: '/images/helio-v2/lot-bayanes-seleccion.jpg',
    allowedImages: [
      '/images/helio-v2/lot-bayanes-seleccion.jpg',
      '/images/helio-v2/wa-gourmet-eat-9x16.jpg',
    ],
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'GUÍA DE CONSUMO · TRES DOSIS',
      heroStat: '3',
      statLabel: 'RITUALES CON UN SOLO BLOQUE',
      headline: 'UN BLOQUE,\nTRES RITUALES.',
      body: 'Un solo bloque versátil: 5–10 g directo gourmet, 20 g en taza diaria o 40 g para práctica ceremonial.',
      chips: ['5–10 g GOURMET', '20 g FUNCIONAL', '40 g CEREMONIAL'],
      ctaText: 'Elige tu gramaje ideal por WhatsApp',
      statusCaption:
        '✨ *TRES MUNDOS EN UN SOLO BLOQUE*\n• Gourmet: 5–10 g directo en boca\n• Funcional: 20 g en taza para 4–6 h de enfoque\n• Ceremonia: 40 g para introspección cálida.\n\nResponde *BLOQUES* para elegir tu tamaño.',
    },
    en: {
      eyebrow: 'CLIENT GUIDE · THREE RITUALS',
      heroStat: '3',
      statLabel: 'RITUALS FROM ONE BLOCK',
      headline: 'ONE BLOCK,\nTHREE RITUALS.',
      body: 'One versatile monolith: 5–10 g gourmet bite, 20 g daily focus cup, or 40 g ceremonial pour.',
      chips: ['5–10 g GOURMET', '20 g FUNCTIONAL', '40 g CEREMONIAL'],
      ctaText: 'Choose your dose and vintage today',
      statusCaption:
        '✨ *THREE WORLDS IN ONE MONOLITH*\n• Gourmet: 5–10 g direct melt\n• Functional: 20 g cup for 4–6 h steady focus\n• Ceremonial: 40 g pour for deep presence.\n\nReply *BLOCKS* to pick your weight.',
    },
  },
  {
    id: 'product-blocks',
    pillar: 'product',
    audience: 'client',
    image: '/images/helio-v2/apothecary-packaging.jpg',
    allowedImages: [
      '/images/helio-v2/apothecary-packaging.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'CONSERVACIÓN DE TU BLOQUE',
      heroStat: '100%',
      statLabel: 'CORTE A MANO · SELLADO EN ZAMORA',
      headline: 'CUIDA LA FRESCURA\nDE TU BLOQUE.',
      body: 'Cierra bien tu bolsa metalizada en un lugar fresco y seco tras cada corte para cuidar aroma y manteca virgen.',
      chips: ['TIRAJE LIMITADO', 'SELLADO AL VACÍO', 'QR TRAZABLE'],
      ctaText: 'Piezas únicas numeradas · Pide el tuyo',
      statusCaption:
        '📦 *MONOLITOS ÚNICOS CON PESO EXACTO*\nCada bloque se corta a mano, se sella al vacío en Zamora y lleva su número único. Guárdalo cerrado en lugar fresco y seco.\n\nResponde *PESOS* para ver los bloques de hoy.',
    },
    en: {
      eyebrow: 'CLIENT CARE · BARRIER POUCH',
      heroStat: '100%',
      statLabel: 'HAND-CUT · SEALED IN ZAMORA',
      headline: 'KEEP EVERY CUT\nAT PEAK FRESHNESS.',
      body: 'Reseal your barrier pouch in a cool, dry place after every cut to protect volatile aroma and virgin cacao butter.',
      chips: ['LIMITED RUN', 'VACUUM SEALED', 'QR TRACEABLE'],
      ctaText: 'One-of-a-kind pieces · Reserve yours',
      statusCaption:
        '📦 *ONE-OF-A-KIND HAND-CUT MONOLITHS*\nCut by hand, vacuum-sealed in Zamora, and tagged with exact gram weight. Keep pouch sealed in a cool, dry cabinet.\n\nReply *WEIGHTS* to see available pieces.',
    },
  },
  {
    id: 'product-live-drop',
    pillar: 'product',
    audience: 'both',
    image: '/images/helio-v2/hero-oro-purpura-full.jpg',
    allowedImages: [
      '/images/helio-v2/hero-oro-purpura-full.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
      '/images/helio-v2/bg-b2b.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'DROP DE COSECHA EN VIVO',
      heroStat: '24–48 h',
      statLabel: 'DESPACHO INMEDIATO DESDE ZAMORA',
      headline: 'BLOQUES FRESCOS\nDISPONIBLES HOY.',
      body: 'Ediciones numeradas cortadas a mano y selladas al vacío en Zamora. Envío rápido en 24–48 h por Servientrega.',
      chips: ['STOCK EN VIVO', 'ENVÍO 24–48 H', 'DEUNA! · PAYPHONE'],
      ctaText: 'Responde con el # de bloque para apartar',
      statusCaption:
        '🟢 *STOCK EN VIVO DISPONIBLE HOY*\nTenemos bloques recién liberados de nuestras cosechas en Zamora-Chinchipe, listos para envío Servientrega en 24–48 h.\n\nResponde *RESERVAR* para apartar el tuyo.',
    },
    en: {
      eyebrow: 'LIVE HARVEST DROP',
      heroStat: '24–48 h',
      statLabel: 'IMMEDIATE DISPATCH FROM ZAMORA',
      headline: 'FRESH BLOCKS\nAVAILABLE TODAY.',
      body: 'Hand-cut numbered vintages vacuum-sealed in Zamora. Rapid dispatch nationwide via 24–48 h courier.',
      chips: ['LIVE STOCK', '24–48 H SHIPPING', 'DIRECT ORDER'],
      ctaText: 'Reply with the block # to reserve today',
      statusCaption:
        '🟢 *LIVE HARVEST BLOCKS AVAILABLE TODAY*\nFreshly sealed monoliths from Zamora-Chinchipe ready for fast Servientrega delivery across Ecuador.\n\nReply *RESERVE* to claim your block.',
    },
  },
  {
    id: 'product-b2b',
    pillar: 'product',
    audience: 'prospect',
    image: '/images/helio-v2/bg-b2b.jpg',
    allowedImages: [
      '/images/helio-v2/bg-b2b.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    ],
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'ALIADOS B2B · CAFETERÍAS Y RETIROS',
      heroStat: '40%',
      statLabel: 'DESCUENTO DIRECT TRADE B2B',
      headline: 'CACAO VIVO PARA\nTU CAFETERÍA.',
      body: 'Cafeterías de especialidad, retiros y tiendas acceden a Trato Directo con 40% de descuento desde 3 kg mensuales.',
      chips: ['40% DCTO B2B', 'DESDE 3 KG MENSUALES', 'TRATO DIRECTO'],
      ctaText: 'Responde B2B con tu ciudad y muestras',
      statusCaption:
        '🤝 *PROGRAMA B2B PARA CAFETERÍAS, RETIROS Y TIENDAS*\nSuma cacao púrpura vivo a tu menú funcional o carta ceremonial: 40% de descuento permanente desde 3 kg mensuales.\n\nResponde *B2B* junto con tu ciudad.',
    },
    en: {
      eyebrow: 'B2B PARTNERS · CAFÉS & RETREATS',
      heroStat: '40%',
      statLabel: 'DIRECT TRADE B2B DISCOUNT',
      headline: 'LIVING CACAO FOR\nYOUR CAFÉ MENU.',
      body: 'Specialty cafés, retreat sanctuaries, and wellness stores receive Direct Trade terms: 40% off from 3 kg monthly.',
      chips: ['40% B2B DISCOUNT', 'FROM 3 KG MONTHLY', 'DIRECT TRADE'],
      ctaText: 'Reply B2B for partner terms & tasting',
      statusCaption:
        '🤝 *B2B ALLOCATION FOR CAFÉS, RETREATS & STORES*\nElevate your menu with living purple cacao: 40% standing discount starting at 3 kg per month.\n\nReply *B2B* with your city to connect.',
    },
  },
];

export const BENEFIT_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'benefit-focus',
    pillar: 'benefit',
    audience: 'prospect',
    image: '/images/helio-v2/hero-oro-purpura.jpg',
    allowedImages: [
      '/images/helio-v2/hero-oro-purpura.jpg',
      '/images/helio-v2/wa-morning-elixir-9x16.jpg',
      '/images/helio-v2/hero-oro-purpura-full.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · TEOBROMINA NATIVA',
      heroStat: '4–6 h',
      statLabel: 'ENFOQUE LIMPIO SIN BAJÓN',
      headline: 'ENERGÍA ESTABLE,\nSIN NERVIOSISMO.',
      body: 'La teobromina nativa del Cacao Nacional impulsa el flujo cerebral durante horas, sin nerviosismo ni caída brusca.',
      chips: ['CLARIDAD MENTAL', 'CERO TAQUICARDIA', 'SIN CAÍDA BRUSCA'],
      ctaText: 'Cambia tu segundo café por cacao vivo',
      statusCaption:
        '⚡ *4–6 HORAS DE ENFOQUE LIMPIO SIN BAJÓN*\nLa teobromina natural de nuestro Cacao Nacional relicto oxigena la mente de forma suave, sin nerviosismo.\n\nResponde *ENFOQUE* y te ayudamos a elegir tu bloque.',
    },
    en: {
      eyebrow: 'BENEFITS · NATIVE THEOBROMINE',
      heroStat: '4–6 h',
      statLabel: 'CLEAN FOCUS, ZERO CRASH',
      headline: 'STEADY ENERGY,\nZERO JITTERS.',
      body: 'Native theobromine supports steady cerebral flow and sharp mental clarity for hours, without jitters or crash.',
      chips: ['MENTAL CLARITY', 'ZERO JITTERS', 'NO COFFEE CRASH'],
      ctaText: 'Swap afternoon coffee for living cacao',
      statusCaption:
        '⚡ *4–6 HOURS OF CLEAN FOCUS WITH NO CRASH*\nNatural theobromine in our relic Nacional cacao delivers smooth alertness without racing heartbeats.\n\nReply *FOCUS* for block recommendations.',
    },
  },
  {
    id: 'benefit-antioxidants',
    pillar: 'benefit',
    audience: 'prospect',
    image: '/images/helio-v2/wa-purple-fracture-9x16.jpg',
    allowedImages: [
      '/images/helio-v2/wa-purple-fracture-9x16.jpg',
      '/images/helio-v2/hero-oro-purpura-full.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'BENEFICIOS · POTENCIA CELULAR',
      heroStat: '4–10×',
      statLabel: 'MÁS FLAVANOLES ACTIVOS',
      headline: 'POLIFENOLES VIVOS\nEN CADA TAZA.',
      body: 'Conserva hasta 19.5 mg/g de epicatequina activa frente al 1–4 mg/g que queda tras fermentar y tostar.',
      chips: ['19.5 mg/g EPICATEQUINA', 'ANTOCIANINAS PÚRPURAS', '0% TUESTE'],
      ctaText: 'Nutrición celular en cada taza de 20 g',
      statusCaption:
        '🟣 *HASTA 10× MÁS ANTIOXIDANTES VIVOS*\nSin fermentación ni tueste, cada gramo preserva hasta 19.5 mg/g de epicatequina activa y antocianinas púrpuras intactas.\n\nResponde *BLOQUES* para ver stock disponible.',
    },
    en: {
      eyebrow: 'BENEFITS · CELLULAR POTENCY',
      heroStat: '4–10×',
      statLabel: 'MORE ACTIVE FLAVANOLS',
      headline: 'LIVING POLYPHENOLS\nIN EVERY CUP.',
      body: 'Retains up to 19.5 mg/g of active epicatechin compared to 1–4 mg/g left after traditional roasting.',
      chips: ['19.5 mg/g EPICATECHIN', 'PURPLE ANTHOCYANINS', '0% ROAST'],
      ctaText: 'Cellular phytonutrient density per 20 g cup',
      statusCaption:
        '🟣 *4–10× HIGHER ACTIVE FLAVANOL DENSITY*\nBy skipping fermentation and roasting, every cup retains up to 19.5 mg/g of living epicatechin and purple anthocyanins.\n\nReply *BLOCKS* to see live lots.',
    },
  },
  {
    id: 'benefit-bioavailability',
    pillar: 'benefit',
    audience: 'both',
    image: '/images/helio-v2/lot-napurak-clasico.jpg',
    allowedImages: [
      '/images/helio-v2/lot-napurak-clasico.jpg',
      '/images/helio-v2/wa-synergy-spices-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · COFACTORES BOTÁNICOS',
      heroStat: '100%',
      statLabel: 'SINERGIA DE ABSORCIÓN REAL',
      headline: 'ESPECIAS QUE\nACTIVAN TU TAZA.',
      body: 'Ishpingo, pimienta negra, ají y guayusa protegen los polifenoles en tu digestión para aprovechar cada gramo.',
      chips: ['BIODISPONIBILIDAD', 'TANINOS EQUILIBRADOS', 'BOTÁNICOS VIVOS'],
      ctaText: 'Conoce los lotes en sinergia botánica',
      statusCaption:
        '🧬 *NO IMPORTA SOLO LO QUE TOMAS, SINO LO QUE ABSORBES*\nLas especias amazónicas protegen los flavanoles en tu digestión para aprovechar cada miligramo.\n\nResponde *SINERGIA* para ver los lotes actuales.',
    },
    en: {
      eyebrow: 'BENEFITS · BOTANICAL COFACTORS',
      heroStat: '100%',
      statLabel: 'HIGH-ABSORPTION SYNERGY',
      headline: 'SPICES THAT\nUNLOCK EVERY GRAM.',
      body: 'Ishpingo, black pepper, chili, and guayusa protect fragile polyphenols during digestion for real uptake.',
      chips: ['BIOAVAILABILITY', 'BALANCED TANNINS', 'LIVING SPICES'],
      ctaText: 'Compare synergy-formulated micro-lots',
      statusCaption:
        '🧬 *IT IS NOT JUST WHAT YOU DRINK - IT IS WHAT YOU ABSORB*\nAmazonian spices safeguard fragile cacao flavanols through digestion for real biological uptake.\n\nReply *SYNERGY* to compare active blends.',
    },
  },
  {
    id: 'benefit-circulation',
    pillar: 'benefit',
    audience: 'prospect',
    image: '/images/helio-v2/hero-oro-purpura.jpg',
    allowedImages: [
      '/images/helio-v2/hero-oro-purpura.jpg',
      '/images/helio-v2/hero-oro-purpura-full.jpg',
      '/images/helio-v2/wa-morning-elixir-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · ÓXIDO NÍTRICO',
      heroStat: '15–45 m',
      statLabel: 'CALOR VITAL Y OXIGENACIÓN',
      headline: 'CORAZÓN FUERTE\nY CIRCULACIÓN.',
      body: 'Flavanoles activos estimulan el óxido nítrico natural, favorecen la circulación y oxigenan mente y cuerpo.',
      chips: ['OXIGENACIÓN', 'PRESIÓN SALUDABLE', 'FLUJO LIMPIO'],
      ctaText: 'Siente el impulso vascular en tu primera taza',
      statusCaption:
        '❤️ *CALOR VITAL Y CIRCULACIÓN EN 15–45 MINUTOS*\nLa epicatequina viva estimula el óxido nítrico natural, ayudando a dilatar vasos sanguíneos y oxigenar cuerpo y mente.\n\nResponde *BLOQUES* para reservar hoy.',
    },
    en: {
      eyebrow: 'BENEFITS · NITRIC OXIDE',
      heroStat: '15–45 m',
      statLabel: 'VITAL WARMTH & OXYGENATION',
      headline: 'HEART HEALTH\n& CIRCULATION.',
      body: 'Living flavanols activate natural nitric oxide, gently supporting blood flow and clean vascular oxygenation.',
      chips: ['OXYGENATION', 'VASCULAR FLOW', 'CLEAN WARMTH'],
      ctaText: 'Feel the vascular lift in your first cup',
      statusCaption:
        '❤️ *ACTIVE CIRCULATION LIFT IN 15–45 MINUTES*\nLiving epicatechin activates natural nitric oxide to support vascular tone and effortless warmth.\n\nReply *BLOCKS* to reserve your first pouch.',
    },
  },
  {
    id: 'benefit-mood',
    pillar: 'benefit',
    audience: 'both',
    image: '/images/helio-v2/lot-bayanes-seleccion.jpg',
    allowedImages: [
      '/images/helio-v2/lot-bayanes-seleccion.jpg',
      '/images/helio-v2/wa-gourmet-eat-9x16.jpg',
    ],
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'BENEFICIOS · ANANDAMIDA + MAGNESIO',
      heroStat: '360°',
      statLabel: 'CALMA ATENTA Y ÁNIMO CLARO',
      headline: 'ÁNIMO ELEVADO\nY CALMA MENTAL.',
      body: 'Grano pelado con su manteca virgen y magnesio biodisponible para sostener el ánimo con serenidad lúcida.',
      chips: ['MAGNESIO NATIVO', 'GRASA VIRGEN INTACTA', 'CERO CASCARILLA'],
      ctaText: 'Bienestar limpio para trabajo y creación',
      statusCaption:
        '🧠 *CALMA ATENTA CON MAGNESIO Y ANANDAMIDA NATIVA*\nPasta íntegra de grano pelado con su manteca virgen intacta para nutrir tu sistema nervioso.\n\nResponde *BLOQUES* para elegir tu cosecha.',
    },
    en: {
      eyebrow: 'BENEFITS · ANANDAMIDE + MAGNESIUM',
      heroStat: '360°',
      statLabel: 'LUCID CALM & UPLIFTED MOOD',
      headline: 'UPLIFTED MOOD\n& CALM CLARITY.',
      body: 'Whole peeled cacao with intact virgin butter and magnesium to lift mood cleanly without heaviness.',
      chips: ['NATIVE MAGNESIUM', 'INTACT CACAO BUTTER', 'HULL-FREE'],
      ctaText: 'Natural clarity for workdays & creation',
      statusCaption:
        '🧠 *CALM CLARITY WITH NATIVE MAGNESIUM & ANANDAMIDE*\nWhole peeled-bean matrix with intact virgin cocoa butter to nourish your nervous system cleanly.\n\nReply *BLOCKS* to explore harvests.',
    },
  },
  {
    id: 'benefit-doses',
    pillar: 'benefit',
    audience: 'client',
    image: '/images/helio-v2/ritual-chunks-cup.jpg',
    allowedImages: [
      '/images/helio-v2/ritual-chunks-cup.jpg',
      '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'GUÍA PRÁCTICA PARA CLIENTES',
      heroStat: '20 g',
      statLabel: '2 CUCHARADAS · SIN BALANZA',
      headline: 'TU DOSIS EXACTA\nEN 30 SEGUNDOS.',
      body: 'Corta trozos con cuchillo: 5–10 g directo, 20 g en taza diaria de enfoque o 40 g para círculos.',
      chips: ['5–10 g DIRECTO', '20 g DIARIO', '40 g CEREMONIAL'],
      ctaText: 'Cada bloque rinde entre 9 y 40 tazas',
      statusCaption:
        '🥄 *3 FORMAS DE TOMAR TU BLOQUE DE ORO PÚRPURA*\n• 5–10 g directo antes de entrenar\n• 20 g (2 cdas.) en 180 ml a 72–75 °C para enfoque\n• 40 g para toma ceremonial.\n\nResponde *PRECIO* para ver rendimiento por bloque.',
    },
    en: {
      eyebrow: 'CLIENT DOSAGE GUIDE · NO SCALE',
      heroStat: '20 g',
      statLabel: '2 TABLESPOONS · DAILY CUP',
      headline: 'YOUR EXACT DOSE\nIN 30 SECONDS.',
      body: 'Cleave chunks to suit your hour: 5–10 g pre-workout, 20 g daily focus cup, or 40 g ceremonial pour.',
      chips: ['5–10 g DIRECT', '20 g DAILY CUP', '40 g CEREMONIAL'],
      ctaText: 'Each monolith yields 9 to 40 servings',
      statusCaption:
        '🥄 *3 WAYS TO ENJOY YOUR ORO PÚRPURA BLOCK*\n• 5–10 g chewed raw pre-training\n• 20 g (2 tbsp) in 180 ml at 72–75 °C for focus\n• 40 g for ceremonial depth.\n\nReply *BLOCKS* to see cup yield per block.',
    },
  },
  {
    id: 'benefit-microbiota',
    pillar: 'benefit',
    audience: 'both',
    image: '/images/helio-v2/lot-napurak-clasico.jpg',
    allowedImages: [
      '/images/helio-v2/lot-napurak-clasico.jpg',
      '/images/helio-v2/wa-synergy-spices-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · DIGESTIÓN Y DEFENSAS',
      heroStat: '0%',
      statLabel: 'ACIDEZ DE FERMENTACIÓN',
      headline: 'POLIFENOLES PARA\nTU MICROBIOTA.',
      body: 'Sin acidez acética ni notas quemadas: sus procianidinas llegan íntegras para nutrir tu flora intestinal.',
      chips: ['PREBIÓTICO VIVO', 'DIGESTIÓN SUAVE', 'DEFENSAS'],
      ctaText: 'Perfil frutal silvestre sin acidez pesada',
      statusCaption:
        '🌱 *0% ACIDEZ DE FERMENTACIÓN · NUTRICIÓN PREBIÓTICA*\nAl omitir la fermentación ácida, las procianidinas complejas llegan intactas para nutrir tu microbiota.\n\nResponde *BLOQUES* para conocer las cosechas.',
    },
    en: {
      eyebrow: 'BENEFITS · GUT & IMMUNITY',
      heroStat: '0%',
      statLabel: 'FERMENTATION ACIDITY',
      headline: 'POLYPHENOLS FOR\nYOUR MICROBIOME.',
      body: 'Zero fermentation sourness or burnt notes: complex procyanidins arrive intact to nourish beneficial gut flora.',
      chips: ['PREBIOTIC FLORA', 'GENTLE DIGESTION', 'IMMUNE SUPPORT'],
      ctaText: 'Wild fruit profile with smooth clean finish',
      statusCaption:
        '🌱 *0% FERMENTATION ACIDITY · NATURAL PREBIOTIC*\nWithout acidic fermentation, complex cacao procyanidins reach the colon intact to nourish beneficial flora.\n\nReply *BLOCKS* for available lots.',
    },
  },
  {
    id: 'benefit-ceremonial',
    pillar: 'benefit',
    audience: 'client',
    image: '/images/helio-v2/ritual-chunks-cup.jpg',
    allowedImages: [
      '/images/helio-v2/ritual-chunks-cup.jpg',
      '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    ],
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'USO CEREMONIAL · PRESENCIA LÚCIDA',
      heroStat: '40 g',
      statLabel: 'PORCIÓN DE CÍRCULO Y RETIRO',
      headline: 'APERTURA CÁLIDA\nY MENTE LÚCIDA.',
      body: 'Pasta pura sin cascarilla batida a 72–75 °C: emulsión suave que acompaña meditación y círculos con claridad.',
      chips: ['GRANO ENTERO', 'SIN RELLENOS', 'PARA FACILITADORES'],
      ctaText: 'Porción personal o packs para retiros',
      statusCaption:
        '🕯️ *CACAO VIVO PARA CEREMONIAS Y MEDITACIÓN (40 g)*\nSin cascarilla ni acidez pesada: emulsión ciruela sedosa que acompaña el trabajo interior con lucidez cálida.\n\nResponde *CEREMONIA* si eres facilitador o buscas tu bloque.',
    },
    en: {
      eyebrow: 'CEREMONIAL USE · LUCID PRESENCE',
      heroStat: '40 g',
      statLabel: 'CIRCLE & RETREAT POUR',
      headline: 'WARM OPENNESS\nAND LUCID PRESENCE.',
      body: 'Hull-free living cacao whisked at 72–75 °C: silky plum texture supporting meditation and grounded presence.',
      chips: ['WHOLE PEELED BEAN', 'ZERO FILLERS', 'RETREAT READY'],
      ctaText: 'Ask about single blocks or retreat lots',
      statusCaption:
        '🕯️ *LIVING PURPLE CACAO FOR CEREMONIAL CIRCLES (40 g)*\nHull-free, non-acidic, and naturally velvety for clear, warm heart opening.\n\nReply *CEREMONY* for individual blocks or retreat rates.',
    },
  },
];

export const ORIGIN_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'origin-zamora',
    pillar: 'origin',
    audience: 'prospect',
    image: '/images/helio-v2/zamora-origin.jpg',
    allowedImages: [
      '/images/helio-v2/zamora-origin.jpg',
      '/images/helio-v2/wa-zamora-canopy-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'ZAMORA-CHINCHIPE · ECUADOR',
      heroStat: '5,300+',
      statLabel: 'AÑOS DE HISTORIA EN ZAMORA',
      geoTag: "ZAMORA-CHINCHIPE · 700–1,400 m · 04°04'S",
      headline: 'LA CUNA MUNDIAL\nDEL CACAO.',
      body: 'Aquí se domesticó el primer cacao hace más de 5,300 años. Hoy rescatamos linajes Nacional puros en Zamora.',
      footerStamp: 'SANTA ANA-LA FLORIDA · ORIGEN 5300+ AÑOS',
      ctaText: 'Conoce las cosechas nacidas en Zamora',
      statusCaption:
        '⛰️ *ZAMORA-CHINCHIPE: LA CUNA MUNDIAL DEL CACAO (5,300+ AÑOS)*\nEn estas montañas de 700–1,400 m sobreviven árboles Nacional relictos sin cruces industriales.\n\nResponde *ORIGEN* para ver las cosechas activas.',
    },
    en: {
      eyebrow: 'ZAMORA-CHINCHIPE · ECUADOR',
      heroStat: '5,300+',
      statLabel: 'YEARS OF CACAO HISTORY IN ZAMORA',
      geoTag: "ZAMORA-CHINCHIPE · 700–1,400 m · 04°04'S",
      headline: 'THE BIRTHPLACE\nOF CACAO.',
      body: 'Humanity first cultivated cacao here 5,300+ years ago. Today we safeguard pure heirloom Nacional lineages.',
      footerStamp: 'SANTA ANA-LA FLORIDA · ORIGIN 5300+ YEARS',
      ctaText: 'Explore current harvests from Zamora',
      statusCaption:
        '⛰️ *ZAMORA-CHINCHIPE: BIRTHPLACE OF CACAO (5,300+ YEARS)*\nAt 700–1,400 m in these Amazonian foothills, heirloom Nacional trees thrive free of industrial hybrids.\n\nReply *ORIGIN* to browse active harvests.',
    },
  },
  {
    id: 'origin-pollinators',
    pillar: 'origin',
    audience: 'prospect',
    image: '/images/helio-v2/wa-forcipomyia-pollinator-9x16.jpg',
    allowedImages: ['/images/helio-v2/wa-forcipomyia-pollinator-9x16.jpg'],
    accentHex: '#065F46',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'PUREZA DE BOSQUE INTACTO',
      heroStat: '1.5–3 mm',
      statLabel: 'MOSQUITAS FORCIPOMYIA NATIVAS',
      geoTag: 'POLINIZADOR NATIVO · FORCIPOMYIA SPP.',
      headline: 'POLINIZADO POR\nSELVA LIMPIA.',
      body: 'Las mosquitas Forcipomyia (1.5–3 mm) que polinizan cada flor de Cacao Nacional solo viven sin agroquímicos.',
      footerStamp: '0% AGROQUÍMICOS · POLINIZACIÓN NATURAL',
      ctaText: 'Cacao de chakra intacta · Cero pesticidas',
      statusCaption:
        '🌿 *FORCIPOMYIA: LA MOSQUITA QUE HACE POSIBLE EL CACAO NACIONAL*\nLas flores del cacao amazónico no las poliniza la abeja común, sino mosquitas silvestres de 1.5–3 mm que solo habitan hojarasca húmeda sin agroquímicos.\n\nResponde *BLOQUES* para reservar cosecha limpia.',
    },
    en: {
      eyebrow: 'INTACT FOREST PURITY',
      heroStat: '1.5–3 mm',
      statLabel: 'NATIVE FORCIPOMYIA MIDGES',
      geoTag: 'NATIVE POLLINATOR · FORCIPOMYIA SPP.',
      headline: 'POLLINATED BY\nCLEAN FOREST.',
      body: 'Tiny 1.5–3 mm Forcipomyia midges that pollinate Cacao Nacional flowers only breed in agrochemical-free forests.',
      footerStamp: '0% AGROCHEMICALS · NATURAL POLLINATION',
      ctaText: 'Intact chakra cacao · Zero pesticides',
      statusCaption:
        '🌿 *FORCIPOMYIA MIDGES: ECUADOR’S REAL CACAO POLLINATORS*\nAmazonian cacao blossoms rely on tiny 1.5–3 mm forest midges that vanish around agrochemicals.\n\nReply *BLOCKS* to reserve a clean harvest.',
    },
  },
  {
    id: 'origin-altitude',
    pillar: 'origin',
    audience: 'both',
    image: '/images/helio-v2/zamora-origin.jpg',
    allowedImages: [
      '/images/helio-v2/zamora-origin.jpg',
      '/images/helio-v2/wa-zamora-canopy-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'TERROIR DE MONTAÑA AMAZÓNICA',
      heroStat: '1,400 m',
      statLabel: 'CHAKRAS DE MONTAÑA AMAZÓNICA',
      geoTag: 'CHAKRAS POLICULTIVO · 700–1,400 m',
      headline: 'ALTURA, RÍOS LIMPIOS\nY DOSEL VIVO.',
      body: 'Noches frescas frenan hongos sin fungicidas, ríos limpios nutren suelos y la altura concentra polifenoles.',
      footerStamp: 'BOSQUE COMESTIBLE · CERO MONOCULTIVO',
      ctaText: 'Micro-lotes por altitud en Zamora',
      statusCaption:
        '🌿 *POR QUÉ LA ALTURA DE ZAMORA (700–1,400 m) CREA OTRO CACAO*\nNoches frescas que frenan hongos sin fungicidas y radiación de altura que concentra antocianinas.\n\nResponde *LOTES* para comparar altitudes.',
    },
    en: {
      eyebrow: 'AMAZONIAN MONTANE TERROIR',
      heroStat: '1,400 m',
      statLabel: 'MONTANE CHAKRA ALTITUDE',
      geoTag: 'POLYCULTURE CHAKRAS · 700–1,400 m',
      headline: 'HIGH ALTITUDE,\nCLEAN RIVERS & SHADE.',
      body: 'Cool mountain nights deter fungi without fungicides while clear rivers and altitude elevate polyphenols.',
      footerStamp: 'EDIBLE RAINFOREST · ZERO MONOCROP',
      ctaText: 'Explore micro-lots by farm altitude',
      statusCaption:
        '🌿 *WHY ZAMORA ALTITUDE (700–1,400 m) TRANSFORMS CACAO*\nCool mountain nights deter fungi naturally while clear rivers and elevation concentrate living polyphenols.\n\nReply *LOTS* to compare vintages.',
    },
  },
  {
    id: 'origin-vacuum',
    pillar: 'origin',
    audience: 'client',
    image: '/images/helio-v2/apothecary-packaging.jpg',
    allowedImages: [
      '/images/helio-v2/apothecary-packaging.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'TRAZABILIDAD PARA CLIENTES',
      heroStat: 'QR',
      statLabel: 'TRAZABILIDAD DE ORIGEN',
      geoTag: 'SELLADO EN ZAMORA · PASAPORTE QR TZNK',
      headline: 'CADA BLOQUE TIENE\nSU PASAPORTE.',
      body: 'Cada bloque sellado al vacío lleva su pasaporte QR para verificar finca, altitud y fecha exacta de cosecha.',
      footerStamp: 'TRAZABILIDAD VERIFICADA · INCA TRAIL FOODS',
      ctaText: 'Escanea tu bloque y verifica la cosecha',
      statusCaption:
        '🔐 *SELLADO AL VACÍO EN ZAMORA + PASAPORTE QR*\nCada bolsa sella al vacío los aceites esenciales de origen e incluye pasaporte QR del lote.\n\nResponde *BLOQUES* para pedir el tuyo.',
    },
    en: {
      eyebrow: 'CLIENT TRACEABILITY · FROM FOREST TO CUP',
      heroStat: 'QR',
      statLabel: 'VERIFIED BATCH PASSPORT',
      geoTag: 'SEALED IN ZAMORA · TZNK QR PASSPORT',
      headline: 'EVERY BLOCK HAS\nITS OWN PASSPORT.',
      body: 'Each vacuum-sealed block carries a QR passport linking directly to its Zamora farm, altitude, and vintage.',
      footerStamp: 'VERIFIED TRACEABILITY · INCA TRAIL FOODS',
      ctaText: 'Scan your pouch to verify farm & lot',
      statusCaption:
        '🔐 *VACUUM SEALED IN ZAMORA + QR PASSPORT*\nEvery barrier pouch seals volatile essential oils at origin and carries full batch traceability.\n\nReply *BLOCKS* to reserve yours.',
    },
  },
  {
    id: 'origin-direct-trade',
    pillar: 'origin',
    audience: 'both',
    image: '/images/helio-v2/zamora-origin.jpg',
    allowedImages: [
      '/images/helio-v2/zamora-origin.jpg',
      '/images/helio-v2/wa-zamora-canopy-9x16.jpg',
      '/images/helio-v2/lot-bayanes-seleccion.jpg',
    ],
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'TRATO DIRECTO · IMPACTO REAL',
      heroStat: '+250%',
      statLabel: 'PAGO DIRECTO SOBRE MERCADO',
      geoTag: 'FAMILIAS PRODUCTORAS · +200–250% SOBRE MERCADO',
      headline: 'CUIDAR EL BOSQUE\nVALE MÁS QUE TALAR.',
      body: 'Pagamos +200–250% sobre el mercado a familias de Zamora para que conservar la chakra viva sea su sustento.',
      footerStamp: 'COMPRA COMO CONSERVACIÓN DEL BOSQUE',
      ctaText: 'Tu bloque protege chakras y ríos vivos',
      statusCaption:
        '🌳 *TU TAZA FINANCIA BOSQUE VIVO EN ZAMORA*\nPagamos +200–250% sobre el precio de bolsa directamente a familias guardianas de chakras.\n\nResponde *QUIERO* para conocer los lotes.',
    },
    en: {
      eyebrow: 'DIRECT TRADE · REAL CONSERVATION',
      heroStat: '+250%',
      statLabel: 'DIRECT FARMER PREMIUM',
      geoTag: 'GROWER FAMILIES · +200–250% ABOVE MARKET',
      headline: 'STANDING FOREST\nOUTVALUES CLEARING.',
      body: 'Paying +200–250% above commodity rates makes forest stewardship the strongest livelihood for Zamora families.',
      footerStamp: 'PURCHASING AS BIOSPHERE CONSERVATION',
      ctaText: 'Your block protects living chakras',
      statusCaption:
        '🌳 *YOUR CUP PROTECTS INTACT AMAZONIAN FOREST*\nPaying +200–250% above commodity rates makes forest conservation more valuable than clearing for Zamora families.\n\nReply *BLOCKS* to join.',
    },
  },
  {
    id: 'origin-ecuador',
    pillar: 'origin',
    audience: 'prospect',
    image: '/images/helio-v2/apothecary-packaging.jpg',
    allowedImages: [
      '/images/helio-v2/apothecary-packaging.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    ],
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'ENVÍOS A LAS 24 PROVINCIAS',
      heroStat: '24',
      statLabel: 'PROVINCIAS · ENVÍO 24–48 H',
      geoTag: 'SERVIENTREGA 24–48 H · DEUNA! · PAYPHONE',
      headline: 'CACAO VIVO EN\nTODO EL ECUADOR.',
      body: 'Despachos directos en 24–48 h a Quito, Guayaquil, Cuenca y todo el país. Paga con Deuna!, PayPhone o banco.',
      footerStamp: 'RESERVA DIRECTA POR WHATSAPP · SIN CUENTAS',
      ctaText: 'Escríbenos tu ciudad para envío hoy',
      statusCaption:
        '🚚 *ENVÍOS SERVIENTREGA (24–48 H) A TODO EL ECUADOR*\nQuito, Guayaquil, Cuenca, Loja y las 24 provincias. Pagos por Deuna!, transferencia o PayPhone.\n\nEscríbenos tu ciudad y el # de bloque.',
    },
    en: {
      eyebrow: 'SHIPPING TO ALL 24 PROVINCES',
      heroStat: '24',
      statLabel: 'PROVINCES · 24–48 H COURIER',
      geoTag: 'SERVIENTREGA 24–48 H · DEUNA! · PAYPHONE',
      headline: 'LIVING CACAO ACROSS\nALL OF ECUADOR.',
      body: 'Rapid 24–48 h courier across Quito, Guayaquil, Cuenca, and all 24 provinces via Deuna!, PayPhone, or bank.',
      footerStamp: 'DIRECT WHATSAPP ORDER · ZERO FRICTION',
      ctaText: 'Message your city for dispatch today',
      statusCaption:
        '🚚 *SERVIENTREGA 24–48 H DELIVERY ACROSS ECUADOR*\nQuito, Guayaquil, Cuenca, Vilcabamba & all 24 provinces. Pay via Deuna!, bank transfer, or PayPhone.\n\nReply with your city to reserve.',
    },
  },
  {
    id: 'origin-reserve',
    pillar: 'origin',
    audience: 'client',
    image: '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    allowedImages: [
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
      '/images/helio-v2/apothecary-packaging.jpg',
      '/images/helio-v2/ritual-chunks-cup.jpg',
    ],
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'REPOSICIÓN DE CLIENTES · TIRAJE FINITO',
      heroStat: '1:1',
      statLabel: 'BLOQUES NUMERADOS · TIRAJE FINITO',
      geoTag: 'TIRAJE FINITO · RESERVA INMEDIATA',
      headline: 'RESERVA TU PESO\nDE ESTA AÑADA.',
      body: 'Cada añada tiene un tiraje finito. Aparta hoy el gramaje que buscas antes de que se agote esta cosecha.',
      footerStamp: 'PRECIO SEGÚN PESO EXACTO DEL BLOQUE',
      ctaText: 'Responde con el # de bloque para apartar',
      statusCaption:
        '⏳ *CADA COSECHA TIENE UN TIRAJE NUMERADO FINITO*\nLos bloques ligeros suelen agotarse primero. Aparta tu reposición antes del despacho del día.\n\nResponde *STOCK* para ver qué queda hoy.',
    },
    en: {
      eyebrow: 'CLIENT REORDER · FINITE VINTAGE',
      heroStat: '1:1',
      statLabel: 'NUMBERED HAND-CUT BLOCKS',
      geoTag: 'FINITE RUN · DIRECT RESERVATION',
      headline: 'RESERVE YOUR WEIGHT\nFROM THIS VINTAGE.',
      body: 'Each vintage has a finite hand-cut run. Lock in your preferred block weight before this harvest sells out.',
      footerStamp: 'PRICED BY EXACT HAND-CUT BLOCK WEIGHT',
      ctaText: 'Reply with your block # to lock it in',
      statusCaption:
        '⏳ *FINITE NUMBERED RUNS FROM EACH HARVEST*\nStarter weights always move fastest. Lock your reorder in before today’s dispatch cutoff.\n\nReply *STOCK* to check remaining blocks.',
    },
  },
  {
    id: 'origin-b2b-ecuador',
    pillar: 'origin',
    audience: 'prospect',
    image: '/images/helio-v2/bg-b2b.jpg',
    allowedImages: [
      '/images/helio-v2/bg-b2b.jpg',
      '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    ],
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'ABASTECIMIENTO DIRECTO EN ECUADOR',
      heroStat: '40%',
      statLabel: 'ASIGNACIÓN DIRECTA B2B EN ECUADOR',
      geoTag: 'QUITO · GUAYAQUIL · CUENCA · VILCABAMBA',
      headline: 'SOCIOS B2B EN\nTODO EL PAÍS.',
      body: 'Abastecimiento directo desde Zamora a barras de especialidad, restaurantes y retiros en todo el Ecuador.',
      footerStamp: '40% DCTO B2B · DESDE 3 KG MENSUALES',
      ctaText: 'Solicita asignación B2B por WhatsApp',
      statusCaption:
        '🏪 *ABASTECIMIENTO DIRECTO DE ZAMORA PARA TU NEGOCIO*\nCafé de especialidad, retiros y tiendas en Quito, Guayaquil, Cuenca y Vilcabamba: 40% descuento B2B desde 3 kg mensuales.\n\nResponde *B2B* para empezar.',
    },
    en: {
      eyebrow: 'DIRECT SUPPLY ACROSS ECUADOR',
      heroStat: '40%',
      statLabel: 'ECUADOR B2B DIRECT ALLOCATION',
      geoTag: 'QUITO · GUAYAQUIL · CUENCA · VILCABAMBA',
      headline: 'B2B PARTNERS\nNATIONWIDE.',
      body: 'Direct Zamora supply for specialty coffee bars, signature kitchens, and retreat centers across Ecuador.',
      footerStamp: '40% B2B DISCOUNT · FROM 3 KG MONTHLY',
      ctaText: 'Request direct B2B allocation today',
      statusCaption:
        '🏪 *DIRECT ZAMORA SUPPLY FOR YOUR HOSPITALITY SPACE*\nSpecialty cafés, retreats, and wellness grocers in Quito, Guayaquil, Cuenca, and Vilcabamba enjoy 40% off starting at 3 kg monthly.\n\nReply *B2B* to apply.',
    },
  },
];

const CURATED_IMAGE_BY_SRC = new Map(CURATED_STATUS_IMAGES.map((img) => [img.src, img]));

export function getAllowedStylesForSlide(slide: StatusSlideBlueprint): StatusDesignStyle[] {
  const hasVertical = slide.allowedImages.some((src) => {
    const meta = CURATED_IMAGE_BY_SRC.get(src);
    return meta ? meta.aspect === '9:16' || meta.aspect === '3:4' : false;
  });
  return hasVertical
    ? ['porcelain_poster', 'obsidian_manifesto', 'atmospheric_story', 'editorial_metric']
    : ['porcelain_poster', 'obsidian_manifesto', 'editorial_metric'];
}

function pickFromArray<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[idx];
}

export function pickFactSafeImageForSlide(
  slide: StatusSlideBlueprint,
  style: StatusDesignStyle,
  rng: () => number = Math.random,
  excludeSrc?: string,
): string {
  const allowed = slide.allowedImages.length > 0 ? slide.allowedImages : [slide.image];
  let candidates = allowed;

  if (style === 'atmospheric_story') {
    const vertical = allowed.filter((src) => {
      const meta = CURATED_IMAGE_BY_SRC.get(src);
      return meta ? meta.aspect === '9:16' || meta.aspect === '3:4' : false;
    });
    if (vertical.length > 0) candidates = vertical;
  } else {
    const landscape = allowed.filter((src) => {
      const meta = CURATED_IMAGE_BY_SRC.get(src);
      return meta ? meta.aspect === '16:9' || meta.aspect === '4:3' : false;
    });
    if (landscape.length > 0) candidates = landscape;
  }

  if (excludeSrc) {
    const withoutExcluded = candidates.filter((src) => src !== excludeSrc);
    if (withoutExcluded.length > 0) {
      candidates = withoutExcluded;
    } else {
      const fallbackAll = allowed.filter((src) => src !== excludeSrc);
      if (fallbackAll.length > 0 && style !== 'atmospheric_story') {
        candidates = fallbackAll;
      }
    }
  }

  return pickFromArray(candidates, rng);
}

function assignThreeDistinctStyles(
  pSlide: StatusSlideBlueprint,
  bSlide: StatusSlideBlueprint,
  oSlide: StatusSlideBlueprint,
  rng: () => number,
): Record<StatusPillar, StatusDesignStyle> {
  const lightStyles = new Set<StatusDesignStyle>(['porcelain_poster', 'editorial_metric']);
  const pAllowed = getAllowedStylesForSlide(pSlide);
  const bAllowed = getAllowedStylesForSlide(bSlide);
  const oAllowed = getAllowedStylesForSlide(oSlide);

  const validCombos: Array<Record<StatusPillar, StatusDesignStyle>> = [];
  for (const ps of pAllowed) {
    for (const bs of bAllowed) {
      if (bs === ps) continue;
      for (const os of oAllowed) {
        if (os === ps || os === bs) continue;
        const chosen = [ps, bs, os];
        const hasLight = chosen.some((s) => lightStyles.has(s));
        const hasDarkOrPhoto = chosen.some((s) => !lightStyles.has(s));
        if (hasLight && hasDarkOrPhoto) {
          validCombos.push({ product: ps, benefit: bs, origin: os });
        }
      }
    }
  }

  if (validCombos.length > 0) {
    return pickFromArray(validCombos, rng);
  }
  return getDefaultDailyStyles();
}

function pickRandomIndex(
  length: number,
  excludeIndices: number[],
  rng: () => number,
): number {
  const all = Array.from({ length }, (_, idx) => idx);
  const filtered = all.filter((idx) => !excludeIndices.includes(idx));
  const pool = filtered.length > 0 ? filtered : all;
  return pickFromArray(pool, rng);
}

export function generateRandomDailyPackPlan(
  _lots: InventoryLot[],
  _config: InventoryConfig,
  prev?: DailyStatusPackPlan,
  rng: () => number = Math.random,
): DailyStatusPackPlan {
  const productIndex = pickRandomIndex(
    PRODUCT_SLIDES.length,
    prev ? [prev.selection.productIndex] : [],
    rng,
  );
  const pSlide = PRODUCT_SLIDES[productIndex];

  const benefitIndex = pickRandomIndex(
    BENEFIT_SLIDES.length,
    prev ? [prev.selection.benefitIndex] : [],
    rng,
  );
  const bSlide = BENEFIT_SLIDES[benefitIndex];

  const excludedOrigin: number[] = prev ? [prev.selection.originIndex] : [];
  if (pSlide.id === 'product-b2b') {
    const b2bOriginIdx = ORIGIN_SLIDES.findIndex((s) => s.id === 'origin-b2b-ecuador');
    if (b2bOriginIdx >= 0) excludedOrigin.push(b2bOriginIdx);
  }
  if (pSlide.id === 'product-live-drop') {
    const reserveOriginIdx = ORIGIN_SLIDES.findIndex((s) => s.id === 'origin-reserve');
    if (reserveOriginIdx >= 0) excludedOrigin.push(reserveOriginIdx);
  }

  const originIndex = pickRandomIndex(ORIGIN_SLIDES.length, excludedOrigin, rng);
  const oSlide = ORIGIN_SLIDES[originIndex];

  const styles = assignThreeDistinctStyles(pSlide, bSlide, oSlide, rng);

  return {
    selection: { productIndex, benefitIndex, originIndex },
    styles,
    images: {
      product: pickFactSafeImageForSlide(pSlide, styles.product, rng),
      benefit: pickFactSafeImageForSlide(bSlide, styles.benefit, rng),
      origin: pickFactSafeImageForSlide(oSlide, styles.origin, rng),
    },
  };
}

export function buildLotDropPackPlan(
  _lots: InventoryLot[],
  _config: InventoryConfig,
  _featuredLotId?: string,
  rng: () => number = Math.random,
): DailyStatusPackPlan {
  const liveDropIdx = PRODUCT_SLIDES.findIndex((s) => s.id === 'product-live-drop');
  const productIndex = liveDropIdx >= 0 ? liveDropIdx : 0;
  const pSlide = PRODUCT_SLIDES[productIndex];

  const benefitIndex = pickRandomIndex(BENEFIT_SLIDES.length, [], rng);
  const bSlide = BENEFIT_SLIDES[benefitIndex];

  const reserveIdx = ORIGIN_SLIDES.findIndex((s) => s.id === 'origin-reserve');
  const originIndex = pickRandomIndex(
    ORIGIN_SLIDES.length,
    reserveIdx >= 0 ? [reserveIdx] : [],
    rng,
  );
  const oSlide = ORIGIN_SLIDES[originIndex];

  const bStylePool = getAllowedStylesForSlide(bSlide).filter((s) => s !== 'editorial_metric');
  const benefitStyle = pickFromArray(
    bStylePool.filter((s) => s === 'obsidian_manifesto' || s === 'atmospheric_story').length > 0
      ? bStylePool.filter((s) => s === 'obsidian_manifesto' || s === 'atmospheric_story')
      : bStylePool,
    rng,
  );

  const oStylePool = getAllowedStylesForSlide(oSlide).filter(
    (s) => s !== 'editorial_metric' && s !== benefitStyle,
  );
  const originStyle =
    oStylePool.length > 0 ? pickFromArray(oStylePool, rng) : 'porcelain_poster';

  const styles: Record<StatusPillar, StatusDesignStyle> = {
    product: 'editorial_metric',
    benefit: benefitStyle,
    origin: originStyle,
  };

  return {
    selection: { productIndex, benefitIndex, originIndex },
    styles,
    images: {
      product: pickFactSafeImageForSlide(pSlide, styles.product, rng),
      benefit: pickFactSafeImageForSlide(bSlide, styles.benefit, rng),
      origin: pickFactSafeImageForSlide(oSlide, styles.origin, rng),
    },
  };
}

export function rerollSinglePillar(
  pillar: StatusPillar,
  currentPlan: DailyStatusPackPlan,
  _lots: InventoryLot[],
  _config: InventoryConfig,
  mode: 'slide' | 'look',
  rng: () => number = Math.random,
): DailyStatusPackPlan {
  const otherStyles = (['product', 'benefit', 'origin'] as const)
    .filter((p) => p !== pillar)
    .map((p) => currentPlan.styles[p]);

  if (mode === 'look') {
    const slide =
      pillar === 'product'
        ? PRODUCT_SLIDES[currentPlan.selection.productIndex % PRODUCT_SLIDES.length]
        : pillar === 'benefit'
          ? BENEFIT_SLIDES[currentPlan.selection.benefitIndex % BENEFIT_SLIDES.length]
          : ORIGIN_SLIDES[currentPlan.selection.originIndex % ORIGIN_SLIDES.length];
    const allowed = getAllowedStylesForSlide(slide);
    const curStyle = currentPlan.styles[pillar];
    const nextStyle = allowed[(allowed.indexOf(curStyle) + 1) % allowed.length];
    const nextImage = pickFactSafeImageForSlide(
      slide,
      nextStyle,
      rng,
      currentPlan.images[pillar],
    );
    return {
      selection: { ...currentPlan.selection },
      styles: { ...currentPlan.styles, [pillar]: nextStyle },
      images: { ...currentPlan.images, [pillar]: nextImage },
    };
  }

  const selection = { ...currentPlan.selection };
  let nextSlide: StatusSlideBlueprint;

  if (pillar === 'product') {
    const oSlide = ORIGIN_SLIDES[currentPlan.selection.originIndex % ORIGIN_SLIDES.length];
    const excluded = [currentPlan.selection.productIndex];
    if (oSlide.id === 'origin-b2b-ecuador') {
      const b2bIdx = PRODUCT_SLIDES.findIndex((s) => s.id === 'product-b2b');
      if (b2bIdx >= 0) excluded.push(b2bIdx);
    }
    if (oSlide.id === 'origin-reserve') {
      const dropIdx = PRODUCT_SLIDES.findIndex((s) => s.id === 'product-live-drop');
      if (dropIdx >= 0) excluded.push(dropIdx);
    }
    selection.productIndex = pickRandomIndex(PRODUCT_SLIDES.length, excluded, rng);
    nextSlide = PRODUCT_SLIDES[selection.productIndex];
  } else if (pillar === 'benefit') {
    selection.benefitIndex = pickRandomIndex(
      BENEFIT_SLIDES.length,
      [currentPlan.selection.benefitIndex],
      rng,
    );
    nextSlide = BENEFIT_SLIDES[selection.benefitIndex];
  } else {
    const pSlide = PRODUCT_SLIDES[currentPlan.selection.productIndex % PRODUCT_SLIDES.length];
    const excluded = [currentPlan.selection.originIndex];
    if (pSlide.id === 'product-b2b') {
      const b2bIdx = ORIGIN_SLIDES.findIndex((s) => s.id === 'origin-b2b-ecuador');
      if (b2bIdx >= 0) excluded.push(b2bIdx);
    }
    if (pSlide.id === 'product-live-drop') {
      const dropIdx = ORIGIN_SLIDES.findIndex((s) => s.id === 'origin-reserve');
      if (dropIdx >= 0) excluded.push(dropIdx);
    }
    selection.originIndex = pickRandomIndex(ORIGIN_SLIDES.length, excluded, rng);
    nextSlide = ORIGIN_SLIDES[selection.originIndex];
  }

  const allowed = getAllowedStylesForSlide(nextSlide);
  const distinctAllowed = allowed.filter((s) => !otherStyles.includes(s));
  const stylePool = distinctAllowed.length > 0 ? distinctAllowed : allowed;
  const nextStyle = stylePool.includes(currentPlan.styles[pillar])
    ? currentPlan.styles[pillar]
    : pickFromArray(stylePool, rng);
  const nextImage = pickFactSafeImageForSlide(nextSlide, nextStyle, rng);

  return {
    selection,
    styles: { ...currentPlan.styles, [pillar]: nextStyle },
    images: { ...currentPlan.images, [pillar]: nextImage },
  };
}

export function getDefaultDailySelection(date = new Date()): DailyStatusSelection {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000,
  );
  return {
    productIndex: dayOfYear % PRODUCT_SLIDES.length,
    benefitIndex: (dayOfYear + 2) % BENEFIT_SLIDES.length,
    originIndex: (dayOfYear + 1) % ORIGIN_SLIDES.length,
  };
}

export function getNextDailySelection(prev: DailyStatusSelection): DailyStatusSelection {
  return {
    productIndex: (prev.productIndex + 1) % PRODUCT_SLIDES.length,
    benefitIndex: (prev.benefitIndex + 1) % BENEFIT_SLIDES.length,
    originIndex: (prev.originIndex + 1) % ORIGIN_SLIDES.length,
  };
}

const DEFAULT_STYLE_ROTATIONS: Array<Record<StatusPillar, StatusDesignStyle>> = [
  { product: 'porcelain_poster', benefit: 'editorial_metric', origin: 'atmospheric_story' },
  { product: 'obsidian_manifesto', benefit: 'porcelain_poster', origin: 'atmospheric_story' },
  { product: 'editorial_metric', benefit: 'obsidian_manifesto', origin: 'porcelain_poster' },
  { product: 'atmospheric_story', benefit: 'editorial_metric', origin: 'obsidian_manifesto' },
];

export function getDefaultDailyStyles(date = new Date()): Record<StatusPillar, StatusDesignStyle> {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000,
  );
  return { ...DEFAULT_STYLE_ROTATIONS[dayOfYear % DEFAULT_STYLE_ROTATIONS.length] };
}

interface LiveInventorySnapshot {
  totalAvailableBlocks: number;
  activeLotsCount: number;
  featuredLot: InventoryLot | null;
  featuredCategory: LotCategoryMeta | null;
  minBlockPriceFormatted: string | null;
  perCupFormatted: string | null;
  topAvailableBlocks: Array<{
    blockId: string;
    weight_g: number;
    cups: number;
    priceFormatted: string;
  }>;
}

export function resolveLiveInventorySnapshot(
  lots: InventoryLot[],
  config: InventoryConfig,
  featuredLotId?: string,
): LiveInventorySnapshot {
  const activeLots = lots.filter((l) => l.active);
  let totalAvailableBlocks = 0;
  let globalMinUsd = Infinity;

  for (const lot of activeLots) {
    const ppg = resolveLotPricePerGram(lot, config);
    for (const blk of lot.blocks) {
      if (blk.status === 'disponible') {
        totalAvailableBlocks += 1;
        const usd = blk.weight_g * ppg;
        if (usd < globalMinUsd) globalMinUsd = usd;
      }
    }
  }

  const featuredLot =
    (featuredLotId ? lots.find((l) => l.lotId === featuredLotId) : null) ??
    activeLots.find((l) => l.blocks.some((b) => b.status === 'disponible')) ??
    activeLots[0] ??
    lots[0] ??
    null;

  const featuredCategory = featuredLot ? resolveLotCategory(featuredLot, config) : null;
  const featuredPpg = featuredLot ? resolveLotPricePerGram(featuredLot, config) : config.pricePerGramUsd;

  const availOfFeatured = featuredLot
    ? [...featuredLot.blocks]
        .filter((b) => b.status === 'disponible')
        .sort((a, b) => a.weight_g - b.weight_g)
    : [];

  const minFromFeatured =
    availOfFeatured.length > 0 ? availOfFeatured[0].weight_g * featuredPpg : Infinity;
  const chosenMinUsd = Number.isFinite(minFromFeatured)
    ? minFromFeatured
    : Number.isFinite(globalMinUsd)
      ? globalMinUsd
      : null;

  return {
    totalAvailableBlocks,
    activeLotsCount: activeLots.length,
    featuredLot,
    featuredCategory,
    minBlockPriceFormatted:
      chosenMinUsd !== null ? `$${(Math.round(chosenMinUsd * 100) / 100).toFixed(2)}` : null,
    perCupFormatted: featuredLot ? formatBlockPrice(20, featuredPpg) : null,
    topAvailableBlocks: availOfFeatured.slice(0, 3).map((b) => ({
      blockId: b.blockId,
      weight_g: b.weight_g,
      cups: Math.max(1, Math.round(b.weight_g / 20)),
      priceFormatted: formatBlockPrice(b.weight_g, featuredPpg),
    })),
  };
}

function formatWaDisplay(rawPhone?: string): string {
  const d = resolveActiveWhatsAppPhone(rawPhone);
  if (d.startsWith('593') && d.length === 12) {
    return `+593 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  }
  return d ? `+${d}` : '+593 98 985 7135';
}

export function buildSlideWhatsAppCaption(
  slide: StatusSlideBlueprint,
  config: InventoryConfig,
  lots: InventoryLot[],
  lang: Lang = 'es',
  featuredLotId?: string,
): string {
  const copy = slide[lang];
  const snap = resolveLiveInventorySnapshot(lots, config, featuredLotId);
  const phoneDisplay = formatWaDisplay(config.whatsappPhone);
  const storeUrl = snap.featuredLot
    ? `oropurpura.incatrailfoods.com/bloques?lote=${encodeURIComponent(snap.featuredLot.lotId)}`
    : 'oropurpura.incatrailfoods.com/bloques';

  const stockLine =
    snap.totalAvailableBlocks > 0
      ? lang === 'es'
        ? `📦 *Stock vivo hoy:* ${snap.totalAvailableBlocks} ${snap.totalAvailableBlocks === 1 ? 'bloque' : 'bloques'}${snap.minBlockPriceFormatted ? ` (desde ${snap.minBlockPriceFormatted})` : ''} · Envío Servientrega 24–48 h.`
        : `📦 *Live stock today:* ${snap.totalAvailableBlocks} ${snap.totalAvailableBlocks === 1 ? 'block' : 'blocks'}${snap.minBlockPriceFormatted ? ` (from ${snap.minBlockPriceFormatted})` : ''} · 24–48 h Servientrega delivery.`
      : lang === 'es'
        ? '⏳ *Próxima cosecha en preparación:* escríbenos para lista prioritaria.'
        : '⏳ *Next fresh pressing in preparation:* message us for priority notice.';

  const clubLine =
    lang === 'es'
      ? `💬 Club WhatsApp: ${WHATSAPP_CLUB_URL}`
      : `💬 WhatsApp Club: ${WHATSAPP_CLUB_URL}`;

  return `${copy.statusCaption}\n\n${stockLine}\n📲 WA ${phoneDisplay} · ${storeUrl}\n${clubLine}`;
}

export function buildDailyPackWhatsAppCopy(
  selection: DailyStatusSelection,
  config: InventoryConfig,
  lots: InventoryLot[],
  lang: Lang = 'es',
  featuredLotId?: string,
): string {
  const pSlide = PRODUCT_SLIDES[selection.productIndex % PRODUCT_SLIDES.length];
  const bSlide = BENEFIT_SLIDES[selection.benefitIndex % BENEFIT_SLIDES.length];
  const oSlide = ORIGIN_SLIDES[selection.originIndex % ORIGIN_SLIDES.length];
  const snap = resolveLiveInventorySnapshot(lots, config, featuredLotId);
  const phoneDisplay = formatWaDisplay(config.whatsappPhone);

  const pTitle = pSlide[lang].headline.replace(/\n/g, ' ');
  const bTitle = bSlide[lang].headline.replace(/\n/g, ' ');
  const oTitle = oSlide[lang].headline.replace(/\n/g, ' ');

  if (lang === 'en') {
    const blocksSummary =
      snap.topAvailableBlocks.length > 0 && snap.featuredLot
        ? [
            `🟣 *Featured harvest today:* ${snap.featuredLot.lotId} - ${snap.featuredLot.title.en || snap.featuredLot.title.es} (${snap.featuredLot.altitude})`,
            ...snap.topAvailableBlocks.map(
              (b) => `• *${b.blockId}* · ${b.weight_g} g (~${b.cups} cups) -> *${b.priceFormatted}*`,
            ),
          ].join('\n')
        : snap.totalAvailableBlocks > 0
          ? `🟢 *${snap.totalAvailableBlocks} living cacao blocks available today*${snap.minBlockPriceFormatted ? ` (starting at ${snap.minBlockPriceFormatted})` : ''}.`
          : '⏳ Current harvest sold through - reply to join our priority waitlist.';

    return [
      '🟣 *ORO PÚRPURA - Living Purple Cacao from Zamora-Chinchipe*',
      '',
      `1. *${pTitle}* - ${pSlide.en.body}`,
      `2. *${bTitle}* - ${bSlide.en.body}`,
      `3. *${oTitle}* - ${oSlide.en.body}`,
      '',
      blocksSummary,
      '',
      `📲 Reply with the block # or message WA ${phoneDisplay}`,
      '🌐 oropurpura.incatrailfoods.com/bloques',
      `💬 WhatsApp Club: ${WHATSAPP_CLUB_URL}`,
    ].join('\n');
  }

  const blocksSummaryEs =
    snap.topAvailableBlocks.length > 0 && snap.featuredLot
      ? [
          `🟣 *Cosecha destacada hoy:* ${snap.featuredLot.lotId} - ${snap.featuredLot.title.es} (${snap.featuredLot.altitude})`,
          ...snap.topAvailableBlocks.map(
            (b) => `• *${b.blockId}* · ${b.weight_g} g (~${b.cups} tazas) -> *${b.priceFormatted}*`,
          ),
        ].join('\n')
      : snap.totalAvailableBlocks > 0
        ? `🟢 *${snap.totalAvailableBlocks} ${snap.totalAvailableBlocks === 1 ? 'bloque artesanal disponible' : 'bloques artesanales disponibles'} hoy*${snap.minBlockPriceFormatted ? ` (desde ${snap.minBlockPriceFormatted})` : ''}.`
        : '⏳ Lote actual agotado - escríbenos para anotarte en la próxima cosecha fresca.';

  return [
    '🟣 *ORO PÚRPURA - Cacao Púrpura Vivo de Zamora-Chinchipe*',
    '',
    `1. *${pTitle}* - ${pSlide.es.body}`,
    `2. *${bTitle}* - ${bSlide.es.body}`,
    `3. *${oTitle}* - ${oSlide.es.body}`,
    '',
    blocksSummaryEs,
    '',
    `📲 Responde con el # de bloque para reservar · WA ${phoneDisplay}`,
    '🌐 oropurpura.incatrailfoods.com/bloques',
    `💬 Club WhatsApp: ${WHATSAPP_CLUB_URL}`,
  ].join('\n');
}

function buildCrestDataUrl(ink: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200" fill="none">
    <defs>
      <mask id="n" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
        <rect width="200" height="200" fill="white"/>
        <path d="M 95.5 44 C 71 62, 62 83, 62 104 C 62 125, 71 146, 95.5 164" stroke="black" stroke-width="4.4" stroke-linecap="round" fill="none"/>
        <path d="M 85 72 C 91 74, 92.5 84, 85 89 C 77.5 84, 79 74, 85 72 Z" fill="black"/>
        <path d="M 84.5 94.5 C 91.5 97, 93 108, 84.5 113.5 C 76 108, 77.5 97, 84.5 94.5 Z" fill="black"/>
        <path d="M 85 119 C 91 121, 92.5 131, 85 136 C 77.5 131, 79 121, 85 119 Z" fill="black"/>
        <path d="M 52 93 C 35 83, 24 70, 17 55" stroke="black" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M 55 138 C 36 138, 22 132, 13 121" stroke="black" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      </mask>
      <mask id="r" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
        <rect width="200" height="200" fill="white"/>
        <polygon points="100,2 109,21 127,26 109,31 100,46 91,31 73,26 91,21" fill="black"/>
        <polygon points="100,168 113,183 100,198 87,183" fill="black"/>
        <path d="M 58 98 C 30 92, 13 72, 10 44 C 37 49, 55 68, 60 94 Z" fill="black"/>
        <path d="M 62 144 C 33 151, 13 141, 4 114 C 30 113, 49 122, 62 138 Z" fill="black"/>
        <circle cx="173" cy="60" r="13" fill="black"/>
        <circle cx="181" cy="104" r="13.5" fill="black"/>
        <circle cx="173" cy="148" r="13" fill="black"/>
        <line x1="145" y1="74" x2="173" y2="60" stroke="black" stroke-width="11"/>
        <line x1="152" y1="104" x2="181" y2="104" stroke="black" stroke-width="11"/>
        <line x1="145" y1="134" x2="173" y2="148" stroke="black" stroke-width="11"/>
      </mask>
    </defs>
    <circle cx="100" cy="104" r="76" stroke="${ink}" stroke-width="3.6" fill="none" mask="url(#r)"/>
    <g fill="${ink}">
      <polygon points="100,7 104.8,21 118,25.5 104.8,30 100,42 95.2,30 82,25.5 95.2,21"/>
      <polygon points="100,172.5 109,183.5 100,194.5 91,183.5"/>
    </g>
    <g fill="${ink}" mask="url(#n)">
      <path d="M 97 35 C 64 50, 46 76, 46 104 C 46 132, 64 158, 97 173 L 97 35 Z"/>
      <path d="M 54 96 C 29 88, 15 69, 13 46 C 36 51, 51 69, 57 93 Z"/>
      <path d="M 58 141 C 32 146, 15 137, 8 116 C 30 115, 47 123, 59 136 Z"/>
    </g>
    <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="miter" fill="none">
      <polygon points="103,35 135,56 153,86 153,122 135,152 103,173" stroke-width="5.2"/>
      <polyline points="103,35 129,76 103,104 129,132 103,173" stroke-width="3.8"/>
      <line x1="129" y1="76" x2="153" y2="86" stroke-width="3.6"/>
      <line x1="103" y1="104" x2="153" y2="104" stroke-width="3.8"/>
      <line x1="129" y1="132" x2="153" y2="122" stroke-width="3.6"/>
      <polygon points="103,35 129,76 103,104" fill="${ink}" stroke="none"/>
      <polygon points="129,132 153,122 153,104 103,104" fill="${ink}" stroke="none"/>
      <polyline points="143,70 156,60 166,60" stroke-width="4.2"/>
      <line x1="153" y1="104" x2="174" y2="104" stroke-width="4.4"/>
      <polyline points="143,138 156,148 166,148" stroke-width="4.2"/>
    </g>
    <g>
      <circle cx="173" cy="60" r="7.2" stroke="${ink}" stroke-width="3.8" fill="none"/>
      <circle cx="181" cy="104" r="7.6" fill="${ink}"/>
      <circle cx="173" cy="148" r="7.2" stroke="${ink}" stroke-width="3.8" fill="none"/>
    </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function loadImgElement(src: string, crossOrigin?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadImg(src: string, fallbackSrc?: string): Promise<HTMLImageElement | null> {
  const candidates = fallbackSrc && fallbackSrc !== src ? [src, fallbackSrc] : [src];
  for (const url of candidates) {
    if (!url) continue;
    if (url.startsWith('data:') || url.startsWith('blob:')) {
      const localImg = await loadImgElement(url);
      if (localImg) return localImg;
      continue;
    }

    const isExternal =
      /^https?:\/\//i.test(url) &&
      typeof window !== 'undefined' &&
      !url.startsWith(window.location.origin);

    if (!isExternal) {
      const localImg = await loadImgElement(url);
      if (localImg) return localImg;
      continue;
    }

    const directCors = await loadImgElement(url, 'anonymous');
    if (directCors) return directCors;

    const encoded = encodeURIComponent(url);
    const proxies = [
      `/api/oropurpura/image-proxy?url=${encoded}`,
      `https://www.tzunki.com/api/oropurpura/image-proxy?url=${encoded}`,
    ];
    for (const proxyUrl of proxies) {
      try {
        const res = await fetch(proxyUrl);
        if (!res.ok) continue;
        const blob = await res.blob();
        if (blob.size <= 0) continue;
        const objUrl = URL.createObjectURL(blob);
        try {
          const loaded = await loadImgElement(objUrl);
          if (loaded) return loaded;
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      } catch {
        // try next proxy
      }
    }
  }
  return null;
}

const STATUS_FONT_DISPLAY = '"Montserrat", "IBM Plex Sans", -apple-system, sans-serif';
const STATUS_FONT_BODY = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const STATUS_FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

const SAFE_TOP = 204;
const SAFE_BOTTOM = 1672;
const PAD = 76;
const CANVAS_W = 1080;
const CANVAS_H = 1920;
const INNER_W = CANVAS_W - PAD * 2;

async function ensureStatusFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 84px "Montserrat"'),
      document.fonts.load('800 68px "Montserrat"'),
      document.fonts.load('700 28px "Montserrat"'),
      document.fonts.load('500 36px "IBM Plex Sans"'),
      document.fonts.load('400 36px "IBM Plex Sans"'),
      document.fonts.load('600 22px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed with available fonts
  }
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focalX = 0.5,
  focalY = 0.45,
): void {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  if (!sw || !sh) return;
  const srcAspect = sw / sh;
  const dstAspect = dw / dh;

  let sx = 0;
  let sy = 0;
  let sWidth = sw;
  let sHeight = sh;

  if (srcAspect > dstAspect) {
    sWidth = sh * dstAspect;
    sx = (sw - sWidth) * focalX;
  } else {
    sHeight = sw / dstAspect;
    sy = (sh - sHeight) * focalY;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dw, dh);
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  tracking: number,
): number {
  const chars = Array.from(text);
  if (chars.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < chars.length; i += 1) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) total += tracking;
  }
  return total;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'right' = 'left',
): void {
  if (tracking === 0 && align === 'left') {
    ctx.fillText(text, x, y);
    return;
  }
  const chars = Array.from(text);
  const totalW = measureTrackedWidth(ctx, text, tracking);
  let cursor = align === 'right' ? x - totalW : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + (i < chars.length - 1 ? tracking : 0);
  }
  ctx.textAlign = prevAlign;
}

function fitTrackedSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  weight: string,
  maxPx: number,
  minPx: number,
  family: string,
  tracking = 0,
): number {
  let size = maxPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (measureTrackedWidth(ctx, text, tracking) <= maxW) return size;
    size -= 1;
  }
  ctx.font = `${weight} ${minPx}px ${family}`;
  return minPx;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW) {
      cur = next;
    } else {
      if (cur) {
        lines.push(cur);
        if (lines.length >= maxLines) break;
      }
      cur = w;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);

  const orig = words.join(' ');
  const joined = lines.join(' ');
  if (lines.length === maxLines && orig !== joined) {
    let last = lines[maxLines - 1] || '';
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxW) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function fitHeadlineBlock(
  ctx: CanvasRenderingContext2D,
  rawHeadline: string,
  maxW: number,
  maxPx: number,
  minPx: number,
  family: string,
  tracking = 0,
): { fontSize: number; lines: string[] } {
  const explicitLines = rawHeadline
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  for (let size = maxPx; size >= minPx; size -= 1) {
    ctx.font = `800 ${size}px ${family}`;
    if (explicitLines.every((line) => measureTrackedWidth(ctx, line, tracking) <= maxW)) {
      return { fontSize: size, lines: explicitLines };
    }
  }
  ctx.font = `800 ${minPx}px ${family}`;
  return { fontSize: minPx, lines: explicitLines };
}

function getProofLine(copy: StatusCopyBlock): string {
  if (copy.chips && copy.chips.length > 0) {
    return copy.chips.slice(0, 3).join('  ·  ');
  }
  if (copy.footerStamp) return copy.footerStamp;
  return copy.statLabel;
}

function drawQuietMasthead(
  ctx: CanvasRenderingContext2D,
  opts: {
    crest: HTMLImageElement | null;
    lang: Lang;
    snap: LiveInventorySnapshot;
    inkColor: string;
    mutedColor: string;
    stampColor: string;
    hairlineColor: string;
  },
): void {
  const { crest, lang, snap, inkColor, mutedColor, stampColor, hairlineColor } = opts;
  const crestSize = 52;
  const crestY = SAFE_TOP;
  if (crest) {
    ctx.drawImage(crest, PAD, crestY, crestSize, crestSize);
  }
  const wordX = crest ? PAD + crestSize + 18 : PAD;
  ctx.fillStyle = inkColor;
  ctx.font = `800 32px ${STATUS_FONT_DISPLAY}`;
  drawTrackedText(ctx, 'ORO PÚRPURA', wordX, crestY + 37, 2.6, 'left');

  const stampText =
    snap.totalAvailableBlocks > 0
      ? lang === 'es'
        ? `● ${snap.totalAvailableBlocks} DISP. HOY`
        : `● ${snap.totalAvailableBlocks} AVAIL. TODAY`
      : 'ORIGEN 5300';
  ctx.fillStyle = snap.totalAvailableBlocks > 0 ? stampColor : mutedColor;
  ctx.font = `700 24px ${STATUS_FONT_MONO}`;
  drawTrackedText(ctx, stampText, CANVAS_W - PAD, crestY + 35, 1.0, 'right');

  const lineY = crestY + crestSize + 18;
  ctx.strokeStyle = hairlineColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(PAD, lineY);
  ctx.lineTo(CANVAS_W - PAD, lineY);
  ctx.stroke();
}

function drawEditorialFooter(
  ctx: CanvasRenderingContext2D,
  opts: {
    ctaText: string;
    phoneDisplay: string;
    accentColor: string;
    inkColor: string;
    mutedColor: string;
    hairlineColor: string;
    qrCanvas: HTMLCanvasElement | null;
    lang: Lang;
  },
): void {
  const {
    ctaText,
    phoneDisplay,
    accentColor,
    inkColor,
    mutedColor,
    hairlineColor,
    qrCanvas,
    lang,
  } = opts;
  const topY = SAFE_BOTTOM - 120;

  ctx.strokeStyle = hairlineColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(PAD, topY);
  ctx.lineTo(CANVAS_W - PAD, topY);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.fillRect(PAD, topY - 1, 72, 4);

  const qrSize = qrCanvas ? 90 : 0;
  const textMaxW = qrCanvas ? INNER_W - qrSize - 28 : INNER_W;

  ctx.fillStyle = inkColor;
  fitTrackedSingleLine(ctx, ctaText, textMaxW, '700', 33, 24, STATUS_FONT_DISPLAY, 0.1);
  drawTrackedText(ctx, ctaText, PAD, topY + 52, 0.1, 'left');

  const metaLine = `WA ${phoneDisplay}  ·  oropurpura.incatrailfoods.com/bloques`;
  ctx.fillStyle = mutedColor;
  fitTrackedSingleLine(ctx, metaLine, textMaxW, '600', 25, 20, STATUS_FONT_MONO, 0.3);
  drawTrackedText(ctx, metaLine, PAD, topY + 98, 0.3, 'left');

  if (qrCanvas) {
    const qx = CANVAS_W - PAD - qrSize;
    const qy = topY + 14;
    roundedRect(ctx, qx - 6, qy - 6, qrSize + 12, qrSize + 12, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.drawImage(qrCanvas, qx, qy, qrSize, qrSize);
    ctx.fillStyle = mutedColor;
    ctx.font = `700 14px ${STATUS_FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'es' ? 'BLOQUES' : 'BLOCKS', qx + qrSize / 2, qy + qrSize + 20);
    ctx.textAlign = 'left';
  }
}

function drawFeatheredPhotoBand(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  focalX: number,
  focalY: number,
  bgHex: string,
  isDark: boolean,
): void {
  const rgb = hexToRgbTuple(bgHex);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (img) {
    ctx.filter = isDark
      ? 'brightness(0.76) contrast(1.06) saturate(0.90)'
      : 'brightness(1.01) contrast(0.96) saturate(0.90)';
    drawCover(ctx, img, x, y, w, h, focalX, focalY);
    ctx.filter = 'none';
  } else {
    ctx.fillStyle = isDark ? '#1B1822' : '#EAE6F0';
    ctx.fillRect(x, y, w, h);
  }

  // Smooth cubic-eased top feather dissolving image into paper/obsidian
  const topFeatherH = Math.min(h * 0.44, isDark ? 190 : 175);
  const topGrad = ctx.createLinearGradient(0, y, 0, y + topFeatherH);
  topGrad.addColorStop(0.0, `rgba(${rgb}, 1.0)`);
  topGrad.addColorStop(0.22, `rgba(${rgb}, 0.86)`);
  topGrad.addColorStop(0.48, `rgba(${rgb}, 0.52)`);
  topGrad.addColorStop(0.76, `rgba(${rgb}, 0.16)`);
  topGrad.addColorStop(1.0, `rgba(${rgb}, 0.0)`);
  ctx.fillStyle = topGrad;
  ctx.fillRect(x, y, w, topFeatherH + 2);

  // Delicate bottom dissolve into footer zone
  const botFeatherH = Math.min(h * 0.28, 108);
  const botStartY = y + h - botFeatherH;
  const botGrad = ctx.createLinearGradient(0, botStartY, 0, y + h);
  botGrad.addColorStop(0.0, `rgba(${rgb}, 0.0)`);
  botGrad.addColorStop(0.45, `rgba(${rgb}, 0.34)`);
  botGrad.addColorStop(0.78, `rgba(${rgb}, 0.78)`);
  botGrad.addColorStop(1.0, `rgba(${rgb}, 1.0)`);
  ctx.fillStyle = botGrad;
  ctx.fillRect(x, botStartY - 1, w, botFeatherH + 2);

  // Whisper-soft side vignette on dark surface so bright edges never catch
  if (isDark) {
    const leftGrad = ctx.createLinearGradient(x, 0, x + 96, 0);
    leftGrad.addColorStop(0, `rgba(${rgb}, 0.72)`);
    leftGrad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = leftGrad;
    ctx.fillRect(x, y, 96, h);

    const rightGrad = ctx.createLinearGradient(x + w - 96, 0, x + w, 0);
    rightGrad.addColorStop(0, `rgba(${rgb}, 0)`);
    rightGrad.addColorStop(1, `rgba(${rgb}, 0.72)`);
    ctx.fillStyle = rightGrad;
    ctx.fillRect(x + w - 96, y, 96, h);
  } else {
    // Subtle alabaster veil so photo stays calm & secondary behind headline
    ctx.fillStyle = `rgba(${rgb}, 0.08)`;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

function drawAmbientPhotoBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  focalX: number,
  focalY: number,
): void {
  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, CANVAS_W, CANVAS_H);
    ctx.clip();
    ctx.filter = 'brightness(0.78) contrast(1.04) saturate(0.94)';
    drawCover(ctx, img, 0, 0, CANVAS_W, CANVAS_H, focalX, focalY);
    ctx.filter = 'none';
    ctx.restore();
  } else {
    ctx.fillStyle = '#121016';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  scrim.addColorStop(0.0, 'rgba(18, 16, 22, 0.88)');
  scrim.addColorStop(0.20, 'rgba(18, 16, 22, 0.36)');
  scrim.addColorStop(0.42, 'rgba(18, 16, 22, 0.68)');
  scrim.addColorStop(0.68, 'rgba(18, 16, 22, 0.86)');
  scrim.addColorStop(0.86, 'rgba(18, 16, 22, 0.94)');
  scrim.addColorStop(1.0, 'rgba(18, 16, 22, 0.98)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const radial = ctx.createRadialGradient(
    CANVAS_W * 0.5,
    CANVAS_H * 0.42,
    260,
    CANVAS_W * 0.5,
    CANVAS_H * 0.48,
    1020,
  );
  radial.addColorStop(0, 'rgba(18, 16, 22, 0)');
  radial.addColorStop(1, 'rgba(12, 10, 16, 0.48)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawEditorialMessageBlock(
  ctx: CanvasRenderingContext2D,
  opts: {
    copy: StatusCopyBlock;
    stageTop: number;
    stageBottom: number;
    headlineMaxPx: number;
    headlineMinPx: number;
    bodyPx: number;
    accentColor: string;
    eyebrowColor: string;
    headlineColor: string;
    bodyColor: string;
    proofColor: string;
    withLeftBar?: boolean;
  },
): void {
  const {
    copy,
    stageTop,
    stageBottom,
    headlineMaxPx,
    headlineMinPx,
    bodyPx,
    accentColor,
    eyebrowColor,
    headlineColor,
    bodyColor,
    proofColor,
    withLeftBar = false,
  } = opts;

  const textOffsetX = withLeftBar ? 28 : 0;
  const textMaxW = INNER_W - textOffsetX;

  ctx.font = `700 27px ${STATUS_FONT_MONO}`;
  const eyebrowSize = fitTrackedSingleLine(
    ctx,
    copy.eyebrow,
    textMaxW,
    '700',
    27,
    20,
    STATUS_FONT_MONO,
    1.6,
  );
  const eyeCapH = Math.round(eyebrowSize * 0.82);

  const { fontSize: hSize, lines: hLines } = fitHeadlineBlock(
    ctx,
    copy.headline,
    textMaxW,
    headlineMaxPx,
    headlineMinPx,
    STATUS_FONT_DISPLAY,
    -0.8,
  );
  const hCapH = Math.round(hSize * 0.78);
  const hLineH = Math.round(hSize * 1.11);
  const hTotalH = hCapH + Math.max(0, hLines.length - 1) * hLineH + Math.round(hSize * 0.16);

  ctx.font = `400 ${bodyPx}px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, textMaxW, 4);
  const bCapH = Math.round(bodyPx * 0.78);
  const bodyLineH = Math.round(bodyPx * 1.38);
  const bodyTotalH =
    bCapH + Math.max(0, bodyLines.length - 1) * bodyLineH + Math.round(bodyPx * 0.2);

  const proofText = getProofLine(copy);
  const proofSize = fitTrackedSingleLine(
    ctx,
    proofText,
    textMaxW,
    '600',
    25,
    19,
    STATUS_FONT_MONO,
    0.8,
  );
  const proofCapH = Math.round(proofSize * 0.82);

  const gapEyeToRule = withLeftBar ? 26 : 18;
  const gapRuleToHead = withLeftBar ? 0 : 28;
  const gapHeadToBody = 30;
  const gapBodyToProof = 34;

  const totalBlockH =
    eyeCapH +
    gapEyeToRule +
    (withLeftBar ? 0 : 4 + gapRuleToHead) +
    hTotalH +
    gapHeadToBody +
    bodyTotalH +
    (proofText ? gapBodyToProof + proofCapH : 0);

  const stageH = stageBottom - stageTop;
  let y = stageTop + Math.max(8, Math.round((stageH - totalBlockH) * 0.44));

  // Eyebrow (baseline at y + eyeCapH)
  ctx.fillStyle = eyebrowColor;
  ctx.font = `700 ${eyebrowSize}px ${STATUS_FONT_MONO}`;
  drawTrackedText(ctx, copy.eyebrow, PAD + textOffsetX, y + eyeCapH, 1.6, 'left');
  y += eyeCapH + gapEyeToRule;

  // Short accent rule (only when no vertical left bar)
  if (!withLeftBar) {
    ctx.fillStyle = accentColor;
    ctx.fillRect(PAD, y, 64, 4);
    y += 4 + gapRuleToHead;
  }

  const headTopY = y;
  const headBase0 = y + hCapH;
  const bodyTopY = headTopY + hTotalH + gapHeadToBody;
  const bodyBase0 = bodyTopY + bCapH;
  const bodyLastBase = bodyBase0 + Math.max(0, bodyLines.length - 1) * bodyLineH;

  if (withLeftBar) {
    ctx.fillStyle = accentColor;
    ctx.fillRect(PAD, headTopY + 4, 6, Math.max(120, bodyLastBase - headTopY - 2));
  }

  // Headline
  ctx.fillStyle = headlineColor;
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    drawTrackedText(ctx, line, PAD + textOffsetX, headBase0 + idx * hLineH, -0.8, 'left');
  });

  // Concise body copy
  ctx.fillStyle = bodyColor;
  ctx.font = `400 ${bodyPx}px ${STATUS_FONT_BODY}`;
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + textOffsetX, bodyBase0 + idx * bodyLineH);
  });

  // Clean typographic proof strip (no pill boxes)
  if (proofText) {
    const proofTopY = bodyTopY + bodyTotalH + gapBodyToProof;
    ctx.fillStyle = proofColor;
    ctx.font = `600 ${proofSize}px ${STATUS_FONT_MONO}`;
    drawTrackedText(ctx, proofText, PAD + textOffsetX, proofTopY + proofCapH, 0.8, 'left');
  }
}

/**
 * DESIGN 1: PORCELAIN POSTER (Warm Porcelain #FAF9FC · Message-First Swiss Hierarchy + Softly Feathered Secondary Photo)
 */
function renderPorcelainPosterLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  focalX: number,
  focalY: number,
  crestDark: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const bg = '#FAF9FC';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawQuietMasthead(ctx, {
    crest: crestDark,
    lang,
    snap,
    inkColor: '#121016',
    mutedColor: '#433E4E',
    stampColor: '#065F46',
    hairlineColor: 'rgba(18, 16, 22, 0.14)',
  });

  // Softly feathered full-bleed secondary photo anchoring the lower third (y=1030..1534)
  drawFeatheredPhotoBand(ctx, photo, 0, 1030, CANVAS_W, 504, focalX, focalY, bg, false);

  drawEditorialMessageBlock(ctx, {
    copy: slide[lang],
    stageTop: 294,
    stageBottom: 1018,
    headlineMaxPx: 90,
    headlineMinPx: 60,
    bodyPx: 46,
    accentColor: slide.accentHex,
    eyebrowColor: slide.accentHex,
    headlineColor: '#121016',
    bodyColor: '#2E2938',
    proofColor: '#433E4E',
  });

  drawEditorialFooter(ctx, {
    ctaText: slide[lang].ctaText,
    phoneDisplay,
    accentColor: slide.accentHex,
    inkColor: '#121016',
    mutedColor: '#433E4E',
    hairlineColor: 'rgba(18, 16, 22, 0.16)',
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 2: OBSIDIAN MANIFESTO (#121016 · High-Contrast Light-on-Dark Statement + Atmospheric Feathered Photo)
 */
function renderObsidianManifestoLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  focalX: number,
  focalY: number,
  crestWhite: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const bg = '#121016';
  const accent = slide.accentOnDark;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawQuietMasthead(ctx, {
    crest: crestWhite,
    lang,
    snap,
    inkColor: '#FAF9FC',
    mutedColor: '#B8B4C4',
    stampColor: '#6EE7B7',
    hairlineColor: 'rgba(244, 242, 247, 0.16)',
  });

  // Soft moody secondary photo band integrated into obsidian canvas
  drawFeatheredPhotoBand(ctx, photo, 0, 1030, CANVAS_W, 504, focalX, focalY, bg, true);

  drawEditorialMessageBlock(ctx, {
    copy: slide[lang],
    stageTop: 294,
    stageBottom: 1018,
    headlineMaxPx: 90,
    headlineMinPx: 60,
    bodyPx: 46,
    accentColor: accent,
    eyebrowColor: accent,
    headlineColor: '#FFFFFF',
    bodyColor: '#E4E1EC',
    proofColor: '#C8CBD0',
    withLeftBar: true,
  });

  drawEditorialFooter(ctx, {
    ctaText: slide[lang].ctaText,
    phoneDisplay,
    accentColor: accent,
    inkColor: '#FAF9FC',
    mutedColor: '#B8B4C4',
    hairlineColor: 'rgba(244, 242, 247, 0.18)',
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 3: ATMOSPHERIC STORY (Full-Bleed 9:16 Ambient Veil + Optical Center Monumental Statement)
 */
function renderAtmosphericStoryLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  focalX: number,
  focalY: number,
  crestWhite: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const accent = slide.accentOnDark;
  drawAmbientPhotoBackdrop(ctx, photo, focalX, focalY);

  drawQuietMasthead(ctx, {
    crest: crestWhite,
    lang,
    snap,
    inkColor: '#FFFFFF',
    mutedColor: '#D6D3E0',
    stampColor: '#6EE7B7',
    hairlineColor: 'rgba(255, 255, 255, 0.22)',
  });

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 18;
  drawEditorialMessageBlock(ctx, {
    copy: slide[lang],
    stageTop: 310,
    stageBottom: 1510,
    headlineMaxPx: 96,
    headlineMinPx: 64,
    bodyPx: 48,
    accentColor: accent,
    eyebrowColor: accent,
    headlineColor: '#FFFFFF',
    bodyColor: '#F4F2F7',
    proofColor: '#E4E1EC',
    withLeftBar: true,
  });
  ctx.restore();

  drawEditorialFooter(ctx, {
    ctaText: slide[lang].ctaText,
    phoneDisplay,
    accentColor: accent,
    inkColor: '#FFFFFF',
    mutedColor: '#D6D3E0',
    hairlineColor: 'rgba(255, 255, 255, 0.22)',
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 4: EDITORIAL METRIC / LIVE DROP (Monumental Swiss KPI Grid or Live Block Rows + Feathered Photo)
 */
function renderEditorialMetricLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  focalX: number,
  focalY: number,
  crestDark: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const bg = '#F4F2F7';
  const copy = slide[lang];
  const isEs = lang === 'es';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawQuietMasthead(ctx, {
    crest: crestDark,
    lang,
    snap,
    inkColor: '#121016',
    mutedColor: '#433E4E',
    stampColor: '#065F46',
    hairlineColor: 'rgba(18, 16, 22, 0.14)',
  });

  const isLiveStockSlide =
    (slide.id === 'product-live-drop' || slide.id === 'origin-reserve') &&
    snap.totalAvailableBlocks > 0 &&
    snap.featuredLot !== null;

  if (isLiveStockSlide && snap.featuredLot) {
    const lot = snap.featuredLot;
    const cat = snap.featuredCategory;
    const catColor = cat?.accent || slide.accentHex;

    // Gentle secondary photo at bottom above footer
    drawFeatheredPhotoBand(ctx, photo, 0, 1146, CANVAS_W, 388, focalX, focalY, bg, false);

    // Compact Editorial Drop Header (y=302..560)
    let y = 302;
    ctx.fillStyle = catColor;
    const eyebrowText = `${lot.lotId}  ·  ${lot.altitude}  ·  ${cat ? cat.name[lang].toUpperCase() : 'ZAMORA'}`;
    const eSize = fitTrackedSingleLine(
      ctx,
      eyebrowText,
      INNER_W,
      '700',
      25,
      19,
      STATUS_FONT_MONO,
      1.2,
    );
    const eCapH = Math.round(eSize * 0.8);
    drawTrackedText(ctx, eyebrowText, PAD, y + eCapH, 1.2, 'left');
    y += eCapH + 26;

    const { fontSize: hSize, lines: hLines } = fitHeadlineBlock(
      ctx,
      copy.headline,
      INNER_W,
      70,
      48,
      STATUS_FONT_DISPLAY,
      -0.6,
    );
    const hCapH = Math.round(hSize * 0.78);
    const hLineH = Math.round(hSize * 1.1);
    const hTotalH = hCapH + Math.max(0, hLines.length - 1) * hLineH + Math.round(hSize * 0.16);
    ctx.fillStyle = '#121016';
    ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
    const headBase0 = y + hCapH;
    hLines.forEach((line, idx) => {
      drawTrackedText(ctx, line, PAD, headBase0 + idx * hLineH, -0.6, 'left');
    });
    y += hTotalH + 22;

    // Quiet Swiss Value Strip (ZERO $/kg!)
    const stripParts = [
      snap.minBlockPriceFormatted
        ? isEs
          ? `DESDE ${snap.minBlockPriceFormatted}`
          : `FROM ${snap.minBlockPriceFormatted}`
        : null,
      snap.perCupFormatted
        ? isEs
          ? `≈ ${snap.perCupFormatted} / TAZA (20 g)`
          : `≈ ${snap.perCupFormatted} / CUP (20 g)`
        : null,
      `${lot.blocks.length} ${isEs ? 'BLOQUES' : 'BLOCKS'}`,
    ]
      .filter(Boolean)
      .join('  ·  ');

    ctx.strokeStyle = 'rgba(18, 16, 22, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(CANVAS_W - PAD, y);
    ctx.stroke();

    y += 38;
    ctx.fillStyle = '#433E4E';
    fitTrackedSingleLine(ctx, stripParts, INNER_W, '700', 25, 19, STATUS_FONT_MONO, 0.8);
    drawTrackedText(ctx, stripParts, PAD, y, 0.8, 'left');
    y += 28;

    // Up to 3 Architectural White Tabular Rows
    const availBlocks = snap.topAvailableBlocks;
    const rowGap = 16;
    const rowH = Math.min(144, Math.floor((1134 - y - rowGap * 2) / Math.max(1, availBlocks.length)));

    availBlocks.forEach((blk, idx) => {
      const ry = y + idx * (rowH + rowGap);
      roundedRect(ctx, PAD, ry, INNER_W, rowH, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? catColor : 'rgba(18, 16, 22, 0.18)';
      ctx.lineWidth = idx === 0 ? 2.2 : 1.3;
      ctx.stroke();

      ctx.fillStyle = catColor;
      ctx.fillRect(PAD, ry, 6, rowH);

      const midY = ry + Math.round(rowH / 2);
      ctx.fillStyle = '#121016';
      ctx.font = `700 28px ${STATUS_FONT_MONO}`;
      ctx.fillText(blk.blockId, PAD + 28, midY + 10);

      ctx.font = `800 44px ${STATUS_FONT_DISPLAY}`;
      ctx.fillText(`${blk.weight_g} g`, PAD + 214, midY + 4);

      ctx.fillStyle = '#433E4E';
      ctx.font = `500 27px ${STATUS_FONT_BODY}`;
      ctx.fillText(
        `~${blk.cups} ${isEs ? 'tazas de 20 g' : 'cups (20 g)'}${idx === 0 ? (isEs ? ' · Inicial' : ' · Starter') : ''}`,
        PAD + 214,
        midY + 38,
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = catColor;
      ctx.font = `800 48px ${STATUS_FONT_DISPLAY}`;
      ctx.fillText(blk.priceFormatted, CANVAS_W - PAD - 28, midY + 14);
      ctx.textAlign = 'left';
    });

    drawEditorialFooter(ctx, {
      ctaText: copy.ctaText,
      phoneDisplay,
      accentColor: catColor,
      inkColor: '#121016',
      mutedColor: '#433E4E',
      hairlineColor: 'rgba(18, 16, 22, 0.16)',
      qrCanvas,
      lang,
    });
    return;
  }

  // Standard Monumental Swiss Metric Mode
  drawFeatheredPhotoBand(ctx, photo, 0, 1150, CANVAS_W, 384, focalX, focalY, bg, false);

  // Monumental Metric Band (y=310..526)
  const metricY = 448;
  const statMaxW = 416;
  const statSize = fitTrackedSingleLine(
    ctx,
    copy.heroStat,
    statMaxW,
    '800',
    128,
    58,
    STATUS_FONT_DISPLAY,
    -2.5,
  );
  ctx.fillStyle = slide.accentHex;
  ctx.font = `800 ${statSize}px ${STATUS_FONT_DISPLAY}`;
  const actualStatW = Math.min(statMaxW, measureTrackedWidth(ctx, copy.heroStat, -2.5));
  drawTrackedText(ctx, copy.heroStat, PAD, metricY, -2.5, 'left');

  const divX = PAD + Math.max(156, Math.round(actualStatW)) + 40;
  ctx.strokeStyle = 'rgba(18, 16, 22, 0.18)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(divX, 336);
  ctx.lineTo(divX, 470);
  ctx.stroke();

  const labelX = divX + 28;
  const labelW = CANVAS_W - PAD - labelX;
  ctx.fillStyle = '#433E4E';
  const kSize = fitTrackedSingleLine(
    ctx,
    copy.eyebrow,
    labelW,
    '700',
    24,
    18,
    STATUS_FONT_MONO,
    1.2,
  );
  drawTrackedText(ctx, copy.eyebrow, labelX, 362, 1.2, 'left');

  ctx.fillStyle = '#121016';
  ctx.font = `700 34px ${STATUS_FONT_DISPLAY}`;
  const labelLines = wrapLines(ctx, copy.statLabel, labelW, 2);
  labelLines.forEach((line, idx) => {
    ctx.fillText(line, labelX, 412 + idx * 42);
  });

  // Architectural Rule Below KPI Band
  const ruleY = 524;
  ctx.strokeStyle = 'rgba(18, 16, 22, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(PAD, ruleY);
  ctx.lineTo(CANVAS_W - PAD, ruleY);
  ctx.stroke();

  // Headline + concise body optically centered above photo band (y=552..1130)
  const { fontSize: hSize, lines: hLines } = fitHeadlineBlock(
    ctx,
    copy.headline,
    INNER_W,
    80,
    54,
    STATUS_FONT_DISPLAY,
    -0.8,
  );
  const hCapH = Math.round(hSize * 0.78);
  const hLineH = Math.round(hSize * 1.11);
  const hTotalH = hCapH + Math.max(0, hLines.length - 1) * hLineH + Math.round(hSize * 0.16);

  const bodyPx = 44;
  ctx.font = `400 ${bodyPx}px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 4);
  const bCapH = Math.round(bodyPx * 0.78);
  const bodyLineH = Math.round(bodyPx * 1.38);
  const bodyTotalH =
    bCapH + Math.max(0, bodyLines.length - 1) * bodyLineH + Math.round(bodyPx * 0.2);

  const proofText = getProofLine(copy);
  const proofSize = fitTrackedSingleLine(
    ctx,
    proofText,
    INNER_W,
    '600',
    24,
    18,
    STATUS_FONT_MONO,
    0.8,
  );
  const proofCapH = Math.round(proofSize * 0.82);

  const blockH = hTotalH + 28 + bodyTotalH + (proofText ? 34 + proofCapH : 0);
  let y = 552 + Math.max(12, Math.round((574 - blockH) * 0.42));

  ctx.fillStyle = '#121016';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  const headBase0 = y + hCapH;
  hLines.forEach((line, idx) => {
    drawTrackedText(ctx, line, PAD, headBase0 + idx * hLineH, -0.8, 'left');
  });
  y += hTotalH + 28;

  ctx.fillStyle = '#2E2938';
  ctx.font = `400 ${bodyPx}px ${STATUS_FONT_BODY}`;
  const bodyBase0 = y + bCapH;
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, bodyBase0 + idx * bodyLineH);
  });
  y += bodyTotalH;

  if (proofText) {
    y += 34;
    ctx.fillStyle = '#433E4E';
    ctx.font = `600 ${proofSize}px ${STATUS_FONT_MONO}`;
    drawTrackedText(ctx, proofText, PAD, y + proofCapH, 0.8, 'left');
  }

  void kSize;

  drawEditorialFooter(ctx, {
    ctaText: copy.ctaText,
    phoneDisplay,
    accentColor: slide.accentHex,
    inkColor: '#121016',
    mutedColor: '#433E4E',
    hairlineColor: 'rgba(18, 16, 22, 0.16)',
    qrCanvas,
    lang,
  });
}

function normalizeRenderOptions(
  customImagesOrOptions?: Partial<Record<StatusPillar, string>> | DailyStatusRenderOptions,
): DailyStatusRenderOptions {
  if (!customImagesOrOptions) return {};
  if (
    'customImages' in customImagesOrOptions ||
    'styles' in customImagesOrOptions ||
    'featuredLotId' in customImagesOrOptions ||
    'includeQr' in customImagesOrOptions
  ) {
    return customImagesOrOptions as DailyStatusRenderOptions;
  }
  return { customImages: customImagesOrOptions as Partial<Record<StatusPillar, string>> };
}

export async function renderDailyStatusSlide(
  slide: StatusSlideBlueprint,
  config: InventoryConfig,
  lots: InventoryLot[],
  lang: Lang = 'es',
  optionsOrCustomImage?:
    | string
    | {
        customImageUrl?: string;
        style?: StatusDesignStyle;
        featuredLotId?: string;
        includeQr?: boolean;
      },
): Promise<DailyStatusRenderResult> {
  await ensureStatusFontsLoaded();

  const opts =
    typeof optionsOrCustomImage === 'string'
      ? { customImageUrl: optionsOrCustomImage }
      : optionsOrCustomImage ?? {};

  const requestedStyle: StatusDesignStyle = opts.style ?? 'porcelain_poster';
  const allowedStyles = getAllowedStylesForSlide(slide);
  const style: StatusDesignStyle = allowedStyles.includes(requestedStyle)
    ? requestedStyle
    : allowedStyles[0];

  const snap = resolveLiveInventorySnapshot(lots, config, opts.featuredLotId);
  const phoneDisplay = formatWaDisplay(config.whatsappPhone);

  const lotFallbackImg =
    style === 'editorial_metric' &&
    slide.id === 'product-live-drop' &&
    snap.featuredLot &&
    !slide.allowedImages.length
      ? resolveLotImageUrl(snap.featuredLot, config)
      : slide.image;
  const primaryImage = opts.customImageUrl?.trim() || lotFallbackImg;
  const curatedMeta = CURATED_IMAGE_BY_SRC.get(primaryImage) ?? CURATED_IMAGE_BY_SRC.get(slide.image);
  const focalX = curatedMeta?.focalX ?? 0.5;
  const focalY = curatedMeta?.focalY ?? 0.45;

  let qrCanvas: HTMLCanvasElement | null = null;
  if (opts.includeQr === true) {
    const storeUrl = snap.featuredLot
      ? `https://oropurpura.incatrailfoods.com/bloques?lote=${encodeURIComponent(snap.featuredLot.lotId)}`
      : 'https://oropurpura.incatrailfoods.com/bloques';
    qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, storeUrl, {
      width: 96,
      margin: 1,
      color: { dark: '#121016', light: '#FFFFFF' },
    }).catch(() => {
      qrCanvas = null;
    });
  }

  const [photo, crestWhite, crestDark] = await Promise.all([
    loadImg(primaryImage, slide.image),
    loadImg(buildCrestDataUrl('#FFFFFF')),
    loadImg(buildCrestDataUrl('#3B0764')),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  switch (style) {
    case 'obsidian_manifesto':
      renderObsidianManifestoLayout(
        ctx,
        slide,
        photo,
        focalX,
        focalY,
        crestWhite,
        qrCanvas,
        lang,
        phoneDisplay,
        snap,
      );
      break;
    case 'atmospheric_story':
      renderAtmosphericStoryLayout(
        ctx,
        slide,
        photo,
        focalX,
        focalY,
        crestWhite,
        qrCanvas,
        lang,
        phoneDisplay,
        snap,
      );
      break;
    case 'editorial_metric':
      renderEditorialMetricLayout(
        ctx,
        slide,
        photo,
        focalX,
        focalY,
        crestDark,
        qrCanvas,
        lang,
        phoneDisplay,
        snap,
      );
      break;
    case 'porcelain_poster':
    default:
      renderPorcelainPosterLayout(
        ctx,
        slide,
        photo,
        focalX,
        focalY,
        crestDark,
        qrCanvas,
        lang,
        phoneDisplay,
        snap,
      );
      break;
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png'),
  );
  if (!blob) {
    throw new Error('No se pudo exportar la imagen de estado PNG.');
  }

  const pillarLabelMap: Record<StatusPillar, { es: string; en: string; num: string }> = {
    product: { es: '01 · Producto', en: '01 · Product', num: '1' },
    benefit: { es: '02 · Beneficio', en: '02 · Benefit', num: '2' },
    origin: { es: '03 · Origen', en: '03 · Origin', num: '3' },
  };
  const meta = pillarLabelMap[slide.pillar];
  const dateTag = new Date().toISOString().slice(0, 10);

  return {
    pillar: slide.pillar,
    slideId: slide.id,
    style,
    audience: slide.audience,
    pillarLabel: meta[lang],
    title: slide[lang].headline.replace(/\n/g, ' '),
    caption: buildSlideWhatsAppCaption(slide, config, lots, lang, opts.featuredLotId),
    imageUsed: primaryImage,
    blob,
    dataUrl: canvas.toDataURL('image/png'),
    filename: `oro-purpura-estado-${meta.num}-${slide.id}-${style}-${dateTag}-${lang}.png`,
    width: CANVAS_W,
    height: CANVAS_H,
  };
}

export async function generateDailyStatusPack(
  selection: DailyStatusSelection,
  config: InventoryConfig,
  lots: InventoryLot[],
  lang: Lang = 'es',
  customImagesOrOptions?: Partial<Record<StatusPillar, string>> | DailyStatusRenderOptions,
): Promise<DailyStatusRenderResult[]> {
  const opts = normalizeRenderOptions(customImagesOrOptions);
  const defaultStyles = getDefaultDailyStyles();
  const slides = [
    PRODUCT_SLIDES[selection.productIndex % PRODUCT_SLIDES.length],
    BENEFIT_SLIDES[selection.benefitIndex % BENEFIT_SLIDES.length],
    ORIGIN_SLIDES[selection.originIndex % ORIGIN_SLIDES.length],
  ];

  return Promise.all(
    slides.map((slide) =>
      renderDailyStatusSlide(slide, config, lots, lang, {
        customImageUrl: opts.customImages?.[slide.pillar],
        style: opts.styles?.[slide.pillar] ?? defaultStyles[slide.pillar],
        featuredLotId: opts.featuredLotId,
        includeQr: opts.includeQr,
      }),
    ),
  );
}
