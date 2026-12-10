import QRCode from 'qrcode';
import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import { resolveLotCategory, resolveLotImageUrl, type LotCategoryMeta } from './lotCategories';
import {
  formatBlockPrice,
  resolveActiveWhatsAppPhone,
  resolveLotPricePerGram,
} from './whatsapp';

export type StatusPillar = 'product' | 'benefit' | 'origin';

export type StatusDesignStyle =
  | 'helio_editorial'
  | 'obsidian_monolith'
  | 'magazine_split'
  | 'biohacker_dossier'
  | 'cinematic_story'
  | 'live_harvest_drop';

export interface DailyStatusSelection {
  productIndex: number;
  benefitIndex: number;
  originIndex: number;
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
  pillars: StatusPillar[];
  label: { es: string; en: string };
}

export interface DailyCampaignPlaybook {
  id: string;
  label: { es: string; en: string };
  description: { es: string; en: string };
  selection: DailyStatusSelection;
  styles: Record<StatusPillar, StatusDesignStyle>;
}

interface StatusCopyBlock {
  eyebrow: string;
  headline: string;
  body: string;
  heroStat?: string;
  statLabel?: string;
  geoTag?: string;
  footerStamp?: string;
  chips?: string[];
  ctaText?: string;
  statusCaption: string;
}

export interface StatusSlideBlueprint {
  id: string;
  pillar: StatusPillar;
  image: string;
  focalY?: number;
  accentHex: string;
  accentOnDark: string;
  es: StatusCopyBlock;
  en: StatusCopyBlock;
}

export const STATUS_DESIGN_STYLES: StatusDesignStyleMeta[] = [
  {
    id: 'helio_editorial',
    label: {
      es: 'Porcelana Helio (Claro Editorial)',
      en: 'Helio Porcelain (Light Editorial)',
    },
    shortLabel: { es: 'Porcelana Helio', en: 'Helio Light' },
    surface: 'light',
  },
  {
    id: 'obsidian_monolith',
    label: {
      es: 'Obsidiana Grand Cru (Oscuro Arquitectónico)',
      en: 'Obsidian Grand Cru (Architectural Dark)',
    },
    shortLabel: { es: 'Obsidiana', en: 'Obsidian' },
    surface: 'dark',
  },
  {
    id: 'magazine_split',
    label: {
      es: 'Portada Magazine (Foto Alta + Ficha)',
      en: 'Magazine Cover (Tall Photo + Sheet)',
    },
    shortLabel: { es: 'Magazine', en: 'Magazine' },
    surface: 'light',
  },
  {
    id: 'biohacker_dossier',
    label: {
      es: 'Dossier Ciencia (Métrica + Mecanismo)',
      en: 'Biohacker Dossier (Metric + Proof)',
    },
    shortLabel: { es: 'Dossier Ciencia', en: 'Biohacker' },
    surface: 'light',
  },
  {
    id: 'cinematic_story',
    label: {
      es: 'Historia 9:16 Full-Bleed (Inmersiva)',
      en: '9:16 Full-Bleed Story (Immersive)',
    },
    shortLabel: { es: 'Historia 9:16', en: '9:16 Story' },
    surface: 'photo',
  },
  {
    id: 'live_harvest_drop',
    label: {
      es: 'Drop de Stock en Vivo (Lista + Precios)',
      en: 'Live Harvest Drop (Blocks + Prices)',
    },
    shortLabel: { es: 'Drop en Vivo', en: 'Live Drop' },
    surface: 'light',
  },
];

export const CURATED_STATUS_IMAGES: CuratedStatusImage[] = [
  {
    id: 'wa-morning-elixir',
    src: '/images/helio-v2/wa-morning-elixir-9x16.jpg',
    aspect: '9:16',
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
    pillars: ['product', 'benefit'],
    label: {
      es: 'Sinergia: especias amazónicas + cacao púrpura (9:16)',
      en: 'Synergy: Amazonian spices + purple cacao (9:16)',
    },
  },
  {
    id: 'wa-ceremonial-cleave',
    src: '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    aspect: '9:16',
    pillars: ['product', 'benefit', 'origin'],
    label: {
      es: 'Corte artesanal con cuchillo + cuchara 20 g (9:16)',
      en: 'Artisan knife cleave + 20 g spoonful (9:16)',
    },
  },
  {
    id: 'wa-two-technologies',
    src: '/images/helio-v2/wa-two-technologies-9x16.jpg',
    aspect: '9:16',
    pillars: ['product', 'benefit'],
    label: {
      es: 'Dos tecnologías: grano vivo púrpura vs. tostado (9:16)',
      en: 'Two technologies: raw purple vs. roasted bean (9:16)',
    },
  },
  {
    id: 'wa-zamora-canopy',
    src: '/images/helio-v2/wa-zamora-canopy-9x16.jpg',
    aspect: '9:16',
    pillars: ['origin'],
    label: {
      es: 'Bosque nublado y mazorcas en Zamora (9:16)',
      en: 'Zamora cloud forest & pods by river (9:16)',
    },
  },
  {
    id: 'wa-melipona-biosphere',
    src: '/images/helio-v2/wa-melipona-biosphere-9x16.jpg',
    aspect: '9:16',
    pillars: ['origin', 'benefit'],
    label: {
      es: 'Abeja melipona + flor y mazorca púrpura (9:16)',
      en: 'Stingless Melipona bee + blossom & pod (9:16)',
    },
  },
  {
    id: 'wa-monolith-vacuum',
    src: '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    aspect: '9:16',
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
    pillars: ['product', 'benefit'],
    label: {
      es: 'Elixir clásico con cáustica violeta (3:4)',
      en: 'Signature elixir & violet caustics (3:4)',
    },
  },
  {
    id: 'glassy-fracture',
    src: '/images/helio-v2/glassy-fracture.jpg',
    aspect: '4:3',
    pillars: ['product', 'benefit'],
    label: {
      es: 'Macro fractura púrpura + escarcha de manteca',
      en: 'Purple fracture macro & butter frost',
    },
  },
  {
    id: 'ritual-chunks-cup',
    src: '/images/helio-v2/ritual-chunks-cup.jpg',
    aspect: '4:3',
    pillars: ['product', 'benefit'],
    label: {
      es: 'Manos cortando bloque + taza borosilicato',
      en: 'Hands cleaving block + borosilicate glass',
    },
  },
  {
    id: 'ruby-lavender-elixir',
    src: '/images/helio-v2/ruby-lavender-elixir.jpg',
    aspect: '4:3',
    pillars: ['benefit', 'product'],
    label: {
      es: 'Vaso ciruela-lavanda + plato con trozos',
      en: 'Plum-lavender glass + chunk tasting plate',
    },
  },
  {
    id: 'apothecary-packaging',
    src: '/images/helio-v2/apothecary-packaging.jpg',
    aspect: '4:3',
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
    pillars: ['product', 'origin'],
    label: {
      es: 'Vainilla nativa + sal marina sobre piedra andina',
      en: 'Native vanilla + sea salt on Andean stone',
    },
  },
  {
    id: 'hero-oro-purpura',
    src: '/images/helio-v2/hero-oro-purpura.jpg',
    aspect: '16:9',
    pillars: ['product'],
    label: {
      es: 'Hero panorámico porcelana y piedra andina',
      en: 'Wide hero on porcelain & Andean stone',
    },
  },
  {
    id: 'bg-diferencia',
    src: '/images/helio-v2/bg-diferencia.jpg',
    aspect: '16:9',
    pillars: ['product'],
    label: {
      es: 'Comparativa macro grano vivo vs. grano tostado',
      en: 'Macro comparison raw vs. roasted bean',
    },
  },
  {
    id: 'bg-beneficios',
    src: '/images/helio-v2/bg-beneficios.jpg',
    aspect: '16:9',
    pillars: ['benefit'],
    label: {
      es: 'Bebida humeante + granos partidos púrpuras',
      en: 'Steaming drink + split purple cacao beans',
    },
  },
  {
    id: 'bg-b2b',
    src: '/images/helio-v2/bg-b2b.jpg',
    aspect: '16:9',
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
    pillars: ['origin'],
    label: {
      es: 'Árboles de cacao bajo niebla de Zamora',
      en: 'Cacao trees under misty Zamora ridges',
    },
  },
];

