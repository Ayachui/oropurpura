import type { InventoryConfig, InventoryLot, Lang } from '../types/inventory';
import { resolveActiveWhatsAppPhone } from './whatsapp';

export type StatusPillar = 'product' | 'benefit' | 'origin';

export interface DailyStatusSelection {
  productIndex: number;
  benefitIndex: number;
  originIndex: number;
}

export interface DailyStatusRenderResult {
  pillar: StatusPillar;
  slideId: string;
  pillarLabel: string;
  title: string;
  blob: Blob;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

interface StatusSlideBlueprint {
  id: string;
  pillar: StatusPillar;
  image: string;
  palette: {
    bgStart: string;
    bgMid: string;
    bgEnd: string;
    accent: string;
    glow: string;
    badgeBg: string;
    badgeText: string;
  };
  es: {
    eyebrow: string;
    headline: string;
    body: string;
    heroStat?: string;
    statLabel?: string;
    geoTag?: string;
    footerStamp?: string;
    chips?: string[];
  };
  en: {
    eyebrow: string;
    headline: string;
    body: string;
    heroStat?: string;
    statLabel?: string;
    geoTag?: string;
    footerStamp?: string;
    chips?: string[];
  };
}

export const PRODUCT_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'product-living',
    pillar: 'product',
    image: '/images/helio-v2/hero-oro-purpura-full.jpg',
    palette: {
      bgStart: '#190B28',
      bgMid: '#3B0764',
      bgEnd: '#6B4E71',
      accent: '#E9D5FF',
      glow: 'rgba(196, 181, 253, 0.30)',
      badgeBg: 'rgba(244, 242, 247, 0.16)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'ORO PÚRPURA • CACAO VIVO',
      headline: 'NO ES CHOCOLATE.\nES CACAO VIVO.',
      body: 'Sin fermentar ni tostar. Conserva el color ciruela-púrpura natural y toda la fuerza del grano pelado.',
      chips: ['0% FERMENTACIÓN', '0% TUESTE', 'SIN CASCARILLA'],
    },
    en: {
      eyebrow: 'ORO PÚRPURA • LIVING CACAO',
      headline: 'NOT CHOCOLATE.\nLIVING CACAO.',
      body: 'Never fermented or roasted. Preserves its natural dusty plum-purple pigment and full peeled-bean vitality.',
      chips: ['0% FERMENTATION', '0% ROAST', 'HULL-FREE'],
    },
  },
  {
    id: 'product-contrast',
    pillar: 'product',
    image: '/images/helio-v2/glassy-fracture.jpg',
    palette: {
      bgStart: '#181424',
      bgMid: '#3B0764',
      bgEnd: '#524D5C',
      accent: '#DDD6FE',
      glow: 'rgba(167, 139, 250, 0.28)',
      badgeBg: 'rgba(244, 242, 247, 0.16)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'EL GRAN CONTRASTE',
      headline: '¿POR QUÉ PÚRPURA\nY NO MARRÓN?',
      body: 'En el árbol el cacao es púrpura. El tueste chocolatero (en industria hasta 180 °C) lo vuelve marrón. Nuestra tecnología preserva su bioquímica viva.',
      chips: ['ANTOCIANINAS VIVAS', 'ESTABILIZACIÓN AL VACÍO'],
    },
    en: {
      eyebrow: 'THE GREAT CONTRAST',
      headline: 'WHY PURPLE\nAND NOT BROWN?',
      body: 'Fresh cacao on the tree is purple. Chocolate roasting (up to 180 °C industrially) turns it brown. Our technology preserves its living chemistry.',
      chips: ['LIVING ANTHOCYANINS', 'VACUUM STABILIZED'],
    },
  },
  {
    id: 'product-ritual',
    pillar: 'product',
    image: '/images/helio-v2/ritual-chunks-cup.jpg',
    palette: {
      bgStart: '#180B33',
      bgMid: '#4A2545',
      bgEnd: '#065F46',
      accent: '#A7F3D0',
      glow: 'rgba(167, 139, 250, 0.28)',
      badgeBg: 'rgba(244, 242, 247, 0.16)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'RITUAL EN 30 SEGUNDOS',
      headline: 'PARTE, BATE\nY DISFRUTA.',
      body: 'Dos cucharadas (20 g) en agua caliente a 72–75 °C sin hervir. Emulsión ciruela aterciopelada sin acidez.',
      chips: ['20 g = 1 TAZA', '72–75 °C', '30 SEGUNDOS'],
    },
    en: {
      eyebrow: '30-SECOND DAILY RITUAL',
      headline: 'BREAK, WHISK\nAND SAVOR.',
      body: 'Two tablespoons (20 g) in hot water at 72–75 °C (never boiling). Velvety plum-mauve emulsion, zero acidity.',
      chips: ['20 g = 1 CUP', '72–75 °C', '30 SECONDS'],
    },
  },
  {
    id: 'product-blocks',
    pillar: 'product',
    image: '/images/helio-v2/bg-b2b.jpg',
    palette: {
      bgStart: '#121016',
      bgMid: '#3B0764',
      bgEnd: '#475569',
      accent: '#E9D5FF',
      glow: 'rgba(192, 132, 252, 0.26)',
      badgeBg: 'rgba(244, 242, 247, 0.16)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'MICRO-LOTES ARTESANALES',
      headline: 'BLOQUES ÚNICOS.\nPESO REAL.',
      body: 'Cada monolito se parte a mano, se sella al vacío y lleva su peso exacto con QR de trazabilidad.',
      chips: ['PESO REAL', 'SELLADO AL VACÍO', 'QR TRAZABLE'],
    },
    en: {
      eyebrow: 'ARTISANAL MICRO-LOTS',
      headline: 'UNIQUE BLOCKS.\nEXACT WEIGHT.',
      body: 'Every monolith is hand-cut, vacuum-sealed, and labeled with its exact gram weight and QR passport.',
      chips: ['EXACT WEIGHT', 'VACUUM SEALED', 'QR TRACEABLE'],
    },
  },
];