export const PRODUCT_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'product-living',
    pillar: 'product',
    image: '/images/helio-v2/wa-morning-elixir-9x16.jpg',
    focalY: 0.45,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'CACAO PÚRPURA VIVO · 0% TUESTE',
      headline: 'NO ES CHOCOLATE.\nES CACAO VIVO.',
      body: 'Pasta viva de cacao Nacional relicto con 0% fermentación ni tueste. Conserva su color púrpura natural, su textura sedosa y toda la fuerza del grano pelado.',
      chips: ['0% FERMENTACIÓN', '0% TUESTE', 'SIN CASCARILLA'],
      ctaText: 'RESPONDE «BLOQUES» PARA VER EL STOCK HOY',
      statusCaption:
        '🟣 *NO ES CHOCOLATE. ES CACAO PÚRPURA VIVO.*\n0% fermentación, 0% tueste y sin cascarilla. Conserva intactos sus antioxidantes y su color natural.\n\nResponde *BLOQUES* para recibir la lista con pesos reales disponibles hoy.',
    },
    en: {
      eyebrow: 'LIVING PURPLE CACAO · 0% ROAST',
      headline: 'NOT CHOCOLATE.\nLIVING CACAO.',
      body: 'Living paste of heirloom Nacional cacao with 0% fermentation and 0% roasting. Preserves its natural purple pigment, silky texture, and peeled-bean vitality.',
      chips: ['0% FERMENTATION', '0% ROAST', 'HULL-FREE'],
      ctaText: 'REPLY "BLOCKS" TO SEE TODAY\'S LIVE STOCK',
      statusCaption:
        '🟣 *NOT CHOCOLATE. LIVING PURPLE CACAO.*\n0% fermentation, 0% roasting, completely hull-free. Preserves native polyphenols and true violet color.\n\nReply *BLOCKS* to receive today\'s available weights.',
    },
  },
  {
    id: 'product-two-tech',
    pillar: 'product',
    image: '/images/helio-v2/wa-two-technologies-9x16.jpg',
    focalY: 0.24,
    accentHex: '#3B0764',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'DOS TECNOLOGÍAS · CERO RIVALIDAD',
      headline: 'DOS TECNOLOGÍAS.\nOTRA MISIÓN.',
      body: 'El maestro chocolatero fermenta y tuesta (hasta 180 °C) para lograr su arte clásico. Nuestra misión es otra: vacío suave sin tueste para preservar el grano vivo.',
      chips: ['MISMA MATERIA PRIMA', 'VACÍO SUAVE PROPIO', 'BIOQUÍMICA VIVA'],
      ctaText: 'DESCUBRE LA DIFERENCIA EN TU TAZA HOY',
      statusCaption:
        '⚖️ *¿POR QUÉ ES PÚRPURA Y NO MARRÓN?*\nRespetamos el arte chocolatero (que fermenta y tuesta hasta 180 °C para sabor clásico). Nosotros elegimos otra tecnología: vacío suave sin tueste para mantener viva la bioquímica del grano.\n\nResponde *DIFERENCIA* o *BLOQUES* para probarlo.',
    },
    en: {
      eyebrow: 'TWO TECHNOLOGIES · ZERO RIVALRY',
      headline: 'TWO TECHNOLOGIES.\nA DIFFERENT MISSION.',
      body: 'Master chocolatiers ferment and roast (up to 180 °C) for classic chocolate craft. Our mission differs: gentle vacuum stabilization with no roasting to keep the bean alive.',
      chips: ['SAME NOBLE BEAN', 'PROPRIETARY VACUUM', 'LIVING CHEMISTRY'],
      ctaText: 'TASTE THE DIFFERENCE IN YOUR CUP TODAY',
      statusCaption:
        '⚖️ *WHY PURPLE AND NOT BROWN?*\nFine chocolate craft relies on fermentation and roasting (up to 180 °C). We apply a distinct technology: gentle vacuum stabilization with zero roast so living phytonutrients survive.\n\nReply *BLOCKS* to order your first monolith.',
    },
  },
  {
    id: 'product-synergy',
    pillar: 'product',
    image: '/images/helio-v2/wa-synergy-spices-9x16.jpg',
    focalY: 0.46,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'ARQUITECTURA DE 4 FUERZAS',
      headline: 'MÁS QUE CRUDO:\nSINERGIA AMAZÓNICA.',
      body: 'Unimos cacao vivo con especias raras de la selva - ishpingo, vainilla nativa, hibisco, maca, guayusa y copaiba - para multiplicar su absorción real.',
      chips: ['4 FUERZAS UNIDAS', 'ALTA ABSORCIÓN', 'ESPECIAS DE SELVA'],
      ctaText: 'PIDE LA CARTA DE FÓRMULAS BOTÁNICAS',
      statusCaption:
        '🌿 *MÁS QUE GRANO CRUDO: SINERGIA AMAZÓNICA*\nCada bloque une cacao Nacional relicto, chakras de montaña (700–1,400 m), vacío suave sin tueste y especias de la selva que multiplican la absorción de sus flavanoles.\n\nResponde *LOTES* para ver las fórmulas disponibles.',
    },
    en: {
      eyebrow: '4-FORCE ARCHITECTURE',
      headline: 'BEYOND RAW:\nAMAZONIAN SYNERGY.',
      body: 'We pair living cacao with rare rainforest spices - ishpingo, native vanilla, hibiscus, maca, guayusa, and copaiba - to multiply real bioavailability.',
      chips: ['4 FORCES COMBINED', 'HIGH ABSORPTION', 'JUNGLE BOTANICALS'],
      ctaText: 'REPLY TO EXPLORE LIVE BOTANICAL LOTS',
      statusCaption:
        '🌿 *MORE THAN RAW CACAO: AMAZONIAN SYNERGY*\nFour forces in one block: relic Nacional cacao, montane chakras (700–1,400 m), gentle vacuum stabilization, and activating jungle spices for superior absorption.\n\nReply *LOTS* for active harvests.',
    },
  },
  {
    id: 'product-ritual',
    pillar: 'product',
    image: '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    focalY: 0.44,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'RITUAL EN 30 SEGUNDOS',
      headline: 'PARTE, BATE\nY DISFRUTA.',
      body: 'Dos cucharadas de trozos (20 g) en 180 ml de agua caliente a 72–75 °C sin hervir. Emulsión ciruela aterciopelada en 20 segundos, sin acidez.',
      chips: ['20 g = 1 TAZA', '72–75 °C SIN HERVIR', 'SIN BALANZA'],
      ctaText: 'TU RITUAL DIARIO LISTO EN MENOS DE 1 MINUTO',
      statusCaption:
        '☕ *TU RITUAL EN 30 SEGUNDOS (SIN BALANZA)*\n1. Parte trozos con cuchillo\n2. Mide 2 cdas. soperas (20 g)\n3. Bate 20 s en agua caliente a 72–75 °C (sin hervir).\n\nResponde *QUIERO* y te enviamos los bloques disponibles hoy.',
    },
    en: {
      eyebrow: '30-SECOND DAILY RITUAL',
      headline: 'BREAK, WHISK\nAND SAVOR.',
      body: 'Two tablespoons of broken chunks (20 g) in 180 ml hot water at 72–75 °C (never boiling). Velvety plum emulsion whisked in 20 seconds, zero acidity.',
      chips: ['20 g = 1 CUP', '72–75 °C NO BOIL', 'NO SCALE NEEDED'],
      ctaText: 'YOUR DAILY RITUAL READY IN UNDER A MINUTE',
      statusCaption:
        '☕ *30-SECOND DAILY RITUAL (NO SCALE NEEDED)*\n1. Cleave chunks with a knife\n2. Scoop 2 tbsp (20 g)\n3. Whisk 20 s in hot water at 72–75 °C (never boiling).\n\nReply *BLOCKS* to reserve yours today.',
    },
  },
  {
    id: 'product-three-worlds',
    pillar: 'product',
    image: '/images/helio-v2/wa-gourmet-eat-9x16.jpg',
    focalY: 0.48,
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'TRES MUNDOS EN UN SOLO BLOQUE',
      headline: 'UN BLOQUE,\nTRES MUNDOS.',
      body: 'Diseñado para nutrición funcional diaria (20 g), degustación gourmet directa (5–10 g) y círculos ceremoniales (40 g) con energía lúcida.',
      chips: ['20 g FUNCIONAL', '5–10 g GOURMET', '40 g CEREMONIAL'],
      ctaText: 'ELIGE TU DOSIS Y COSECHA POR WHATSAPP',
      statusCaption:
        '✨ *TRES MUNDOS EN UN SOLO BLOQUE*\n• Nutrición funcional: 20 g en taza para 4–6 h de enfoque\n• Gourmet: 5–10 g directo en boca o maridaje\n• Ceremonia: 40 g para introspección cálida.\n\nResponde *BLOQUES* para elegir tu tamaño.',
    },
    en: {
      eyebrow: 'THREE WORLDS IN ONE BLOCK',
      headline: 'ONE BLOCK,\nTHREE WORLDS.',
      body: 'Crafted for daily functional nutrition (20 g), direct gourmet tasting (5–10 g), and ceremonial pours (40 g) with calm, sustained clarity.',
      chips: ['20 g FUNCTIONAL', '5–10 g GOURMET', '40 g CEREMONIAL'],
      ctaText: 'CHOOSE YOUR DOSE AND HARVEST ON WHATSAPP',
      statusCaption:
        '✨ *THREE WORLDS IN ONE MONOLITH*\n• Functional: 20 g cup for 4–6 h steady focus\n• Gourmet: 5–10 g direct melt or pairing\n• Ceremonial: 40 g pour for deep presence.\n\nReply *BLOCKS* to pick your weight.',
    },
  },
  {
    id: 'product-blocks',
    pillar: 'product',
    image: '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    focalY: 0.45,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'MICRO-LOTES NUMERADOS',
      headline: 'MONOLITOS ÚNICOS.\nPESO REAL.',
      body: 'Cada bloque se corta a mano de una cosecha numerada, se sella al vacío en Zamora y lleva su gramaje exacto con pasaporte QR.',
      chips: ['TIRAJE LIMITADO', 'SELLADO AL VACÍO', 'QR TRAZABLE'],
      ctaText: 'CADA BLOQUE ES PIEZA ÚNICA · RESERVA EL TUYO',
      statusCaption:
        '📦 *MONOLITOS ÚNICOS CON PESO EXACTO*\nNo fabricamos barras industriales en serie. Cada bloque se corta a mano, se sella al vacío en Zamora y lleva su número único.\n\nResponde *PESOS* para ver los bloques exactos de hoy.',
    },
    en: {
      eyebrow: 'NUMBERED MICRO-LOTS',
      headline: 'UNIQUE MONOLITHS.\nEXACT WEIGHT.',
      body: 'Every block is hand-cut from a numbered harvest, vacuum-sealed in Zamora, and labeled with its exact gram weight and QR passport.',
      chips: ['LIMITED RUN', 'VACUUM SEALED', 'QR TRACEABLE'],
      ctaText: 'EVERY BLOCK IS ONE OF A KIND · RESERVE YOURS',
      statusCaption:
        '📦 *ONE-OF-A-KIND HAND-CUT MONOLITHS*\nNo mass-molded bars. Every piece is cut by hand, vacuum-sealed in Zamora, and tagged with its exact gram weight.\n\nReply *WEIGHTS* to see available pieces.',
    },
  },
  {
    id: 'product-live-drop',
    pillar: 'product',
    image: '/images/helio-v2/hero-oro-purpura-full.jpg',
    focalY: 0.42,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'DROP DE COSECHA EN VIVO',
      headline: 'BLOQUES FRESCOS\nDISPONIBLES HOY.',
      body: 'Añadas limitadas listas para envío inmediato desde Zamora. Elige tu bloque por peso exacto y recíbelo sellado al vacío en 24–48 h.',
      chips: ['STOCK EN VIVO', 'ENVÍO 24–48 H', 'DEUNA! · PAYPHONE'],
      ctaText: 'RESPONDE CON EL # DE BLOQUE PARA RESERVAR HOY',
      statusCaption:
        '🟢 *STOCK EN VIVO DISPONIBLE HOY*\nTenemos bloques recién liberados de nuestras cosechas en Zamora-Chinchipe, listos para envío Servientrega en 24–48 h.\n\nResponde *RESERVAR* para apartar el tuyo.',
    },
    en: {
      eyebrow: 'LIVE HARVEST DROP',
      headline: 'FRESH BLOCKS\nAVAILABLE TODAY.',
      body: 'Numbered limited vintages ready for immediate dispatch from Zamora. Pick your exact gram weight and receive it vacuum-sealed in 24–48 h.',
      chips: ['LIVE STOCK', '24–48 H SHIPPING', 'DIRECT ORDER'],
      ctaText: 'REPLY WITH THE BLOCK # TO RESERVE TODAY',
      statusCaption:
        '🟢 *LIVE HARVEST BLOCKS AVAILABLE TODAY*\nFreshly sealed monoliths from Zamora-Chinchipe ready for fast Servientrega delivery across Ecuador.\n\nReply *RESERVE* to claim your block.',
    },
  },
  {
    id: 'product-b2b',
    pillar: 'product',
    image: '/images/helio-v2/bg-b2b.jpg',
    focalY: 0.45,
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'ALIADOS B2B · CAFETERÍAS Y RETIROS',
      headline: 'CARTA FUNCIONAL\nPARA TU ESPACIO.',
      body: 'Cafeterías de especialidad, centros de retiro y tiendas acceden a asignación Direct Trade y un 40% de descuento desde 3 kg mensuales.',
      chips: ['40% DCTO B2B', 'DESDE 3 KG MENSUALES', 'TRATO DIRECTO'],
      ctaText: 'RESPONDE «B2B» PARA CONDICIONES Y MUESTRAS',
      statusCaption:
        '🤝 *PROGRAMA B2B PARA CAFETERÍAS, RETIROS Y TIENDAS*\nSuma cacao púrpura vivo a tu menú funcional o carta ceremonial: 40% de descuento permanente desde 3 kg mensuales.\n\nResponde *B2B* junto con tu ciudad.',
    },
    en: {
      eyebrow: 'B2B PARTNERS · CAFÉS & RETREATS',
      headline: 'A LIVING CACAO\nMENU FOR YOUR SPACE.',
      body: 'Specialty cafés, retreat centers, and wellness shops receive Direct Trade allocation and a 40% partner discount starting from 3 kg monthly.',
      chips: ['40% B2B DISCOUNT', 'FROM 3 KG MONTHLY', 'DIRECT TRADE'],
      ctaText: 'REPLY "B2B" FOR PARTNER TERMS & TASTING',
      statusCaption:
        '🤝 *B2B ALLOCATION FOR CAFÉS, RETREATS & STORES*\nElevate your menu with living purple cacao: 40% standing discount starting at 3 kg per month.\n\nReply *B2B* with your city to connect.',
    },
  },
];

export const BENEFIT_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'benefit-focus',
    pillar: 'benefit',
    image: '/images/helio-v2/wa-morning-elixir-9x16.jpg',
    focalY: 0.45,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · TEOBROMINA NATIVA',
      heroStat: '4–6 h',
      statLabel: 'DE ENFOQUE LIMPIO SIN BAJÓN',
      headline: 'ENERGÍA ESTABLE,\nSIN NERVIOSISMO.',
      body: 'La teobromina nativa de nuestro cacao Nacional relicto favorece el flujo cerebral y la claridad mental durante horas sin taquicardia.',
      chips: ['CLARIDAD MENTAL', 'CERO TAQUICARDIA', 'SIN CAÍDA BRUSCA'],
      ctaText: 'CAMBIA EL SEGUNDO CAFÉ POR CACAO VIVO HOY',
      statusCaption:
        '⚡ *4–6 HORAS DE ENFOQUE LIMPIO SIN BAJÓN*\nLa teobromina natural de nuestro cacao Nacional relicto oxigena la mente de forma suave, sin nerviosismo ni caída brusca.\n\nResponde *ENFOQUE* y te ayudamos a elegir tu bloque.',
    },
    en: {
      eyebrow: 'BENEFITS · NATIVE THEOBROMINE',
      heroStat: '4–6 h',
      statLabel: 'OF CLEAN FOCUS, NO CRASH',
      headline: 'STEADY ENERGY,\nZERO JITTERS.',
      body: 'Native theobromine from relic Nacional cacao supports cerebral circulation and calm mental sharpness for hours without jitters.',
      chips: ['MENTAL CLARITY', 'ZERO JITTERS', 'NO COFFEE CRASH'],
      ctaText: 'SWAP YOUR AFTERNOON COFFEE FOR LIVING CACAO',
      statusCaption:
        '⚡ *4–6 HOURS OF CLEAN FOCUS WITH NO CRASH*\nNatural theobromine in our relic Nacional cacao delivers smooth, sustained alertness without racing heartbeats.\n\nReply *FOCUS* for block recommendations.',
    },
  },
  {
    id: 'benefit-antioxidants',
    pillar: 'benefit',
    image: '/images/helio-v2/glassy-fracture.jpg',
    focalY: 0.5,
    accentHex: '#3B0764',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'BENEFICIOS · POTENCIA CELULAR',
      heroStat: '4–10×',
      statLabel: 'MÁS FLAVANOLES ACTIVOS',
      headline: 'POLIFENOLES VIVOS\nEN CADA TAZA.',
      body: 'Conserva hasta 19.5 mg/g de epicatequina activa frente al 1–4 mg/g que permanece tras la fermentación y el tueste convencional.',
      chips: ['19.5 mg/g EPICATEQUINA', 'ANTOCIANINAS PÚRPURAS', '0% TUESTE'],
      ctaText: 'NUTRICIÓN CELULAR EN CADA TAZA DE 20 g',
      statusCaption:
        '🟣 *HASTA 10× MÁS ANTIOXIDANTES VIVOS*\nSin fermentación ni tueste, cada gramo preserva hasta 19.5 mg/g de epicatequina activa y antocianinas púrpuras intactas.\n\nResponde *BLOQUES* para recibir stock disponible.',
    },
    en: {
      eyebrow: 'BENEFITS · CELLULAR POTENCY',
      heroStat: '4–10×',
      statLabel: 'MORE ACTIVE FLAVANOLS',
      headline: 'LIVING POLYPHENOLS\nIN EVERY CUP.',
      body: 'Retains up to 19.5 mg/g of active epicatechin compared to 1–4 mg/g remaining after traditional fermentation and roasting.',
      chips: ['19.5 mg/g EPICATECHIN', 'PURPLE ANTHOCYANINS', '0% ROAST'],
      ctaText: 'CELLULAR PHYTONUTRIENT DENSITY IN EVERY 20 g CUP',
      statusCaption:
        '🟣 *4–10× HIGHER ACTIVE FLAVANOL DENSITY*\nBy skipping fermentation and roasting, every cup retains up to 19.5 mg/g of living epicatechin and purple anthocyanins.\n\nReply *BLOCKS* to see live lots.',
    },
  },
  {
    id: 'benefit-bioavailability',
    pillar: 'benefit',
    image: '/images/helio-v2/wa-synergy-spices-9x16.jpg',
    focalY: 0.45,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · COFACTORES BOTÁNICOS',
      heroStat: '100%',
      statLabel: 'SINERGIA DE MÁXIMA ABSORCIÓN',
      headline: 'ESPECIAS QUE\nACTIVAN CADA GRAMO.',
      body: 'Ishpingo, pimienta negra, ají, guayusa y copaiba protegen los polifenoles durante la digestión y multiplican su aprovechamiento real.',
      chips: ['BIODISPONIBILIDAD', 'TANINOS EQUILIBRADOS', 'BOTÁNICOS VIVOS'],
      ctaText: 'CONOCE LOS LOTES FORMULADOS EN SINERGIA',
      statusCaption:
        '🧬 *NO IMPORTA SOLO LO QUE TOMAS, SINO LO QUE ABSORBES*\nLas especias amazónicas de nuestras fórmulas protegen los flavanoles en tu digestión para que tu cuerpo aproveche cada miligramo.\n\nResponde *SINERGIA* para ver los lotes actuales.',
    },
    en: {
      eyebrow: 'BENEFITS · BOTANICAL COFACTORS',
      heroStat: '100%',
      statLabel: 'HIGH-ABSORPTION SYNERGY',
      headline: 'SPICES THAT\nUNLOCK EVERY GRAM.',
      body: 'Ishpingo, black pepper, chili, guayusa, and copaiba shield polyphenols during digestion so your body absorbs far more per cup.',
      chips: ['BIOAVAILABILITY', 'BALANCED TANNINS', 'LIVING SPICES'],
      ctaText: 'EXPLORE OUR SYNERGY-FORMULATED MICRO-LOTS',
      statusCaption:
        '🧬 *IT IS NOT JUST WHAT YOU DRINK - IT IS WHAT YOU ABSORB*\nAmazonian spices safeguard fragile cacao flavanols through digestion for real biological uptake.\n\nReply *SYNERGY* to compare active blends.',
    },
  },
  {
    id: 'benefit-circulation',
    pillar: 'benefit',
    image: '/images/helio-v2/ruby-lavender-elixir.jpg',
    focalY: 0.5,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · ÓXIDO NÍTRICO',
      heroStat: '15–45m',
      statLabel: 'CALOR VITAL ACTIVO',
      headline: 'CORAZÓN FUERTE\nY CIRCULACIÓN.',
      body: 'Sus flavanoles estimulan el óxido nítrico natural, dilatan suavemente los vasos sanguíneos y oxigenan tu cuerpo en minutos.',
      chips: ['OXIGENACIÓN', 'PRESIÓN SALUDABLE', 'FLUJO LIMPIO'],
      ctaText: 'PRUEBA EL IMPACTO VASCULAR EN TU PRIMERA TAZA',
      statusCaption:
        '❤️ *CALOR VITAL Y CIRCULACIÓN EN 15–45 MINUTOS*\nLa epicatequina viva estimula el óxido nítrico natural, ayudando a dilatar vasos sanguíneos y oxigenar cuerpo y mente.\n\nResponde *BLOQUES* para reservar hoy.',
    },
    en: {
      eyebrow: 'BENEFITS · NITRIC OXIDE',
      heroStat: '15–45m',
      statLabel: 'ACTIVE VITAL WARMTH',
      headline: 'HEART HEALTH\n& CIRCULATION.',
      body: 'Native flavanols stimulate nitric oxide production, gently relaxing blood vessels and boosting clean oxygenation within minutes.',
      chips: ['OXYGENATION', 'VASCULAR FLOW', 'CLEAN WARMTH'],
      ctaText: 'FEEL THE VASCULAR LIFT IN YOUR FIRST CUP',
      statusCaption:
        '❤️ *ACTIVE CIRCULATION LIFT IN 15–45 MINUTES*\nLiving epicatechin activates natural nitric oxide to support vascular tone and effortless warmth.\n\nReply *BLOCKS* to reserve your first pouch.',
    },
  },
  {
    id: 'benefit-mood',
    pillar: 'benefit',
    image: '/images/helio-v2/wa-gourmet-eat-9x16.jpg',
    focalY: 0.45,
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'BENEFICIOS · ANANDAMIDA + MAGNESIO',
      heroStat: '360°',
      statLabel: 'SERENIDAD LÚCIDA Y ÁNIMO',
      headline: 'ÁNIMO ELEVADO\nY CALMA MENTAL.',
      body: 'Grano entero pelado con su manteca virgen intacta y magnesio biodisponible para reducir el estrés diario sin pesadez.',
      chips: ['MAGNESIO NATIVO', 'GRASA VIRGEN INTACTA', 'CERO CASCARILLA'],
      ctaText: 'BIENESTAR REAL PARA MAÑANAS Y NOCHES CREATIVAS',
      statusCaption:
        '🧠 *CALMA ATENTA CON MAGNESIO Y ANANDAMIDA NATIVA*\nPasta íntegra de grano pelado con su manteca virgen intacta para nutrir tu sistema nervioso y elevar tu estado de ánimo.\n\nResponde *CALMA* para elegir tu cosecha.',
    },
    en: {
      eyebrow: 'BENEFITS · ANANDAMIDE + MAGNESIUM',
      heroStat: '360°',
      statLabel: 'LUCID CALM & UPLIFTED MOOD',
      headline: 'UPLIFTED MOOD\n& CALM CLARITY.',
      body: 'Whole peeled-bean paste retaining virgin cacao butter and bioavailable magnesium to ease daily stress with calm alertness.',
      chips: ['NATIVE MAGNESIUM', 'INTACT CACAO BUTTER', 'HULL-FREE'],
      ctaText: 'NATURAL WELLBEING FOR WORKDAYS & CREATIVE SESSIONS',
      statusCaption:
        '🧠 *CALM CLARITY WITH NATIVE MAGNESIUM & ANANDAMIDE*\nWhole peeled-bean matrix with intact virgin cocoa butter to nourish your nervous system cleanly.\n\nReply *BLOCKS* to explore harvests.',
    },
  },
  {
    id: 'benefit-doses',
    pillar: 'benefit',
    image: '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    focalY: 0.44,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'GUÍA PRÁCTICA DE USO',
      heroStat: '20 g',
      statLabel: '2 CUCHARADAS · 1 TAZA DIARIA',
      headline: 'TRES DOSIS CLARAS\nPARA TU DÍA.',
      body: 'Parte trozos con cuchillo: 5–10 g directo antes de entrenar, 20 g en taza diaria de enfoque o 40 g para práctica ceremonial.',
      chips: ['5–10 g DIRECTO', '20 g DIARIO', '40 g CEREMONIAL'],
      ctaText: 'CADA BLOQUE RINDE ENTRE 9 Y 40 TAZAS REALES',
      statusCaption:
        '🥄 *3 FORMAS DE TOMAR TU BLOQUE DE ORO PÚRPURA*\n• 5–10 g directo en boca antes de entrenar\n• 20 g (2 cdas.) en 180 ml a 72–75 °C para enfoque\n• 40 g (4 cdas.) para toma ceremonial.\n\nResponde *PRECIO* para ver cuánto rinde cada bloque.',
    },
    en: {
      eyebrow: 'PRACTICAL DOSAGE GUIDE',
      heroStat: '20 g',
      statLabel: '2 TABLESPOONS · DAILY CUP',
      headline: 'THREE CLEAR DOSES\nFOR YOUR DAY.',
      body: 'Cleave irregular chunks: 5–10 g straight pre-workout, 20 g for your daily focus cup, or 40 g for deep ceremonial immersion.',
      chips: ['5–10 g DIRECT', '20 g DAILY CUP', '40 g CEREMONIAL'],
      ctaText: 'EACH MONOLITH YIELDS 9 TO 40 GENEROUS SERVINGS',
      statusCaption:
        '🥄 *3 WAYS TO ENJOY YOUR ORO PÚRPURA BLOCK*\n• 5–10 g chewed raw pre-training\n• 20 g (2 tbsp) in 180 ml at 72–75 °C for focus\n• 40 g (4 tbsp) for ceremonial depth.\n\nReply *BLOCKS* to see cup yield per block.',
    },
  },
  {
    id: 'benefit-microbiota',
    pillar: 'benefit',
    image: '/images/helio-v2/lot-napurak-clasico.jpg',
    focalY: 0.5,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'BENEFICIOS · DIGESTIÓN Y DEFENSAS',
      heroStat: '0%',
      statLabel: 'ACIDEZ DE FERMENTACIÓN',
      headline: 'POLIFENOLES PARA\nTU MICROBIOTA.',
      body: 'Sin acidez acética ni notas quemadas: sus procianidinas llegan íntegras al intestino para nutrir tus bacterias benéficas.',
      chips: ['PREBIÓTICO VIVO', 'DIGESTIÓN SUAVE', 'DEFENSAS'],
      ctaText: 'SABOR FRUTAL SILVESTRE SIN ACIDEZ NI AMARGOR PESADO',
      statusCaption:
        '🌱 *0% ACIDEZ DE FERMENTACIÓN · NUTRICIÓN PREBIÓTICA*\nAl omitir la fermentación ácida, las procianidinas complejas del cacao llegan intactas al intestino para nutrir tu microbiota.\n\nResponde *BLOQUES* para conocer las cosechas.',
    },
    en: {
      eyebrow: 'BENEFITS · GUT & IMMUNITY',
      heroStat: '0%',
      statLabel: 'FERMENTATION ACIDITY',
      headline: 'POLYPHENOLS FOR\nYOUR MICROBIOME.',
      body: 'Zero acetic sourness or burnt notes: complex procyanidins travel intact to your gut to feed beneficial flora and defenses.',
      chips: ['PREBIOTIC FLORA', 'GENTLE DIGESTION', 'IMMUNE SUPPORT'],
      ctaText: 'WILD FRUIT PROFILE WITH SMOOTH, CLEAN FINISH',
      statusCaption:
        '🌱 *0% FERMENTATION ACIDITY · NATURAL PREBIOTIC*\nWithout acidic fermentation, complex cacao procyanidins reach the colon intact to nourish beneficial gut flora.\n\nReply *BLOCKS* for available lots.',
    },
  },
  {
    id: 'benefit-ceremonial',
    pillar: 'benefit',
    image: '/images/helio-v2/bg-beneficios.jpg',
    focalY: 0.45,
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'USO CEREMONIAL · PRESENCIA LÚCIDA',
      heroStat: '40 g',
      statLabel: 'PORCIÓN DE CÍRCULO Y RETIRO',
      headline: 'APERTURA CÁLIDA\nY MENTE LÚCIDA.',
      body: 'Pasta entera pelada con especias sagradas de la Amazonía en agua a 72–75 °C: presencia cálida para meditación y círculos.',
      chips: ['GRANO ENTERO', 'SIN RELLENOS', 'PARA FACILITADORES'],
      ctaText: 'COTIZA PORCIÓN PERSONAL O PACK PARA RETIROS',
      statusCaption:
        '🕯️ *CACAO VIVO PARA CEREMONIAS Y MEDITACIÓN (40 g)*\nSin cascarilla ni acidez pesada: emulsión ciruela sedosa que acompaña el trabajo interior con lucidez cálida.\n\nResponde *CEREMONIA* si eres facilitador o buscas tu bloque.',
    },
    en: {
      eyebrow: 'CEREMONIAL USE · LUCID PRESENCE',
      heroStat: '40 g',
      statLabel: 'CIRCLE & RETREAT POUR',
      headline: 'WARM OPENNESS\nAND LUCID PRESENCE.',
      body: 'Whole peeled cacao paste with sacred Amazonian spices at 72–75 °C: warm, grounded clarity for meditation and circles.',
      chips: ['WHOLE PEELED BEAN', 'ZERO FILLERS', 'RETREAT READY'],
      ctaText: 'ASK ABOUT SINGLE BLOCKS OR RETREAT ALLOCATIONS',
      statusCaption:
        '🕯️ *LIVING PURPLE CACAO FOR CEREMONIAL CIRCLES (40 g)*\nHull-free, non-acidic, and naturally velvety for clear, warm heart opening.\n\nReply *CEREMONY* for individual blocks or retreat rates.',
    },
  },
];