export const BENEFIT_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'benefit-focus',
    pillar: 'benefit',
    image: '/images/helio-v2/ruby-lavender-elixir.jpg',
    palette: {
      bgStart: '#1B0E2E',
      bgMid: '#4A2545',
      bgEnd: '#6B4E71',
      accent: '#E9D5FF',
      glow: 'rgba(196, 181, 253, 0.34)',
      badgeBg: 'rgba(244, 242, 247, 0.18)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'BENEFICIOS • TEOBROMINA NATIVA',
      heroStat: '4–6 h',
      statLabel: 'DE ENFOQUE LIMPIO',
      headline: 'ENERGÍA ESTABLE,\nSIN BAJÓN DE CAFÉ.',
      body: 'Mejora el flujo cerebral y la claridad mental durante horas, sin nerviosismo ni taquicardia.',
    },
    en: {
      eyebrow: 'BENEFITS • NATIVE THEOBROMINE',
      heroStat: '4–6 h',
      statLabel: 'OF CLEAN FOCUS',
      headline: 'STEADY ENERGY,\nNO COFFEE CRASH.',
      body: 'Boosts cerebral blood flow and calm concentration for hours without jitters or spikes.',
    },
  },
  {
    id: 'benefit-antioxidants',
    pillar: 'benefit',
    image: '/images/helio-v2/lot-napurak-clasico.jpg',
    palette: {
      bgStart: '#181424',
      bgMid: '#3B0764',
      bgEnd: '#5B4B72',
      accent: '#DDD6FE',
      glow: 'rgba(167, 139, 250, 0.32)',
      badgeBg: 'rgba(244, 242, 247, 0.18)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'BENEFICIOS • POTENCIA CELULAR',
      heroStat: '10×',
      statLabel: 'MÁS ANTIOXIDANTES',
      headline: 'POLIFENOLES VIVOS\nEN CADA TAZA.',
      body: 'Conserva hasta 19.5 mg/g de epicatequina activa frente al 1–4 mg/g del cacao fermentado y tostado.',
    },
    en: {
      eyebrow: 'BENEFITS • CELLULAR POTENCY',
      heroStat: '10×',
      statLabel: 'MORE ANTIOXIDANTS',
      headline: 'LIVING POLYPHENOLS\nIN EVERY CUP.',
      body: 'Retains up to 19.5 mg/g of active epicatechin compared to 1–4 mg/g in fermented, roasted cacao.',
    },
  },
  {
    id: 'benefit-circulation',
    pillar: 'benefit',
    image: '/images/helio-v2/lot-bayanes-seleccion.jpg',
    palette: {
      bgStart: '#141B24',
      bgMid: '#3B0764',
      bgEnd: '#0F766E',
      accent: '#A7F3D0',
      glow: 'rgba(110, 231, 183, 0.28)',
      badgeBg: 'rgba(244, 242, 247, 0.18)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'BENEFICIOS • ÓXIDO NÍTRICO',
      heroStat: '15 min',
      statLabel: 'CALOR VITAL ACTIVO',
      headline: 'CORAZÓN FUERTE\nY CIRCULACIÓN.',
      body: 'Dilata de forma natural los vasos sanguíneos, oxigena tu cuerpo y despierta una energía cálida.',
    },
    en: {
      eyebrow: 'BENEFITS • NITRIC OXIDE',
      heroStat: '15 min',
      statLabel: 'ACTIVE VITAL WARMTH',
      headline: 'HEART HEALTH\n& CIRCULATION.',
      body: 'Naturally dilates blood vessels, boosts oxygenation, and sparks clean warmth within minutes.',
    },
  },
  {
    id: 'benefit-mood',
    pillar: 'benefit',
    image: '/images/helio-v2/bg-beneficios.jpg',
    palette: {
      bgStart: '#1E1430',
      bgMid: '#5B3A6E',
      bgEnd: '#0D9488',
      accent: '#E9D5FF',
      glow: 'rgba(196, 181, 253, 0.30)',
      badgeBg: 'rgba(244, 242, 247, 0.18)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'BENEFICIOS • ANANDAMIDA + MAGNESIO',
      heroStat: '100%',
      statLabel: 'BIENESTAR NATURAL',
      headline: 'ÁNIMO ELEVADO\nY CALMA MENTAL.',
      body: 'Activa las moléculas naturales del bienestar y nutre tu sistema nervioso con magnesio vivo.',
    },
    en: {
      eyebrow: 'BENEFITS • ANANDAMIDE + MAGNESIUM',
      heroStat: '100%',
      statLabel: 'NATURAL WELLBEING',
      headline: 'UPLIFTED MOOD\n& CALM CLARITY.',
      body: 'Activates natural bliss molecules while nourishing your nervous system with living magnesium.',
    },
  },
];