export const ORIGIN_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'origin-zamora',
    pillar: 'origin',
    image: '/images/helio-v2/wa-zamora-canopy-9x16.jpg',
    focalY: 0.42,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'ZAMORA-CHINCHIPE · ECUADOR',
      geoTag: "ZAMORA-CHINCHIPE · 700–1,400 m · 04°04'S",
      headline: 'LA CUNA MUNDIAL\nDEL CACAO.',
      body: 'Hace más de 5,300 años se domesticó aquí el primer cacao del planeta. Hoy rescatamos linajes Nacional relictos en su propia tierra.',
      footerStamp: 'SANTA ANA-LA FLORIDA · ORIGEN 5300+ AÑOS',
      ctaText: 'CONOCE LAS COSECHAS NACIDAS EN ZAMORA',
      statusCaption:
        '⛰️ *ZAMORA-CHINCHIPE: LA CUNA MUNDIAL DEL CACAO (5,300+ AÑOS)*\nEn estas montañas de 700–1,400 m sobreviven árboles Nacional relictos sin cruces industriales.\n\nResponde *ORIGEN* para ver las cosechas activas.',
    },
    en: {
      eyebrow: 'ZAMORA-CHINCHIPE · ECUADOR',
      geoTag: "ZAMORA-CHINCHIPE · 700–1,400 m · 04°04'S",
      headline: 'THE BIRTHPLACE\nOF CACAO.',
      body: 'Over 5,300 years ago humanity first cultivated cacao here. Today we rescue relic Nacional lineages directly in their native homeland.',
      footerStamp: 'SANTA ANA-LA FLORIDA · ORIGIN 5300+ YEARS',
      ctaText: 'EXPLORE CURRENT HARVESTS FROM ZAMORA',
      statusCaption:
        '⛰️ *ZAMORA-CHINCHIPE: BIRTHPLACE OF CACAO (5,300+ YEARS)*\nAt 700–1,400 m in these Amazonian foothills, heirloom Nacional trees still thrive free of industrial hybrids.\n\nReply *ORIGIN* to browse active harvests.',
    },
  },
  {
    id: 'origin-meliponas',
    pillar: 'origin',
    image: '/images/helio-v2/wa-melipona-biosphere-9x16.jpg',
    focalY: 0.45,
    accentHex: '#065F46',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'PUREZA DE BOSQUE INTACTO',
      geoTag: 'BIOINDICADOR VIVO · ABEJAS MELIPONAS',
      headline: 'PUREZA VALIDADA\nPOR LA SELVA.',
      body: 'Las abejas nativas sin aguijón solo habitan donde no hay agroquímicos. Su vuelo activo en la chakra supera cualquier sello en papel.',
      footerStamp: '0% AGROQUÍMICOS · BIOSFERA VIVA',
      ctaText: 'CACAO DE BIOSFERA VIVA · CERO PESTICIDAS',
      statusCaption:
        '🐝 *ABEJAS MELIPONAS: EL SENSOR VIVO QUE NO SE PUEDE FALSIFICAR*\nNuestras abejas nativas sin aguijón solo sobreviven en chakras libres de químicos. Su presencia confirma la pureza real de cada lote.\n\nResponde *BLOQUES* para probarlo.',
    },
    en: {
      eyebrow: 'INTACT FOREST PURITY',
      geoTag: 'LIVING BIOINDICATOR · MELIPONA BEES',
      headline: 'PURITY PROVEN\nBY THE FOREST.',
      body: 'Native stingless bees only survive where agrochemicals never enter. Their active flight across our chakras outproves any paper seal.',
      footerStamp: '0% AGROCHEMICALS · LIVING BIOSPHERE',
      ctaText: 'LIVING-BIOSPHERE CACAO · ZERO PESTICIDES',
      statusCaption:
        '🐝 *STINGLESS MELIPONA BEES: NATURE\'S UNFORGEABLE SENSOR*\nMelipona bees vanish instantly around pesticides. Their thriving hives inside our Zamora chakras prove true purity.\n\nReply *BLOCKS* to reserve a harvest.',
    },
  },
  {
    id: 'origin-altitude',
    pillar: 'origin',
    image: '/images/helio-v2/zamora-origin.jpg',
    focalY: 0.4,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'TERROIR DE MONTAÑA AMAZÓNICA',
      geoTag: 'CHAKRAS POLICULTIVO · 700–1,400 m',
      headline: 'ALTURA, RÍOS LIMPIOS\nY DOSEL VIVO.',
      body: 'Las noches frías protegen el fruto sin fungicidas, los ríos de montaña nutren suelos jóvenes y la altura concentra polifenoles.',
      footerStamp: 'BOSQUE COMESTIBLE · CERO MONOCULTIVO',
      ctaText: 'MICRO-LOTES POR ALTITUD DE FINCA EN ZAMORA',
      statusCaption:
        '🌿 *POR QUÉ LA ALTURA DE ZAMORA (700–1,400 m) CREA OTRO CACAO*\nNoches frescas que frenan hongos sin fungicidas, ríos limpios de montaña y radiación de altura que concentra antocianinas.\n\nResponde *LOTES* para comparar altitudes.',
    },
    en: {
      eyebrow: 'AMAZONIAN MONTANE TERROIR',
      geoTag: 'POLYCULTURE CHAKRAS · 700–1,400 m',
      headline: 'HIGH ALTITUDE,\nCLEAN RIVERS & SHADE.',
      body: 'Cool mountain nights protect pods naturally without fungicides, clear rivers nourish young soils, and altitude elevates polyphenols.',
      footerStamp: 'EDIBLE RAINFOREST · ZERO MONOCROP',
      ctaText: 'EXPLORE MICRO-LOTS BY FARM ALTITUDE IN ZAMORA',
      statusCaption:
        '🌿 *WHY ZAMORA ALTITUDE (700–1,400 m) TRANSFORMS CACAO*\nCool mountain nights deter fungi naturally while clear rivers and high-elevation sun concentrate living polyphenols.\n\nReply *LOTS* to compare vintages.',
    },
  },
  {
    id: 'origin-vacuum',
    pillar: 'origin',
    image: '/images/helio-v2/wa-monolith-vacuum-9x16.jpg',
    focalY: 0.45,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'DEL BOSQUE A TU TAZA',
      geoTag: 'SELLADO EN ZAMORA · PASAPORTE QR TZNK',
      headline: 'CADA BLOQUE TIENE\nSU PASAPORTE.',
      body: 'Sellado herméticamente al vacío en origen para preservar aceites esenciales y frescura viva. Escanea el QR para verificar su lote.',
      footerStamp: 'TRAZABILIDAD VERIFICADA · INCA TRAIL FOODS',
      ctaText: 'ESCANEA Y VERIFICA ORIGEN, ALTITUD Y COSECHA',
      statusCaption:
        '🔐 *SELLADO AL VACÍO EN ZAMORA + PASAPORTE QR*\nCada bolsa metalizada sella al vacío los aceites esenciales de origen e incluye QR de trazabilidad del lote.\n\nResponde *BLOQUES* para pedir el tuyo.',
    },
    en: {
      eyebrow: 'FROM FOREST TO CUP',
      geoTag: 'SEALED IN ZAMORA · TZNK QR PASSPORT',
      headline: 'EVERY BLOCK CARRIES\nITS OWN PASSPORT.',
      body: 'Hermetically vacuum-sealed at origin to lock in essential oils and fresh vitality. Scan the QR code to verify farm and harvest.',
      footerStamp: 'VERIFIED TRACEABILITY · INCA TRAIL FOODS',
      ctaText: 'SCAN TO VERIFY FARM ORIGIN, ALTITUDE & HARVEST',
      statusCaption:
        '🔐 *VACUUM SEALED IN ZAMORA + QR PASSPORT*\nEvery barrier pouch seals volatile essential oils at origin and carries full batch traceability.\n\nReply *BLOCKS* to reserve yours.',
    },
  },
  {
    id: 'origin-direct-trade',
    pillar: 'origin',
    image: '/images/helio-v2/lot-bayanes-seleccion.jpg',
    focalY: 0.5,
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'TRATO DIRECTO · IMPACTO REAL',
      geoTag: 'FAMILIAS PRODUCTORAS · +200–250% SOBRE MERCADO',
      headline: 'CUIDAR EL BOSQUE\nVALE MÁS QUE TALAR.',
      body: 'Pagamos +200–250% sobre el mercado a familias de Zamora-Chinchipe para que conservar la chakra viva sea su mejor sustento.',
      footerStamp: 'COMPRA COMO CONSERVACIÓN DEL BOSQUE',
      ctaText: 'TU COMPRA PROTEGE CHAKRAS Y RÍOS EN ZAMORA',
      statusCaption:
        '🌳 *TU TAZA FINANCIA BOSQUE VIVO EN ZAMORA*\nPagamos +200–250% sobre el precio de bolsa directamente a familias guardianas de chakras, haciendo más rentable proteger la selva.\n\nResponde *QUIERO* para conocer los lotes.',
    },
    en: {
      eyebrow: 'DIRECT TRADE · REAL CONSERVATION',
      geoTag: 'GROWER FAMILIES · +200–250% ABOVE MARKET',
      headline: 'STANDING FOREST\nOUTVALUES CLEARING.',
      body: 'We pay +200–250% above market rates to Zamora-Chinchipe families so protecting intact chakras remains their strongest livelihood.',
      footerStamp: 'PURCHASING AS BIOSPHERE CONSERVATION',
      ctaText: 'YOUR BLOCK PROTECTS LIVING CHAKRAS IN ZAMORA',
      statusCaption:
        '🌳 *YOUR CUP PROTECTS INTACT AMAZONIAN FOREST*\nPaying +200–250% above commodity rates makes forest stewardship more valuable than deforestation for Zamora families.\n\nReply *BLOCKS* to join.',
    },
  },
  {
    id: 'origin-ecuador',
    pillar: 'origin',
    image: '/images/helio-v2/apothecary-packaging.jpg',
    focalY: 0.48,
    accentHex: '#065F46',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'ENVÍOS A LAS 24 PROVINCIAS',
      geoTag: 'SERVIENTREGA 24–48 H · DEUNA! · PAYPHONE',
      headline: 'CACAO VIVO EN\nTODO EL ECUADOR.',
      body: 'Despachos rápidos a Quito, Guayaquil, Cuenca, Vilcabamba y todo el país. Paga fácil con Deuna!, transferencia o tarjeta.',
      footerStamp: 'SIN CUENTAS NI FORMULARIOS · RESERVA POR WA',
      ctaText: 'DINOS TU CIUDAD PARA CALCULAR ENVÍO HOY',
      statusCaption:
        '🚚 *ENVÍOS SERVIENTREGA (24–48 H) A TODO EL ECUADOR*\nQuito, Guayaquil, Cuenca, Loja y las 24 provincias. Pagos por Deuna!, transferencia bancaria o PayPhone.\n\nEscríbenos tu ciudad y el # de bloque.',
    },
    en: {
      eyebrow: 'SHIPPING TO ALL 24 PROVINCES',
      geoTag: 'SERVIENTREGA 24–48 H · DEUNA! · PAYPHONE',
      headline: 'LIVING CACAO ACROSS\nALL OF ECUADOR.',
      body: 'Fast delivery to Quito, Guayaquil, Cuenca, Vilcabamba, and nationwide. Easy checkout via Deuna!, bank transfer, or card.',
      footerStamp: 'NO ACCOUNTS OR FORMS · DIRECT WHATSAPP ORDER',
      ctaText: 'TELL US YOUR CITY TO QUOTE DELIVERY TODAY',
      statusCaption:
        '🚚 *SERVIENTREGA 24–48 H DELIVERY ACROSS ECUADOR*\nQuito, Guayaquil, Cuenca, Vilcabamba & all 24 provinces. Pay via Deuna!, bank transfer, or PayPhone.\n\nReply with your city to reserve.',
    },
  },
  {
    id: 'origin-reserve',
    pillar: 'origin',
    image: '/images/helio-v2/wa-ceremonial-cleave-9x16.jpg',
    focalY: 0.44,
    accentHex: '#3B0764',
    accentOnDark: '#6EE7B7',
    es: {
      eyebrow: 'EDICIONES LIMITADAS NUMERADAS',
      geoTag: 'TIRAJE FINITO · RESERVA INMEDIATA',
      headline: 'RESERVA TU BLOQUE\nDE ESTA AÑADA.',
      body: 'Cuando un tiraje se agota, abrimos lista prioritaria para la siguiente cosecha fresca. Aparta hoy el peso que prefieras.',
      footerStamp: 'PRECIO SEGÚN PESO EXACTO DEL BLOQUE',
      ctaText: 'RESPONDE CON EL # DE BLOQUE PARA APARTARLO',
      statusCaption:
        '⏳ *CADA COSECHA TIENE UN TIRAJE NUMERADO FINITO*\nLos bloques pequeños ideales para empezar suelen agotarse primero. Aparta el tuyo antes del despacho del día.\n\nResponde *STOCK* para ver qué queda hoy.',
    },
    en: {
      eyebrow: 'NUMBERED LIMITED EDITIONS',
      geoTag: 'FINITE RUN · DIRECT RESERVATION',
      headline: 'RESERVE YOUR BLOCK\nFROM THIS VINTAGE.',
      body: 'Once a harvest run sells through, we open priority notice for the next fresh pressing. Claim your exact gram weight today.',
      footerStamp: 'PRICED BY EXACT HAND-CUT BLOCK WEIGHT',
      ctaText: 'REPLY WITH YOUR BLOCK # TO LOCK IT IN',
      statusCaption:
        '⏳ *FINITE NUMBERED RUNS FROM EACH HARVEST*\nSmaller starter blocks always move fastest. Lock yours in before today\'s dispatch cutoff.\n\nReply *STOCK* to check remaining blocks.',
    },
  },
  {
    id: 'origin-b2b-ecuador',
    pillar: 'origin',
    image: '/images/helio-v2/bg-b2b.jpg',
    focalY: 0.48,
    accentHex: '#9A6B16',
    accentOnDark: '#FDE68A',
    es: {
      eyebrow: 'ABASTECIMIENTO DIRECTO EN ECUADOR',
      geoTag: 'QUITO · GUAYAQUIL · CUENCA · VILCABAMBA',
      headline: 'SOCIOS B2B EN\nTODO EL PAÍS.',
      body: 'Llevamos cosechas vivas directo de Zamora a barras de especialidad, restaurantes de autor, tiendas orgánicas y centros de retiro.',
      footerStamp: '40% DCTO B2B · DESDE 3 KG MENSUALES',
      ctaText: 'SOLICITA ASIGNACIÓN B2B DIRECTA POR WHATSAPP',
      statusCaption:
        '🏪 *ABASTECIMIENTO DIRECTO DE ZAMORA PARA TU NEGOCIO*\nCafé de especialidad, centros de retiro y tiendas en Quito, Guayaquil, Cuenca y Vilcabamba: 40% descuento B2B desde 3 kg mensuales.\n\nResponde *B2B* para empezar.',
    },
    en: {
      eyebrow: 'DIRECT SUPPLY ACROSS ECUADOR',
      geoTag: 'QUITO · GUAYAQUIL · CUENCA · VILCABAMBA',
      headline: 'B2B PARTNERS\nNATIONWIDE.',
      body: 'We supply living Zamora harvests directly to specialty coffee bars, signature kitchens, health stores, and retreat sanctuaries.',
      footerStamp: '40% B2B DISCOUNT · FROM 3 KG MONTHLY',
      ctaText: 'REQUEST DIRECT B2B ALLOCATION ON WHATSAPP',
      statusCaption:
        '🏪 *DIRECT ZAMORA SUPPLY FOR YOUR HOSPITALITY SPACE*\nSpecialty cafés, retreats, and wellness grocers in Quito, Guayaquil, Cuenca, and Vilcabamba enjoy 40% off starting at 3 kg monthly.\n\nReply *B2B* to apply.',
    },
  },
];