export const ORIGIN_SLIDES: StatusSlideBlueprint[] = [
  {
    id: 'origin-zamora',
    pillar: 'origin',
    image: '/images/helio-v2/zamora-origin.jpg',
    palette: {
      bgStart: '#022C22',
      bgMid: '#065F46',
      bgEnd: '#334155',
      accent: '#A7F3D0',
      glow: 'rgba(110, 231, 183, 0.28)',
      badgeBg: 'rgba(6, 95, 70, 0.72)',
      badgeText: '#ECFDF5',
    },
    es: {
      eyebrow: 'ZAMORA-CHINCHIPE • ECUADOR',
      geoTag: "04°04'S · 78°57'W · 700–1,400 m s.n.m.",
      headline: 'LA CUNA MUNDIAL\nDEL CACAO.',
      body: 'Hace 5,300 años nació en Zamora-Chinchipe el primer cacao del planeta. Hoy lo preservamos vivo en su tierra.',
      footerStamp: 'SANTA ANA–LA FLORIDA • ORIGEN 5300',
    },
    en: {
      eyebrow: 'ZAMORA-CHINCHIPE • ECUADOR',
      geoTag: "04°04'S · 78°57'W · 700–1,400 m",
      headline: 'THE BIRTHPLACE\nOF CACAO.',
      body: '5,300 years ago humanity first cultivated cacao here in Zamora-Chinchipe. Today we preserve it alive.',
      footerStamp: 'SANTA ANA–LA FLORIDA • ORIGIN 5300',
    },
  },
  {
    id: 'origin-ecuador',
    pillar: 'origin',
    image: '/images/helio-v2/lot-bayanes-seleccion.jpg',
    palette: {
      bgStart: '#042F2E',
      bgMid: '#0F766E',
      bgEnd: '#4C1D95',
      accent: '#A7F3D0',
      glow: 'rgba(52, 211, 153, 0.28)',
      badgeBg: 'rgba(4, 47, 46, 0.76)',
      badgeText: '#ECFDF5',
    },
    es: {
      eyebrow: 'DESDE ZAMORA A TODO EL PAÍS',
      geoTag: '24 PROVINCIAS · SERVIENTREGA 24–48 H',
      headline: 'CACAO VIVO EN\nTODO EL ECUADOR.',
      body: 'Quito, Guayaquil, Cuenca, Vilcabamba y cada rincón del país. Escríbenos hoy y reserva tu bloque.',
      footerStamp: 'ENVÍOS SERVIENTREGA • RESERVA DIRECTA',
    },
    en: {
      eyebrow: 'FROM ZAMORA NATIONWIDE',
      geoTag: '24 PROVINCES · SERVIENTREGA 24–48 H',
      headline: 'LIVING CACAO ACROSS\nALL OF ECUADOR.',
      body: 'Quito, Guayaquil, Cuenca, Vilcabamba and nationwide delivery. Message us to reserve your block.',
      footerStamp: 'SERVIENTREGA SHIPPING • DIRECT ORDER',
    },
  },
  {
    id: 'origin-passport',
    pillar: 'origin',
    image: '/images/helio-v2/apothecary-packaging.jpg',
    palette: {
      bgStart: '#121016',
      bgMid: '#3B0764',
      bgEnd: '#065F46',
      accent: '#E9D5FF',
      glow: 'rgba(168, 85, 247, 0.30)',
      badgeBg: 'rgba(18, 16, 22, 0.76)',
      badgeText: '#F4F2F7',
    },
    es: {
      eyebrow: 'DEL BOSQUE A TU TAZA',
      geoTag: 'ZAMORA • INCA TRAIL FOODS',
      headline: 'CADA BLOQUE TIENE\nSU PASAPORTE.',
      body: 'Escanea el QR de tu bolsa sellada al vacío y verifica el origen, la cosecha y el lote exacto.',
      footerStamp: 'EMPAQUE AL VACÍO • QR TRAZABILIDAD',
    },
    en: {
      eyebrow: 'FROM FOREST TO CUP',
      geoTag: 'ZAMORA • INCA TRAIL FOODS',
      headline: 'EVERY BLOCK CARRIES\nITS OWN PASSPORT.',
      body: 'Scan the QR on your vacuum-sealed pouch to verify the exact community, harvest, and batch.',
      footerStamp: 'VACUUM SEALED • VERIFIED QR TRACE',
    },
  },
  {
    id: 'origin-shuar',
    pillar: 'origin',
    image: '/images/helio-v2/zamora-origin.jpg',
    palette: {
      bgStart: '#052E16',
      bgMid: '#0F766E',
      bgEnd: '#475569',
      accent: '#BBF7D0',
      glow: 'rgba(16, 185, 129, 0.30)',
      badgeBg: 'rgba(5, 46, 22, 0.72)',
      badgeText: '#DCFCE7',
    },
    es: {
      eyebrow: 'CHAKRAS DE ZAMORA • BOSQUE INTACTO',
      geoTag: 'ZAMORA-CHINCHIPE · 700–1,400 m',
      headline: 'COSECHA DIRECTA\nBAJO DOSEL VIVO.',
      body: 'Cosechado a mano bajo dosel de bosque nativo en chakras de Zamora bajo Direct Trade, 0% agroquímicos.',
      footerStamp: 'BOSQUE INTACTO • DIRECT TRADE',
    },
    en: {
      eyebrow: 'ZAMORA CHAKRAS • INTACT FOREST',
      geoTag: 'ZAMORA-CHINCHIPE · 700–1,400 m',
      headline: 'DIRECT HARVEST\nUNDER LIVING CANOPY.',
      body: 'Hand-harvested under native forest canopy in Zamora chakras under Direct Trade, zero agrochemicals.',
      footerStamp: 'INTACT FOREST • DIRECT TRADE',
    },
  },
];