export const DAILY_CAMPAIGN_PLAYBOOKS: DailyCampaignPlaybook[] = [
  {
    id: 'auto_daily',
    label: { es: '✦ Pack Mix Diario', en: '✦ Daily Mix Pack' },
    description: {
      es: 'Combinación equilibrada del día: 3 estilos editoriales distintos sobre producto, energía limpia y origen.',
      en: 'Balanced daily mix: 3 complementary editorial styles across product, clean focus, and Zamora origin.',
    },
    selection: { productIndex: 0, benefitIndex: 0, originIndex: 0 },
    styles: {
      product: 'helio_editorial',
      benefit: 'biohacker_dossier',
      origin: 'cinematic_story',
    },
  },
  {
    id: 'live_drop',
    label: { es: '🟢 Drop de Stock Hoy', en: '🟢 Live Stock Drop' },
    description: {
      es: 'Enfocado en venta directa hoy: muestra bloques con peso real, precios y dosis rápida sin complicaciones.',
      en: 'Direct sales sequence: showcases live available block weights, prices, and effortless daily dosing.',
    },
    selection: { productIndex: 6, benefitIndex: 5, originIndex: 5 },
    styles: {
      product: 'live_harvest_drop',
      benefit: 'magazine_split',
      origin: 'obsidian_monolith',
    },
  },
  {
    id: 'two_technologies',
    label: { es: '⚖️ Dos Tecnologías', en: '⚖️ Two Technologies' },
    description: {
      es: 'Educa con respeto por qué no es chocolate (180 °C vs. vacío suave), flavanoles activos y abejas meliponas.',
      en: 'Respectfully explains why it is not chocolate (180 °C vs. gentle vacuum), active flavanols, and Melipona bees.',
    },
    selection: { productIndex: 1, benefitIndex: 1, originIndex: 1 },
    styles: {
      product: 'magazine_split',
      benefit: 'biohacker_dossier',
      origin: 'cinematic_story',
    },
  },
  {
    id: 'amazonian_synergy',
    label: { es: '🌿 Sinergia Amazónica', en: '🌿 Amazonian Synergy' },
    description: {
      es: 'Destaca nuestras 4 fuerzas, especias que multiplican la absorción y las chakras de montaña (700–1,400 m).',
      en: 'Highlights our 4-force formula, absorption-boosting spices, and montane chakras (700–1,400 m).',
    },
    selection: { productIndex: 2, benefitIndex: 2, originIndex: 2 },
    styles: {
      product: 'helio_editorial',
      benefit: 'obsidian_monolith',
      origin: 'magazine_split',
    },
  },
  {
    id: 'clean_focus',
    label: { es: '⚡ Enfoque 4–6 h', en: '⚡ 4–6 h Clean Focus' },
    description: {
      es: 'Para compradores de rendimiento y bienestar: ritual de 30 s, energía sin bajón de café y envío 24–48 h.',
      en: 'For performance & wellness buyers: 30-second ritual, crash-free focus, and 24–48 h shipping.',
    },
    selection: { productIndex: 3, benefitIndex: 0, originIndex: 5 },
    styles: {
      product: 'obsidian_monolith',
      benefit: 'biohacker_dossier',
      origin: 'live_harvest_drop',
    },
  },
  {
    id: 'ritual_gastronomy',
    label: { es: '✨ Gourmet & Ceremonial', en: '✨ Gourmet & Ceremony' },
    description: {
      es: 'Los Tres Mundos en un bloque, presencia ceremonial de 40 g y trazabilidad al vacío desde Zamora.',
      en: 'Three Worlds in one monolith, 40 g ceremonial clarity, and vacuum-sealed QR traceability.',
    },
    selection: { productIndex: 4, benefitIndex: 7, originIndex: 3 },
    styles: {
      product: 'magazine_split',
      benefit: 'cinematic_story',
      origin: 'obsidian_monolith',
    },
  },
  {
    id: 'b2b_partners',
    label: { es: '🤝 Aliados B2B', en: '🤝 B2B Partners' },
    description: {
      es: 'Secuencia para cafeterías, hoteles, retiros y tiendas saludables: 40% descuento desde 3 kg mensuales.',
      en: 'Outreach sequence for cafés, retreats, and grocers: 40% partner discount from 3 kg monthly.',
    },
    selection: { productIndex: 7, benefitIndex: 6, originIndex: 7 },
    styles: {
      product: 'obsidian_monolith',
      benefit: 'helio_editorial',
      origin: 'magazine_split',
    },
  },
];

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
  { product: 'helio_editorial', benefit: 'biohacker_dossier', origin: 'cinematic_story' },
  { product: 'magazine_split', benefit: 'obsidian_monolith', origin: 'live_harvest_drop' },
  { product: 'obsidian_monolith', benefit: 'helio_editorial', origin: 'magazine_split' },
  { product: 'live_harvest_drop', benefit: 'biohacker_dossier', origin: 'obsidian_monolith' },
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

  return `${copy.statusCaption}\n\n${stockLine}\n📲 WA ${phoneDisplay} · ${storeUrl}`;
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

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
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
    sx = (sw - sWidth) / 2;
  } else {
    sHeight = sw / dstAspect;
    sy = (sh - sHeight) * focalY;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dw, dh);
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

function fitExplicitHeadlineLines(
  ctx: CanvasRenderingContext2D,
  rawHeadline: string,
  maxW: number,
  maxPx: number,
  minPx: number,
  family: string,
): { fontSize: number; lines: string[] } {
  const explicitLines = rawHeadline
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  for (let size = maxPx; size >= minPx; size -= 1) {
    ctx.font = `800 ${size}px ${family}`;
    if (explicitLines.every((line) => ctx.measureText(line).width <= maxW)) {
      return { fontSize: size, lines: explicitLines };
    }
  }
  ctx.font = `800 ${minPx}px ${family}`;
  return { fontSize: minPx, lines: explicitLines };
}

function fitSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  weight: string,
  maxPx: number,
  minPx: number,
  family: string,
): number {
  let size = maxPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) return size;
    size -= 1;
  }
  ctx.font = `${weight} ${minPx}px ${family}`;
  return minPx;
}

const STATUS_FONT_DISPLAY = '"Montserrat", "IBM Plex Sans", -apple-system, sans-serif';
const STATUS_FONT_BODY = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const STATUS_FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

async function ensureStatusFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 72px "Montserrat"'),
      document.fonts.load('700 32px "Montserrat"'),
      document.fonts.load('600 26px "Montserrat"'),
      document.fonts.load('600 34px "IBM Plex Sans"'),
      document.fonts.load('500 34px "IBM Plex Sans"'),
      document.fonts.load('700 24px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed with available fonts
  }
}

function drawCornerTicks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  len = 16,
  lineWidth = 2.5,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawSharpChipsRow(
  ctx: CanvasRenderingContext2D,
  chips: string[],
  startX: number,
  startY: number,
  maxRight: number,
  opts: {
    fill: string;
    stroke: string;
    text: string;
    radius?: number;
    chipH?: number;
    fontSize?: number;
    maxRows?: number;
  },
): number {
  const chipH = opts.chipH ?? 50;
  const radius = opts.radius ?? 4;
  const fontSize = opts.fontSize ?? 22;
  const maxRows = opts.maxRows ?? 2;
  let cx = startX;
  let cy = startY;
  let row = 1;

  ctx.font = `700 ${fontSize}px ${STATUS_FONT_DISPLAY}`;
  for (const raw of chips) {
    const label = raw.trim();
    if (!label) continue;
    const cw = Math.min(maxRight - startX, ctx.measureText(label).width + 38);
    if (cx + cw > maxRight) {
      if (row >= maxRows) break;
      row += 1;
      cx = startX;
      cy += chipH + 12;
    }
    roundedRect(ctx, cx, cy, cw, chipH, radius);
    ctx.fillStyle = opts.fill;
    ctx.fill();
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = opts.text;
    ctx.fillText(label, cx + 19, cy + Math.round(chipH * 0.67));
    cx += cw + 12;
  }
  return cy + chipH;
}

function drawSpecimenPillOnPhoto(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  maxW: number,
  text: string,
  accentColor: string,
): void {
  fitSingleLine(ctx, text, maxW - 44, '700', 23, 18, STATUS_FONT_MONO);
  const w = Math.min(maxW, ctx.measureText(text).width + 42);
  roundedRect(ctx, x, y, w, 48, 4);
  ctx.fillStyle = 'rgba(18, 16, 22, 0.90)';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(text, x + 21, y + 32);
}

function drawBottomConversionBar(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    w: number;
    h: number;
    accentStripe: string;
    ctaHighlight: string;
    ctaText: string;
    phoneDisplay: string;
    qrCanvas: HTMLCanvasElement | null;
    lang: Lang;
    surface?: 'dark' | 'frosted';
  },
): void {
  const { x, y, w, h, accentStripe, ctaHighlight, ctaText, phoneDisplay, qrCanvas, lang } = opts;

  roundedRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = opts.surface === 'frosted' ? 'rgba(18, 16, 22, 0.92)' : '#121016';
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 242, 247, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = accentStripe;
  ctx.fillRect(x, y, w, 5);

  const qrSize = qrCanvas ? Math.min(110, h - 36) : 0;
  const qrBoxW = qrCanvas ? qrSize + 18 : 0;
  const qrBoxH = qrSize + 22;
  const textMaxW = qrCanvas ? w - qrBoxW - 60 : w - 48;
  const tx = x + 24;

  ctx.fillStyle = ctaHighlight;
  fitSingleLine(ctx, ctaText, textMaxW, '700', 22, 16, STATUS_FONT_DISPLAY);
  ctx.fillText(ctaText, tx, y + h - 102);

  const contactLine = `WA ${phoneDisplay}`;
  ctx.fillStyle = '#FFFFFF';
  fitSingleLine(ctx, contactLine, textMaxW, '800', 30, 22, STATUS_FONT_MONO);
  ctx.fillText(contactLine, tx, y + h - 58);

  const domainLine = 'oropurpura.incatrailfoods.com/bloques';
  ctx.fillStyle = '#C8CBD0';
  fitSingleLine(ctx, domainLine, textMaxW, '600', 21, 16, STATUS_FONT_MONO);
  ctx.fillText(domainLine, tx, y + h - 22);

  if (qrCanvas) {
    const qx = x + w - qrBoxW - 14;
    const boxY = y + 5 + Math.round((h - 5 - qrBoxH) / 2);
    roundedRect(ctx, qx, boxY, qrBoxW, qrBoxH, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.drawImage(qrCanvas, qx + Math.round((qrBoxW - qrSize) / 2), boxY + 4, qrSize, qrSize);
    ctx.fillStyle = '#121016';
    ctx.font = `700 13px ${STATUS_FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'es' ? 'VER BLOQUES' : 'VIEW BLOCKS', qx + qrBoxW / 2, boxY + qrSize + 17);
    ctx.textAlign = 'left';
  }
}

function getHeroSpecimenText(copy: StatusCopyBlock, snap: LiveInventorySnapshot, lang: Lang): string {
  if (copy.heroStat && copy.statLabel) {
    return `${copy.heroStat} · ${copy.statLabel}`;
  }
  if (copy.geoTag) {
    return `📍 ${copy.geoTag}`;
  }
  if (snap.totalAvailableBlocks > 0) {
    return lang === 'es'
      ? `● ${snap.totalAvailableBlocks} ${snap.totalAvailableBlocks === 1 ? 'BLOQUE DISPONIBLE' : 'BLOQUES DISPONIBLES'} HOY`
      : `● ${snap.totalAvailableBlocks} ${snap.totalAvailableBlocks === 1 ? 'BLOCK AVAILABLE' : 'BLOCKS AVAILABLE'} TODAY`;
  }
  return lang === 'es' ? '● ZAMORA-CHINCHIPE · ORIGEN 5300' : '● ZAMORA-CHINCHIPE · ORIGIN 5300';
}

function getTagPillsForSlide(copy: StatusCopyBlock): string[] {
  if (copy.chips && copy.chips.length > 0) return copy.chips;
  if (copy.footerStamp) return copy.footerStamp.split('·').map((s) => s.trim()).filter(Boolean);
  if (copy.statLabel) return [copy.statLabel];
  return [];
}

/**
 * DESIGN 1: HELIO EDITORIAL (Porcelana Mineral #FAF9FC + Obisidian Rules + Pure Photo)
 */
function renderHelioEditorialLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestDark: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 54;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];

  ctx.fillStyle = '#FAF9FC';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#F4F2F7';
  ctx.fillRect(0, 0, W, 236);
  ctx.fillRect(0, H - 170, W, 170);

  // Outer architectural frame inside WhatsApp safe zone
  roundedRect(ctx, 36, 134, W - 72, H - 294, 4);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Masthead (y=152..226)
  if (crestDark) ctx.drawImage(crestDark, PAD, 152, 74, 74);
  const tx = crestDark ? PAD + 88 : PAD;

  ctx.fillStyle = '#121016';
  ctx.font = `800 38px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, 186);

  ctx.fillStyle = slide.accentHex;
  fitSingleLine(ctx, copy.eyebrow, W - PAD - tx - 220, '700', 22, 16, STATUS_FONT_DISPLAY);
  ctx.fillText(copy.eyebrow, tx, 218);

  // Top-right stock or origin stamp
  const stockTag =
    snap.totalAvailableBlocks > 0
      ? lang === 'es'
        ? `● ${snap.totalAvailableBlocks} DISP. HOY`
        : `● ${snap.totalAvailableBlocks} AVAIL. TODAY`
      : 'ORIGEN 5300';
  ctx.font = `700 20px ${STATUS_FONT_MONO}`;
  const stW = ctx.measureText(stockTag).width + 28;
  roundedRect(ctx, W - PAD - stW, 158, stW, 42, 4);
  ctx.fillStyle = snap.totalAvailableBlocks > 0 ? 'rgba(6, 95, 70, 0.11)' : '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = snap.totalAvailableBlocks > 0 ? '#065F46' : '#121016';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = snap.totalAvailableBlocks > 0 ? '#065F46' : '#121016';
  ctx.textAlign = 'center';
  ctx.fillText(stockTag, W - PAD - stW / 2, 186);
  ctx.textAlign = 'left';

  // Pure un-tinted photo centerpiece
  const photoY = 248;
  const photoH = 698;
  ctx.save();
  roundedRect(ctx, PAD, photoY, INNER_W, photoH, 4);
  ctx.clip();
  if (photo) {
    drawCover(ctx, photo, PAD, photoY, INNER_W, photoH, slide.focalY ?? 0.45);
  } else {
    ctx.fillStyle = '#E4E1EC';
    ctx.fillRect(PAD, photoY, INNER_W, photoH);
  }
  ctx.restore();

  roundedRect(ctx, PAD, photoY, INNER_W, photoH, 4);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  const specimen = getHeroSpecimenText(copy, snap, lang);
  drawSpecimenPillOnPhoto(ctx, PAD + 18, photoY + photoH - 66, INNER_W - 36, specimen, '#6EE7B7');

  // Headline + accent rule
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W - 24,
    66,
    44,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.14);
  let y = photoY + photoH + 66;

  ctx.fillStyle = slide.accentHex;
  ctx.fillRect(PAD, y - Math.round(hSize * 0.78), 7, hLines.length * hLineH - 8);

  ctx.fillStyle = '#121016';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + 24, y + idx * hLineH);
  });
  y += hLines.length * hLineH + 22;

  ctx.fillStyle = '#262230';
  ctx.font = `500 34px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * 46);
  });
  y += bodyLines.length * 46 + 26;

  const pills = getTagPillsForSlide(copy);
  if (pills.length > 0 && y < 1510) {
    drawSharpChipsRow(ctx, pills, PAD, y, W - PAD, {
      fill: '#F4F2F7',
      stroke: '#121016',
      text: '#121016',
      radius: 4,
      chipH: 48,
      fontSize: 21,
      maxRows: 2,
    });
  }

  drawBottomConversionBar(ctx, {
    x: PAD,
    y: 1582,
    w: INNER_W,
    h: 152,
    accentStripe: slide.accentHex,
    ctaHighlight: '#6EE7B7',
    ctaText: copy.ctaText || (lang === 'es' ? '↑ RESPONDE PARA RESERVAR HOY' : '↑ REPLY TO RESERVE TODAY'),
    phoneDisplay,
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 2: OBSIDIAN MONOLITH (Obsidiana #121016 - Zero Purple Text on Dark!)
 */
function renderObsidianMonolithLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestWhite: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 54;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];
  const highContrastAccent = slide.accentOnDark;

  ctx.fillStyle = '#121016';
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid box + corner ticks
  roundedRect(ctx, 36, 134, W - 72, H - 294, 4);
  ctx.strokeStyle = 'rgba(244, 242, 247, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  drawCornerTicks(ctx, 36, 134, W - 72, H - 294, highContrastAccent, 22, 3);

  // Safe top masthead
  if (crestWhite) ctx.drawImage(crestWhite, PAD, 154, 74, 74);
  const tx = crestWhite ? PAD + 88 : PAD;

  ctx.fillStyle = '#FAF9FC';
  ctx.font = `800 38px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, 188);

  ctx.fillStyle = highContrastAccent;
  fitSingleLine(ctx, copy.eyebrow, W - PAD - tx - 190, '700', 22, 16, STATUS_FONT_DISPLAY);
  ctx.fillText(copy.eyebrow, tx, 220);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#C8CBD0';
  ctx.font = `700 21px ${STATUS_FONT_MONO}`;
  ctx.fillText('ORIGEN 5300', W - PAD, 190);
  ctx.textAlign = 'left';

  // Lightbox hero photo frame
  const photoY = 250;
  const photoH = 694;
  ctx.save();
  roundedRect(ctx, PAD, photoY, INNER_W, photoH, 4);
  ctx.clip();
  if (photo) {
    drawCover(ctx, photo, PAD, photoY, INNER_W, photoH, slide.focalY ?? 0.45);
  }
  ctx.restore();

  roundedRect(ctx, PAD, photoY, INNER_W, photoH, 4);
  ctx.strokeStyle = 'rgba(244, 242, 247, 0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const specimen = getHeroSpecimenText(copy, snap, lang);
  drawSpecimenPillOnPhoto(ctx, PAD + 18, photoY + photoH - 66, INNER_W - 36, specimen, highContrastAccent);

  // High-contrast white headline & silver mineral body
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W,
    68,
    44,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.14);
  let y = photoY + photoH + 66;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * hLineH);
  });
  y += hLines.length * hLineH + 22;

  ctx.fillStyle = '#E4E1EC';
  ctx.font = `500 34px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * 46);
  });
  y += bodyLines.length * 46 + 26;

  const pills = getTagPillsForSlide(copy);
  if (pills.length > 0 && y < 1510) {
    drawSharpChipsRow(ctx, pills, PAD, y, W - PAD, {
      fill: 'rgba(244, 242, 247, 0.09)',
      stroke: 'rgba(244, 242, 247, 0.36)',
      text: '#FAF9FC',
      radius: 4,
      chipH: 48,
      fontSize: 21,
      maxRows: 2,
    });
  }

  drawBottomConversionBar(ctx, {
    x: PAD,
    y: 1582,
    w: INNER_W,
    h: 152,
    accentStripe: highContrastAccent,
    ctaHighlight: highContrastAccent,
    ctaText: copy.ctaText || (lang === 'es' ? '↑ RESPONDE PARA RESERVAR HOY' : '↑ REPLY TO RESERVE TODAY'),
    phoneDisplay,
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 3: MAGAZINE SPLIT (Tall Unobstructed Photo + Overlapping Brutalist Alabaster Sheet)
 */
function renderMagazineSplitLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestWhite: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 48;
  const copy = slide[lang];

  ctx.fillStyle = '#F4F2F7';
  ctx.fillRect(0, 0, W, H);

  // Upper full-width crisp photo (0..1085)
  const photoBottom = 1085;
  if (photo) {
    drawCover(ctx, photo, 0, 0, W, photoBottom, slide.focalY ?? 0.42);
  } else {
    ctx.fillStyle = '#121016';
    ctx.fillRect(0, 0, W, photoBottom);
  }

  // Neutral dark safe scrim ONLY behind top masthead
  const topScrim = ctx.createLinearGradient(0, 0, 0, 310);
  topScrim.addColorStop(0, 'rgba(18, 16, 22, 0.86)');
  topScrim.addColorStop(0.65, 'rgba(18, 16, 22, 0.46)');
  topScrim.addColorStop(1, 'rgba(18, 16, 22, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 310);

  if (crestWhite) ctx.drawImage(crestWhite, PAD, 148, 72, 72);
  const tx = crestWhite ? PAD + 86 : PAD;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 38px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, 184);

  ctx.fillStyle = slide.accentOnDark;
  ctx.font = `700 21px ${STATUS_FONT_MONO}`;
  ctx.fillText('ZAMORA-CHINCHIPE · ECUADOR', tx, 214);

  // Overlapping Brutalist Sheet with crisp hard shadow
  const sx = 44;
  const sy = 946;
  const sw = W - 88;
  const sh = 790;
  const sPad = sx + 32;
  const sInnerW = sw - 64;

  ctx.fillStyle = '#121016';
  roundedRect(ctx, sx + 8, sy + 8, sw, sh, 4);
  ctx.fill();

  roundedRect(ctx, sx, sy, sw, sh, 4);
  ctx.fillStyle = '#FAF9FC';
  ctx.fill();
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.fillStyle = slide.accentHex;
  ctx.fillRect(sx, sy, sw, 8);

  // Meta strip inside sheet
  ctx.fillStyle = slide.accentHex;
  fitSingleLine(ctx, copy.eyebrow, sInnerW - 220, '700', 22, 16, STATUS_FONT_DISPLAY);
  ctx.fillText(copy.eyebrow, sPad, sy + 48);

  const rightPill =
    copy.heroStat ||
    (snap.totalAvailableBlocks > 0
      ? lang === 'es'
        ? `${snap.totalAvailableBlocks} DISP. HOY`
        : `${snap.totalAvailableBlocks} AVAIL.`
      : 'ORIGEN 5300');
  ctx.font = `800 21px ${STATUS_FONT_MONO}`;
  const rpW = ctx.measureText(rightPill).width + 26;
  roundedRect(ctx, sx + sw - 32 - rpW, sy + 24, rpW, 38, 4);
  ctx.fillStyle = '#121016';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(rightPill, sx + sw - 32 - rpW / 2, sy + 50);
  ctx.textAlign = 'left';

  // Sheet Headline
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    sInnerW,
    62,
    42,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.13);
  let y = sy + 122;
  ctx.fillStyle = '#121016';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, sPad, y + idx * hLineH);
  });
  y += hLines.length * hLineH + 20;

  ctx.fillStyle = '#262230';
  ctx.font = `500 33px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, sInnerW, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, sPad, y + idx * 44);
  });
  y += bodyLines.length * 44 + 24;

  const pills = getTagPillsForSlide(copy);
  if (pills.length > 0 && y < sy + sh - 210) {
    drawSharpChipsRow(ctx, pills, sPad, y, sPad + sInnerW, {
      fill: '#F4F2F7',
      stroke: '#121016',
      text: '#121016',
      radius: 4,
      chipH: 46,
      fontSize: 20,
      maxRows: 2,
    });
  }

  drawBottomConversionBar(ctx, {
    x: sPad,
    y: sy + sh - 166,
    w: sInnerW,
    h: 142,
    accentStripe: slide.accentHex,
    ctaHighlight: '#6EE7B7',
    ctaText: copy.ctaText || (lang === 'es' ? '↑ RESPONDE CON EL # DE BLOQUE' : '↑ REPLY WITH YOUR BLOCK #'),
    phoneDisplay,
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 4: BIOHACKER DOSSIER (Swiss Porcelain Grid + Big Obsidian KPI Block + Mechanism)
 */
function renderBiohackerDossierLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestDark: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const W = 1080;
  const H = 1920;
  const GX = 42;
  const GW = W - GX * 2;
  const copy = slide[lang];

  ctx.fillStyle = '#F4F2F7';
  ctx.fillRect(0, 0, W, H);

  // Swiss Dossier Outer Grid
  roundedRect(ctx, GX, 136, GW, 1608, 4);
  ctx.fillStyle = '#FAF9FC';
  ctx.fill();
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Cell 1: Masthead
  if (crestDark) ctx.drawImage(crestDark, GX + 20, 152, 68, 68);
  const tx = crestDark ? GX + 102 : GX + 22;
  ctx.fillStyle = '#121016';
  ctx.font = `800 35px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, 184);

  ctx.fillStyle = slide.accentHex;
  fitSingleLine(ctx, copy.eyebrow, GW - 340, '700', 21, 15, STATUS_FONT_DISPLAY);
  ctx.fillText(copy.eyebrow, tx, 214);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#433E4E';
  ctx.font = `700 19px ${STATUS_FONT_MONO}`;
  ctx.fillText('SPECIMEN · 0% TUESTE', GX + GW - 22, 188);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(GX, 236);
  ctx.lineTo(GX + GW, 236);
  ctx.stroke();

  // Cell 2: Crisp Photo Specimen
  const pX = GX + 22;
  const pY = 256;
  const pW = GW - 44;
  const pH = 472;
  ctx.save();
  roundedRect(ctx, pX, pY, pW, pH, 4);
  ctx.clip();
  if (photo) {
    drawCover(ctx, photo, pX, pY, pW, pH, slide.focalY ?? 0.45);
  }
  ctx.restore();
  roundedRect(ctx, pX, pY, pW, pH, 4);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cell 3: Bold Obsidian KPI Specimen Strip
  const kpiY = pY + pH + 18;
  const kpiH = 178;
  roundedRect(ctx, pX, kpiY, pW, kpiH, 4);
  ctx.fillStyle = '#121016';
  ctx.fill();

  ctx.fillStyle = slide.accentOnDark;
  ctx.fillRect(pX, kpiY, 8, kpiH);

  const bigMetric =
    copy.heroStat ||
    (snap.totalAvailableBlocks > 0
      ? String(snap.totalAvailableBlocks)
      : '5300+');
  const metricLabel =
    copy.statLabel ||
    copy.geoTag ||
    (snap.totalAvailableBlocks > 0
      ? lang === 'es'
        ? 'BLOQUES NUMERADOS DISPONIBLES HOY'
        : 'NUMBERED BLOCKS AVAILABLE TODAY'
      : lang === 'es'
        ? 'AÑOS DE GENÉTICA NACIONAL RELICTA'
        : 'YEARS OF RELIC NACIONAL GENETICS');

  const splitX = pX + 324;
  ctx.fillStyle = '#FFFFFF';
  fitSingleLine(ctx, bigMetric, 282, '800', 76, 42, STATUS_FONT_DISPLAY);
  ctx.textAlign = 'center';
  ctx.fillText(bigMetric, pX + 166, kpiY + 114);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(244, 242, 247, 0.25)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(splitX, kpiY + 24);
  ctx.lineTo(splitX, kpiY + kpiH - 24);
  ctx.stroke();

  const rX = splitX + 26;
  const rW = pX + pW - rX - 20;
  ctx.fillStyle = slide.accentOnDark;
  ctx.font = `700 20px ${STATUS_FONT_MONO}`;
  ctx.fillText(lang === 'es' ? 'DATO CLAVE VERIFICADO' : 'VERIFIED KEY METRIC', rX, kpiY + 52);

  ctx.fillStyle = '#FAF9FC';
  ctx.font = `700 29px ${STATUS_FONT_DISPLAY}`;
  const mLines = wrapLines(ctx, metricLabel, rW, 2);
  mLines.forEach((line, idx) => {
    ctx.fillText(line, rX, kpiY + 98 + idx * 38);
  });

  // Cell 4: Mechanism Headline + Body + Chips
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    pW,
    60,
    40,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.14);
  let y = kpiY + kpiH + 68;

  ctx.fillStyle = '#121016';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, pX, y + idx * hLineH);
  });
  y += hLines.length * hLineH + 20;

  ctx.fillStyle = '#262230';
  ctx.font = `500 33px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, pW, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, pX, y + idx * 45);
  });
  y += bodyLines.length * 45 + 22;

  const pills = getTagPillsForSlide(copy);
  if (pills.length > 0 && y < 1510) {
    drawSharpChipsRow(ctx, pills, pX, y, pX + pW, {
      fill: '#F4F2F7',
      stroke: '#121016',
      text: '#121016',
      radius: 4,
      chipH: 46,
      fontSize: 20,
      maxRows: 2,
    });
  }

  drawBottomConversionBar(ctx, {
    x: pX,
    y: 1574,
    w: pW,
    h: 150,
    accentStripe: slide.accentHex,
    ctaHighlight: '#6EE7B7',
    ctaText: copy.ctaText || (lang === 'es' ? '↑ PIDE TU BLOQUE HOY POR WHATSAPP' : '↑ RESERVE YOUR BLOCK ON WHATSAPP'),
    phoneDisplay,
    qrCanvas,
    lang,
  });
}