export function getDefaultDailySelection(date = new Date()): DailyStatusSelection {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86_400_000,
  );
  const idx = dayOfYear % PRODUCT_SLIDES.length;
  return {
    productIndex: idx,
    benefitIndex: idx,
    originIndex: idx,
  };
}

export function getNextDailySelection(prev: DailyStatusSelection): DailyStatusSelection {
  return {
    productIndex: (prev.productIndex + 1) % PRODUCT_SLIDES.length,
    benefitIndex: (prev.benefitIndex + 1) % BENEFIT_SLIDES.length,
    originIndex: (prev.originIndex + 1) % ORIGIN_SLIDES.length,
  };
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
    const isExternal =
      /^https?:\/\//i.test(url) &&
      typeof window !== 'undefined' &&
      !url.startsWith(window.location.origin);

    if (!isExternal || url.startsWith('data:')) {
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
  focalY = 0.5,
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

function formatWaDisplay(rawPhone?: string): string {
  const d = resolveActiveWhatsAppPhone(rawPhone);
  if (d.startsWith('593') && d.length === 12) {
    return `+593 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  }
  return d ? `+${d}` : '+593 98 985 7135';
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

function drawTopBrandSafeHeader(
  ctx: CanvasRenderingContext2D,
  crestImg: HTMLImageElement | null,
  eyebrow: string,
  accentColor: string,
  W: number,
  PAD: number,
): void {
  // Respect WhatsApp Status top overlay (~145px safe top margin)
  const y = 146;
  if (crestImg) {
    ctx.drawImage(crestImg, PAD, y, 80, 80);
  }
  const tx = crestImg ? PAD + 94 : PAD;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 42px ${STATUS_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', tx, y + 38);

  ctx.fillStyle = accentColor;
  fitSingleLine(ctx, eyebrow, W - PAD - tx - 190, '700', 25, 19, STATUS_FONT_DISPLAY);
  ctx.fillText(eyebrow, tx, y + 72);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
  ctx.font = `700 23px ${STATUS_FONT_MONO}`;
  ctx.fillText('ORIGEN 5300', W - PAD, y + 40);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawBottomSafeFooter(
  ctx: CanvasRenderingContext2D,
  phoneDisplay: string,
  ctaText: string,
  accentColor: string,
  W: number,
  H: number,
  PAD: number,
): void {
  // Respect WhatsApp Status bottom Reply bar (~165px safe bottom margin)
  const INNER_W = W - PAD * 2;
  const barY = H - 194;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, barY - 30);
  ctx.lineTo(W - PAD, barY - 30);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  fitSingleLine(ctx, ctaText, INNER_W, '700', 26, 20, STATUS_FONT_DISPLAY);
  ctx.fillText(ctaText, PAD, barY + 8);

  const contactLine = `WA ${phoneDisplay} · oropurpura.incatrailfoods.com`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  fitSingleLine(ctx, contactLine, INNER_W, '700', 26, 20, STATUS_FONT_MONO);
  ctx.fillText(contactLine, PAD, barY + 48);
}

/**
 * LAYOUT 1 (PRODUCT & BRAND): Colorful Editorial Poster Split (Phone-Optimized)
 */
function renderProductLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestImg: HTMLImageElement | null,
  lang: Lang,
  phoneDisplay: string,
  totalAvailableBlocks: number,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 54;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];
  const { palette } = slide;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, palette.bgStart);
  bg.addColorStop(0.55, palette.bgMid);
  bg.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const orb1 = ctx.createRadialGradient(W * 0.85, 320, 20, W * 0.85, 320, 520);
  orb1.addColorStop(0, palette.glow);
  orb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(W * 0.12, H * 0.82, 20, W * 0.12, H * 0.82, 480);
  orb2.addColorStop(0, palette.glow);
  orb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  drawTopBrandSafeHeader(ctx, crestImg, copy.eyebrow, palette.accent, W, PAD);

  // Framed photo centerpiece
  const photoX = PAD;
  const photoY = 258;
  const photoW = INNER_W;
  const photoH = 668;

  ctx.save();
  roundedRect(ctx, photoX, photoY, photoW, photoH, 24);
  ctx.clip();
  if (photo) {
    drawCover(ctx, photo, photoX, photoY, photoW, photoH, 0.45);
  }
  const sheen = ctx.createLinearGradient(0, photoY + photoH - 180, 0, photoY + photoH);
  sheen.addColorStop(0, 'rgba(18, 16, 22, 0)');
  sheen.addColorStop(1, 'rgba(18, 16, 22, 0.54)');
  ctx.fillStyle = sheen;
  ctx.fillRect(photoX, photoY + photoH - 180, photoW, 180);
  ctx.restore();

  roundedRect(ctx, photoX, photoY, photoW, photoH, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (totalAvailableBlocks > 0) {
    const liveBadge =
      lang === 'es'
        ? `● ${totalAvailableBlocks} ${totalAvailableBlocks === 1 ? 'BLOQUE DISPONIBLE' : 'BLOQUES DISPONIBLES'} HOY`
        : `● ${totalAvailableBlocks} ${totalAvailableBlocks === 1 ? 'BLOCK AVAILABLE' : 'BLOCKS AVAILABLE'} TODAY`;
    fitSingleLine(ctx, liveBadge, photoW - 90, '700', 25, 20, STATUS_FONT_DISPLAY);
    const bw = Math.min(photoW - 44, ctx.measureText(liveBadge).width + 44);
    const bx = photoX + 22;
    const by = photoY + photoH - 80;
    roundedRect(ctx, bx, by, bw, 56, 28);
    ctx.fillStyle = 'rgba(18, 16, 22, 0.86)';
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(liveBadge, bx + 22, by + 37);
  }

  // Big phone-legible Montserrat 800 headline
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W,
    74,
    48,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.15);
  let y = photoY + photoH + 92;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * hLineH);
  });
  ctx.restore();
  y += hLines.length * hLineH + 26;

  // Large 38px IBM Plex Sans body
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = `500 38px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * 52);
  });
  y += bodyLines.length * 52 + 34;

  // High-contrast large 25px pills (wraps cleanly to 2 rows if needed)
  const chips = copy.chips ?? [];
  let cx = PAD;
  let cy = y;
  const chipH = 56;
  let chipRow = 1;
  ctx.font = `700 24.5px ${STATUS_FONT_DISPLAY}`;
  for (const chip of chips) {
    const cw = ctx.measureText(chip).width + 44;
    if (cx + cw > W - PAD) {
      if (chipRow >= 2) break;
      chipRow += 1;
      cx = PAD;
      cy += chipH + 14;
    }
    roundedRect(ctx, cx, cy, cw, chipH, 28);
    ctx.fillStyle = palette.badgeBg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = palette.badgeText;
    ctx.fillText(chip, cx + 22, cy + 37);
    cx += cw + 14;
  }

  drawBottomSafeFooter(
    ctx,
    phoneDisplay,
    lang === 'es'
      ? '↑ RESPONDE A ESTE ESTADO PARA VER BLOQUES HOY'
      : '↑ REPLY TO THIS STATUS FOR TODAY’S BLOCKS',
    palette.accent,
    W,
    H,
    PAD,
  );
}

/**
 * LAYOUT 2 (BENEFITS & SCIENCE): Full-Bleed Vibrant Stat Hero Story (Phone-Optimized)
 */
function renderBenefitLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestImg: HTMLImageElement | null,
  lang: Lang,
  phoneDisplay: string,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 54;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];
  const { palette } = slide;

  if (photo) {
    drawCover(ctx, photo, 0, 0, W, H, 0.5);
  } else {
    ctx.fillStyle = palette.bgStart;
    ctx.fillRect(0, 0, W, H);
  }

  const wash = ctx.createLinearGradient(0, 0, W * 0.4, H);
  wash.addColorStop(0, `${palette.bgStart}DB`);
  wash.addColorStop(0.32, `${palette.bgMid}8F`);
  wash.addColorStop(0.60, `${palette.bgMid}DB`);
  wash.addColorStop(1, `${palette.bgStart}FA`);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, 760, 40, W * 0.5, 760, 470);
  glow.addColorStop(0, palette.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 280, W, 980);

  drawTopBrandSafeHeader(ctx, crestImg, copy.eyebrow, palette.accent, W, PAD);

  // Centerpiece Frosted Glass Hero Stat Card
  const cardX = PAD;
  const cardY = 580;
  const cardW = INNER_W;
  const cardH = 352;

  roundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = 'rgba(18, 12, 28, 0.64)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const lineGrad = ctx.createLinearGradient(cardX + 44, cardY, cardX + cardW - 44, cardY);
  lineGrad.addColorStop(0, 'rgba(255,255,255,0)');
  lineGrad.addColorStop(0.5, palette.accent);
  lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(cardX + 44, cardY, cardW - 88, 6);

  ctx.textAlign = 'center';
  const statText = copy.heroStat || '10×';
  ctx.fillStyle = '#FFFFFF';
  fitSingleLine(ctx, statText, cardW - 80, '800', 162, 114, STATUS_FONT_DISPLAY);
  ctx.fillText(statText, W / 2, cardY + 200);

  if (copy.statLabel) {
    ctx.fillStyle = palette.accent;
    fitSingleLine(ctx, copy.statLabel, cardW - 72, '700', 36, 26, STATUS_FONT_DISPLAY);
    ctx.fillText(copy.statLabel, W / 2, cardY + 286);
  }
  ctx.textAlign = 'left';

  // Bold Montserrat headline + large 38px body
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W,
    68,
    46,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.15);
  let y = cardY + cardH + 102;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * hLineH);
  });
  ctx.restore();
  y += hLines.length * hLineH + 28;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = `500 38px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * 52);
  });

  drawBottomSafeFooter(
    ctx,
    phoneDisplay,
    lang === 'es'
      ? '↑ PRUEBA TU PRIMER BLOQUE · ENVÍOS A TODO EL ECUADOR'
      : '↑ TRY YOUR FIRST BLOCK · NATIONWIDE ECUADOR SHIPPING',
    palette.accent,
    W,
    H,
    PAD,
  );
}

/**
 * LAYOUT 3 (PROVINCE & ORIGIN): Cinematic Postcard (Phone-Optimized)
 */
function renderOriginLayout(
  ctx: CanvasRenderingContext2D,
  slide: StatusSlideBlueprint,
  photo: HTMLImageElement | null,
  crestImg: HTMLImageElement | null,
  lang: Lang,
  phoneDisplay: string,
): void {
  const W = 1080;
  const H = 1920;
  const PAD = 54;
  const INNER_W = W - PAD * 2;
  const copy = slide[lang];
  const { palette } = slide;

  if (photo) {
    drawCover(ctx, photo, 0, 0, W, H, 0.35);
  } else {
    ctx.fillStyle = palette.bgStart;
    ctx.fillRect(0, 0, W, H);
  }

  const topScrim = ctx.createLinearGradient(0, 0, 0, 440);
  topScrim.addColorStop(0, `${palette.bgStart}EE`);
  topScrim.addColorStop(0.65, `${palette.bgStart}84`);
  topScrim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, W, 440);

  const botScrim = ctx.createLinearGradient(0, H * 0.42, 0, H);
  botScrim.addColorStop(0, 'rgba(0,0,0,0)');
  botScrim.addColorStop(0.28, `${palette.bgStart}C8`);
  botScrim.addColorStop(0.58, `${palette.bgStart}F2`);
  botScrim.addColorStop(1, `${palette.bgStart}FC`);
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, H * 0.42, W, H * 0.58);

  const sunGlow = ctx.createRadialGradient(W * 0.9, H * 0.72, 20, W * 0.9, H * 0.72, 500);
  sunGlow.addColorStop(0, palette.glow);
  sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, H * 0.4, W, H * 0.6);

  drawTopBrandSafeHeader(ctx, crestImg, copy.eyebrow, palette.accent, W, PAD);

  // Larger geo/location pill sitting above headline
  let y = 1042;
  if (copy.geoTag) {
    const geoLabel = `📍 ${copy.geoTag}`;
    fitSingleLine(ctx, geoLabel, INNER_W - 48, '700', 26, 20, STATUS_FONT_MONO);
    const gw = Math.min(INNER_W, ctx.measureText(geoLabel).width + 48);
    roundedRect(ctx, PAD, y - 60, gw, 56, 28);
    ctx.fillStyle = palette.badgeBg;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = palette.badgeText;
    ctx.fillText(geoLabel, PAD + 24, y - 23);
  }

  // Editorial Montserrat origin headline
  const { fontSize: hSize, lines: hLines } = fitExplicitHeadlineLines(
    ctx,
    copy.headline,
    INNER_W,
    74,
    48,
    STATUS_FONT_DISPLAY,
  );
  const hLineH = Math.round(hSize * 1.14);
  y += 62;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${hSize}px ${STATUS_FONT_DISPLAY}`;
  hLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * hLineH);
  });
  ctx.restore();
  y += hLines.length * hLineH + 26;

  // Large 38px poetic origin story
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.font = `500 38px ${STATUS_FONT_BODY}`;
  const bodyLines = wrapLines(ctx, copy.body, INNER_W, 3);
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, y + idx * 52);
  });
  y += bodyLines.length * 52 + 34;

  // Larger verified province / origin stamp bar
  if (copy.footerStamp) {
    const stampText = `✦  ${copy.footerStamp}`;
    fitSingleLine(ctx, stampText, INNER_W - 48, '700', 25, 19, STATUS_FONT_DISPLAY);
    const sw = Math.min(INNER_W, ctx.measureText(stampText).width + 46);
    roundedRect(ctx, PAD, y, sw, 54, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.40)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.fillText(stampText, PAD + 23, y + 36);
  }

  drawBottomSafeFooter(
    ctx,
    phoneDisplay,
    lang === 'es'
      ? '↑ ESCRÍBENOS PARA CONOCER LA COSECHA ACTUAL'
      : '↑ MESSAGE US TO EXPLORE THE CURRENT HARVEST',
    palette.accent,
    W,
    H,
    PAD,
  );
}