/**
 * DESIGN 5: CINEMATIC STORY (Full-Bleed 9:16 + Neutral Obsidian Scrims - Zero Purple Tint!)
 */
function renderCinematicStoryLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestWhite: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 54;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];
  const accent = slide.accentOnDark;

  if (photo) {
    drawCover(ctx, photo, 0, 0, W, H, slide.focalY ?? 0.42);
  } else {
    ctx.fillStyle = '#121016';
    ctx.fillRect(0, 0, W, H);
  }

  // Neutral dark obsidian scrims ONLY at top safe bar and bottom text zone
  const topScrim = ctx.createLinearGradient(0, 0, 0, 340);
  topScrim.addColorStop(0, 'rgba(18, 16, 22, 0.90)');
  topScrim.addColorStop(0.65, 'rgba(18, 16, 22, 0.45)');
  topScrim.addColorStop(1, 'rgba(18, 16, 22, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 340);

  const botScrim = ctx.createLinearGradient(0, H * 0.42, 0, H);
  botScrim.addColorStop(0, 'rgba(18, 16, 22, 0)');
  botScrim.addColorStop(0.28, 'rgba(18, 16, 22, 0.68)');
  botScrim.addColorStop(0.54, 'rgba(18, 16, 22, 0.92)');
  botScrim.addColorStop(1, 'rgba(18, 16, 22, 0.97)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, H * 0.42, W, H * 0.58);

  if (crestWhite) ctx.drawImage(crestWhite, PAD, 148, 76, 76);
  const tx = crestWhite ? PAD + 90 : PAD;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 40px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, 184);

  ctx.fillStyle = accent;
  fitSingleLine(ctx, copy.eyebrow, W - PAD - tx - 170, '700', 22, 16, STATUS_FONT_DISPLAY);
  ctx.fillText(copy.eyebrow, tx, 218);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#E4E1EC';
  ctx.font = `700 20px ${STATUS_FONT_MONO}`;
  ctx.fillText('ORIGEN 5300', W - PAD, 188);
  ctx.textAlign = 'left';
  ctx.restore();

  // Floating Specimen / Geo / Stat Pill
  let y = 1018;
  const specimen = getHeroSpecimenText(copy, snap, lang);
  drawSpecimenPillOnPhoto(ctx, PAD, y - 54, INNER_W, specimen, accent);

  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W,
    72,
    46,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.13);
  y += 66;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * hLineH);
  });
  ctx.restore();
  y += hLines.length * hLineH + 24;

  ctx.fillStyle = '#F4F2F7';
  ctx.font = `500 36px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * 49);
  });
  y += bodyLines.length * 49 + 24;

  const pills = getTagPillsForSlide(copy);
  if (pills.length > 0 && y < 1510) {
    drawSharpChipsRow(ctx, pills, PAD, y, W - PAD, {
      fill: 'rgba(18, 16, 22, 0.78)',
      stroke: 'rgba(244, 242, 247, 0.44)',
      text: '#FFFFFF',
      radius: 4,
      chipH: 48,
      fontSize: 21,
      maxRows: 2,
    });
  }

  drawBottomConversionBar(ctx, {
    x: PAD,
    y: 1582,
    w: INNER_W,
    h: 152,
    accentStripe: accent,
    ctaHighlight: accent,
    ctaText: copy.ctaText || (lang === 'es' ? '↑ ESCRÍBENOS PARA VER BLOQUES HOY' : '↑ MESSAGE US FOR TODAY\'S BLOCKS'),
    phoneDisplay,
    qrCanvas,
    lang,
    surface: 'frosted',
  });
}

/**
 * DESIGN 6: LIVE HARVEST DROP (Direct Conversion Card with Live Block Weights & Prices - ZERO $/kg!)
 */
function renderLiveHarvestDropLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestDark: HTMLImageElement | null,
  qrCanvas: HTMLCanvasElement | null,
  lang: Lang,
  phoneDisplay: string,
  snap: LiveInventorySnapshot,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 50;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];
  const lot = snap.featuredLot;
  const cat = snap.featuredCategory;
  const isEs = lang === 'es';

  ctx.fillStyle = '#FAF9FC';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#F4F2F7';
  ctx.fillRect(0, 134, W, 108);

  const catColor = cat?.accent || slide.accentHex;
  ctx.fillStyle = catColor;
  ctx.fillRect(36, 134, W - 72, 8);

  roundedRect(ctx, 36, 134, W - 72, H - 294, 4);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Header
  if (crestDark) ctx.drawImage(crestDark, PAD, 156, 70, 70);
  const tx = crestDark ? PAD + 84 : PAD;
  ctx.fillStyle = '#121016';
  ctx.font = `800 36px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, 190);

  ctx.fillStyle = catColor;
  ctx.font = `700 20px ${STATUS_FONT_MONO}`;
  ctx.fillText(
    snap.totalAvailableBlocks > 0
      ? isEs
        ? `● STOCK EN VIVO · ${snap.totalAvailableBlocks} BLOQUES HOY`
        : `● LIVE STOCK · ${snap.totalAvailableBlocks} BLOCKS TODAY`
      : isEs
        ? '● LISTA PRIORITARIA DE COSECHA'
        : '● PRIORITY HARVEST WAITLIST',
    tx,
    220,
  );

  // Featured Lot Photo Banner (y=252..690)
  const heroY = 252;
  const heroH = 448;
  ctx.save();
  roundedRect(ctx, PAD, heroY, INNER_W, heroH, 4);
  ctx.clip();
  if (photo) {
    drawCover(ctx, photo, PAD, heroY, INNER_W, heroH, slide.focalY ?? 0.45);
  }
  const botScrim = ctx.createLinearGradient(0, heroY + heroH * 0.42, 0, heroY + heroH);
  botScrim.addColorStop(0, 'rgba(18, 16, 22, 0)');
  botScrim.addColorStop(1, 'rgba(18, 16, 22, 0.92)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(PAD, heroY + heroH * 0.42, INNER_W, heroH * 0.58);

  if (cat && lot) {
    const ribbon = `${cat.stars} ${cat.name[lang].toUpperCase()}`;
    ctx.font = `800 21px ${STATUS_FONT_DISPLAY}`;
    const rw = Math.min(INNER_W - 220, ctx.measureText(ribbon).width + 32);
    roundedRect(ctx, PAD + 20, heroY + 20, rw, 44, 4);
    ctx.fillStyle = cat.accent;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(ribbon, PAD + 36, heroY + 49);

    ctx.font = `700 23px ${STATUS_FONT_MONO}`;
    const idW = ctx.measureText(lot.lotId).width + 32;
    roundedRect(ctx, PAD + INNER_W - 20 - idW, heroY + 20, idW, 44, 4);
    ctx.fillStyle = '#121016';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(lot.lotId, PAD + INNER_W - 20 - idW / 2, heroY + 49);
    ctx.textAlign = 'left';

    const lotTitle = lot.title[lang] || lot.title.es;
    ctx.fillStyle = '#FFFFFF';
    fitSingleLine(ctx, lotTitle, INNER_W - 44, '800', 34, 24, STATUS_FONT_DISPLAY);
    ctx.fillText(lotTitle, PAD + 22, heroY + heroH - 54);

    const sub = `${lot.altitude} · ${
      typeof lot.harvestDate === 'string'
        ? lot.harvestDate
        : lot.harvestDate[lang] || lot.harvestDate.es
    }`;
    ctx.fillStyle = '#E4E1EC';
    fitSingleLine(ctx, sub, INNER_W - 44, '600', 22, 17, STATUS_FONT_BODY);
    ctx.fillText(sub, PAD + 22, heroY + heroH - 20);
  }
  ctx.restore();

  roundedRect(ctx, PAD, heroY, INNER_W, heroH, 4);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Slide Hook + Value Proposition (NO $/kg!)
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W,
    54,
    38,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.12);
  let y = heroY + heroH + 54;
  ctx.fillStyle = '#121016';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * hLineH);
  });
  y += hLines.length * hLineH + 14;

  // Value strip pill (Starting price + per-cup value + Edition count — ZERO $/kg)
  const editionTotal = lot ? lot.blocks.length : 0;
  const valueStripText = [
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
    editionTotal > 0
      ? isEs
        ? `TIRAJE: ${editionTotal} BLOQUES`
        : `${editionTotal}-BLOCK EDITION`
      : null,
  ]
    .filter(Boolean)
    .join('  ·  ');

  if (valueStripText) {
    roundedRect(ctx, PAD, y, INNER_W, 50, 4);
    ctx.fillStyle = '#F4F2F7';
    ctx.fill();
    ctx.strokeStyle = catColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#121016';
    fitSingleLine(ctx, valueStripText, INNER_W - 36, '700', 22, 16, STATUS_FONT_MONO);
    ctx.textAlign = 'center';
    ctx.fillText(valueStripText, W / 2, y + 32);
    ctx.textAlign = 'left';
    y += 72;
  } else {
    y += 16;
  }

  // Live Available Blocks List (max 3 crisp rows fitting cleanly above y=1565)
  const rowsAreaBottom = 1564;
  const availBlocks = snap.topAvailableBlocks;

  if (availBlocks.length > 0 && lot) {
    const maxRows = Math.min(availBlocks.length, y > 960 ? 3 : 3);
    const availH = rowsAreaBottom - y - 34;
    const gap = 14;
    const rowH = Math.min(132, Math.floor((availH - gap * (maxRows - 1)) / maxRows));

    availBlocks.slice(0, maxRows).forEach((blk, idx) => {
      const ry = y + idx * (rowH + gap);
      const isStarter = idx === 0;
      roundedRect(ctx, PAD, ry, INNER_W, rowH, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isStarter ? catColor : '#121016';
      ctx.lineWidth = isStarter ? 2.6 : 1.8;
      ctx.stroke();

      ctx.fillStyle = catColor;
      ctx.fillRect(PAD, ry, 10, rowH);

      // Block ID dark pill
      const idW = 148;
      const idH = 48;
      const idX = PAD + 26;
      const idY = ry + Math.round((rowH - idH) / 2);
      roundedRect(ctx, idX, idY, idW, idH, 4);
      ctx.fillStyle = '#121016';
      ctx.fill();
      ctx.fillStyle = '#FAF9FC';
      ctx.font = `700 28px ${STATUS_FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(blk.blockId, idX + idW / 2, idY + 34);
      ctx.textAlign = 'left';

      const midY = ry + Math.round(rowH / 2);
      const infoX = idX + idW + 24;
      ctx.fillStyle = '#121016';
      ctx.font = `800 42px ${STATUS_FONT_DISPLAY}`;
      ctx.fillText(`${blk.weight_g} g`, infoX, midY + 2);

      ctx.fillStyle = '#433E4E';
      ctx.font = `600 23px ${STATUS_FONT_BODY}`;
      const starterNote = isStarter ? (isEs ? ' · ★ Ideal para empezar' : ' · ★ Starter pick') : '';
      ctx.fillText(
        `~${blk.cups} ${isEs ? 'tazas de 20 g' : 'cups (20 g)'}${starterNote}`,
        infoX,
        midY + 34,
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = catColor;
      ctx.font = `800 46px ${STATUS_FONT_DISPLAY}`;
      ctx.fillText(blk.priceFormatted, W - PAD - 22, midY + 8);
      ctx.fillStyle = '#433E4E';
      ctx.font = `700 18px ${STATUS_FONT_MONO}`;
      ctx.fillText('USD', W - PAD - 22, midY + 34);
      ctx.textAlign = 'left';
    });

    const totalAvailInFeatured = lot.blocks.filter((b) => b.status === 'disponible').length;
    if (totalAvailInFeatured > maxRows) {
      ctx.fillStyle = '#433E4E';
      ctx.font = `600 22px ${STATUS_FONT_MONO}`;
      ctx.textAlign = 'center';
      const extra = totalAvailInFeatured - maxRows;
      ctx.fillText(
        isEs
          ? `+ ${extra} ${extra === 1 ? 'bloque más disponible' : 'bloques más disponibles'} en tienda`
          : `+ ${extra} more ${extra === 1 ? 'block' : 'blocks'} available in shop`,
        W / 2,
        y + maxRows * (rowH + gap) + 18,
      );
      ctx.textAlign = 'left';
    }
  } else {
    roundedRect(ctx, PAD, y, INNER_W, Math.max(220, rowsAreaBottom - y - 18), 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#121016';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#3B0764';
    ctx.font = `800 34px ${STATUS_FONT_DISPLAY}`;
    ctx.fillText(
      isEs ? 'COSECHA EN PREPARACIÓN EN ZAMORA' : 'NEXT HARVEST PRESSING IN ZAMORA',
      W / 2,
      y + 110,
    );
    ctx.fillStyle = '#433E4E';
    ctx.font = `500 28px ${STATUS_FONT_BODY}`;
    const waitLines = wrapLines(ctx, copy.body, INNER_W - 80, 3);
    waitLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, y + 165 + idx * 40);
    });
    ctx.textAlign = 'left';
  }

  drawBottomConversionBar(ctx, {
    x: PAD,
    y: 1582,
    w: INNER_W,
    h: 152,
    accentStripe: catColor,
    ctaHighlight: '#6EE7B7',
    ctaText: isEs
      ? '↑ RESPONDE CON EL # DE BLOQUE PARA RESERVAR HOY'
      : '↑ REPLY WITH THE BLOCK # TO RESERVE TODAY',
    phoneDisplay,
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

  const style: StatusDesignStyle = opts.style ?? 'helio_editorial';
  const snap = resolveLiveInventorySnapshot(lots, config, opts.featuredLotId);
  const phoneDisplay = formatWaDisplay(config.whatsappPhone);

  const lotFallbackImg =
    style === 'live_harvest_drop' && snap.featuredLot
      ? resolveLotImageUrl(snap.featuredLot, config)
      : slide.image;
  const primaryImage = opts.customImageUrl?.trim() || lotFallbackImg;

  let qrCanvas: HTMLCanvasElement | null = null;
  if (opts.includeQr !== false) {
    const storeUrl = snap.featuredLot
      ? `https://oropurpura.incatrailfoods.com/bloques?lote=${encodeURIComponent(snap.featuredLot.lotId)}`
      : 'https://oropurpura.incatrailfoods.com/bloques';
    qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, storeUrl, {
      width: 116,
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

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  switch (style) {
    case 'obsidian_monolith':
      renderObsidianMonolithLayout(ctx, slide, photo, crestWhite, qrCanvas, lang, phoneDisplay, snap);
      break;
    case 'magazine_split':
      renderMagazineSplitLayout(ctx, slide, photo, crestWhite, qrCanvas, lang, phoneDisplay, snap);
      break;
    case 'biohacker_dossier':
      renderBiohackerDossierLayout(ctx, slide, photo, crestDark, qrCanvas, lang, phoneDisplay, snap);
      break;
    case 'cinematic_story':
      renderCinematicStoryLayout(ctx, slide, photo, crestWhite, qrCanvas, lang, phoneDisplay, snap);
      break;
    case 'live_harvest_drop':
      renderLiveHarvestDropLayout(ctx, slide, photo, crestDark, qrCanvas, lang, phoneDisplay, snap);
      break;
    case 'helio_editorial':
    default:
      renderHelioEditorialLayout(ctx, slide, photo, crestDark, qrCanvas, lang, phoneDisplay, snap);
      break;
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png'),
  );
  if (!blob) {
    throw new Error('No se pudo exportar la imagen de estado PNG.');
  }

  const pillarLabelMap: Record<StatusPillar, { es: string; en: string; num: string }> = {
    product: { es: '01 · Producto y Marca', en: '01 · Product & Brand', num: '1' },
    benefit: { es: '02 · Beneficios y Ciencia', en: '02 · Benefits & Science', num: '2' },
    origin: { es: '03 · Zamora y Origen', en: '03 · Zamora & Origin', num: '3' },
  };
  const meta = pillarLabelMap[slide.pillar];
  const dateTag = new Date().toISOString().slice(0, 10);

  return {
    pillar: slide.pillar,
    slideId: slide.id,
    style,
    pillarLabel: meta[lang],
    title: slide[lang].headline.replace(/\n/g, ' '),
    caption: buildSlideWhatsAppCaption(slide, config, lots, lang, opts.featuredLotId),
    imageUsed: primaryImage,
    blob,
    dataUrl: canvas.toDataURL('image/png'),
    filename: `oro-purpura-estado-${meta.num}-${slide.id}-${style}-${dateTag}-${lang}.png`,
    width: W,
    height: H,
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