export async function renderDailyStatusSlide(
  slide: StatusSlideBlueprint,
  config: InventoryConfig,
  lots: InventoryLot[],
  lang: Lang = 'es',
  customImageUrl?: string,
): Promise<DailyStatusRenderResult> {
  await ensureStatusFontsLoaded();

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  const totalAvailableBlocks = lots
    .filter((l) => l.active)
    .reduce((sum, l) => sum + l.blocks.filter((b) => b.status === 'disponible').length, 0);
  const phoneDisplay = formatWaDisplay(config.whatsappPhone);

  const primaryImage = customImageUrl?.trim() || slide.image;
  const [photo, crestImg] = await Promise.all([
    loadImg(primaryImage, slide.image),
    loadImg(buildCrestDataUrl('#FFFFFF')),
  ]);

  if (slide.pillar === 'product') {
    renderProductLayout(ctx, slide, photo, crestImg, lang, phoneDisplay, totalAvailableBlocks);
  } else if (slide.pillar === 'benefit') {
    renderBenefitLayout(ctx, slide, photo, crestImg, lang, phoneDisplay);
  } else {
    renderOriginLayout(ctx, slide, photo, crestImg, lang, phoneDisplay);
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
    origin: { es: '03 · Provincia y Origen', en: '03 · Province & Origin', num: '3' },
  };
  const meta = pillarLabelMap[slide.pillar];
  const dateTag = new Date().toISOString().slice(0, 10);

  return {
    pillar: slide.pillar,
    slideId: slide.id,
    pillarLabel: meta[lang],
    title: slide[lang].headline.replace(/\n/g, ' '),
    blob,
    dataUrl: canvas.toDataURL('image/png'),
    filename: `oro-purpura-estado-${meta.num}-${slide.id}-${dateTag}-${lang}.png`,
    width: W,
    height: H,
  };
}

export async function generateDailyStatusPack(
  selection: DailyStatusSelection,
  config: InventoryConfig,
  lots: InventoryLot[],
  lang: Lang = 'es',
  customImages?: Partial<Record<StatusPillar, string>>,
): Promise<DailyStatusRenderResult[]> {
  const slides = [
    PRODUCT_SLIDES[selection.productIndex % PRODUCT_SLIDES.length],
    BENEFIT_SLIDES[selection.benefitIndex % BENEFIT_SLIDES.length],
    ORIGIN_SLIDES[selection.originIndex % ORIGIN_SLIDES.length],
  ];
  return Promise.all(
    slides.map((slide) =>
      renderDailyStatusSlide(slide, config, lots, lang, customImages?.[slide.pillar]),
    ),
  );
}
