import type { Lang, LotCategoryId } from '../types/inventory';

export type StickerPrintTheme = 'brand' | 'thermal';

export interface StickerPalette {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  purple: string;
  emerald: string;
  gold: string;
  goldStroke: string;
  qrInk: string;
  borderOuter: string;
  dividerGold: string;
  dividerEmerald: string;
  stripe: readonly [string, string, string];
}

export interface CmykSample {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface CmykInkReport {
  /** Equivalent average single-channel ink coverage across total 10x10 cm area (TAC / 4, %) */
  totalCoveragePct: number;
  /** Average Total Area Coverage (sum of C+M+Y+K) across total 10x10 cm area (%) */
  tacPct: number;
  /** Relative cartridge share per channel summing to 100% */
  channels: {
    c: number;
    m: number;
    y: number;
    k: number;
  };
  /** True when all 4 CMYK cartridges carry balanced wear (14%..38% each) */
  isBalanced: boolean;
}

export interface StickerPrintGuide {
  title: string;
  formatLine: string;
  printerTips: string[];
}

export const STICKER_FONT_DISPLAY = '"Montserrat", "IBM Plex Sans", -apple-system, sans-serif';
export const STICKER_FONT_BODY = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
export const STICKER_FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

const BRAND_PALETTE: StickerPalette = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#322E3B',
  muted: '#625C6E',
  purple: '#7B24B0',
  emerald: '#0F7A5C',
  gold: '#9C6406',
  goldStroke: '#C88A0E',
  qrInk: '#0E634C',
  borderOuter: '#C88A0E',
  dividerGold: '#C88A0E',
  dividerEmerald: '#0F7A5C',
  stripe: ['#7B24B0', '#0F7A5C', '#C88A0E'] as const,
};

const THERMAL_PALETTE: StickerPalette = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#000000',
  muted: '#000000',
  purple: '#000000',
  emerald: '#000000',
  gold: '#000000',
  goldStroke: '#000000',
  qrInk: '#000000',
  borderOuter: '#000000',
  dividerGold: '#000000',
  dividerEmerald: '#000000',
  stripe: ['#000000', '#000000', '#000000'] as const,
};

export function getStickerPalette(theme: StickerPrintTheme): StickerPalette {
  return theme === 'thermal' ? THERMAL_PALETTE : BRAND_PALETTE;
}

export function getCategoryPrintAccent(
  categoryId: LotCategoryId,
  theme: StickerPrintTheme,
): string {
  if (theme === 'thermal') return '#000000';
  switch (categoryId) {
    case 'clasico':
      return '#7B24B0';
    case 'seleccion':
      return '#0F7A5C';
    case 'reserva':
      return '#A62C42';
    case 'edicion':
      return '#9C6406';
    default:
      return '#7B24B0';
  }
}

export function buildStickerCrestSvgDataUrl(ink = '#7B24B0'): string {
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

export function loadStickerCrestImage(ink: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const src = buildStickerCrestSvgDataUrl(ink);
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

export function rgbToCmyk(r: number, g: number, b: number, gcr = 0.82): CmykSample {
  const c0 = 1 - Math.min(255, Math.max(0, r)) / 255;
  const m0 = 1 - Math.min(255, Math.max(0, g)) / 255;
  const y0 = 1 - Math.min(255, Math.max(0, b)) / 255;

  const kMin = Math.min(c0, m0, y0);
  if (kMin <= 0.0001 && c0 <= 0.0001 && m0 <= 0.0001 && y0 <= 0.0001) {
    return { c: 0, m: 0, y: 0, k: 0 };
  }

  const k = Math.min(1, Math.max(0, kMin * gcr));
  const denom = Math.max(0.0001, 1 - k);
  const c = Math.min(1, Math.max(0, (c0 - k) / denom));
  const m = Math.min(1, Math.max(0, (m0 - k) / denom));
  const y = Math.min(1, Math.max(0, (y0 - k) / denom));

  return { c, m, y, k };
}

function roundChannelShares(totals: [number, number, number, number]): [number, number, number, number] {
  const sum = totals[0] + totals[1] + totals[2] + totals[3];
  if (sum <= 0.00001) return [0, 0, 0, 0];

  const exact = totals.map((val) => (val / sum) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - (floors[0] + floors[1] + floors[2] + floors[3]);
  const order = exact
    .map((v, idx) => ({ idx, frac: v - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    floors[order[i].idx] += 1;
    remainder -= 1;
  }

  return [floors[0], floors[1], floors[2], floors[3]];
}

export function analyzeRgbaCmykInk(
  data: Uint8ClampedArray | number[],
  stride = 1,
  gcr = 0.82,
): CmykInkReport {
  const step = Math.max(1, Math.floor(stride));
  let sumC = 0;
  let sumM = 0;
  let sumY = 0;
  let sumK = 0;
  let samples = 0;

  for (let i = 0; i + 3 < data.length; i += 4 * step) {
    const a = data[i + 3] / 255;
    const r = Math.round(data[i] * a + 255 * (1 - a));
    const g = Math.round(data[i + 1] * a + 255 * (1 - a));
    const b = Math.round(data[i + 2] * a + 255 * (1 - a));
    const cmyk = rgbToCmyk(r, g, b, gcr);
    sumC += cmyk.c;
    sumM += cmyk.m;
    sumY += cmyk.y;
    sumK += cmyk.k;
    samples += 1;
  }

  if (samples === 0) {
    return {
      totalCoveragePct: 0,
      tacPct: 0,
      channels: { c: 0, m: 0, y: 0, k: 0 },
      isBalanced: false,
    };
  }

  const totalTac = sumC + sumM + sumY + sumK;
  const tacPct = Math.round(((totalTac / samples) * 100) * 10) / 10;
  const totalCoveragePct = Math.round(((totalTac / (samples * 4)) * 100) * 10) / 10;
  const [c, m, y, k] = roundChannelShares([sumC, sumM, sumY, sumK]);
  const isBalanced =
    totalTac > 0 && Math.max(c, m, y, k) <= 38 && Math.min(c, m, y, k) >= 14;

  return {
    totalCoveragePct,
    tacPct,
    channels: { c, m, y, k },
    isBalanced,
  };
}

export function analyzeCanvasCmykInk(
  canvas: HTMLCanvasElement,
  theme: StickerPrintTheme = 'brand',
): CmykInkReport {
  const ctx = canvas.getContext('2d');
  if (!ctx || canvas.width <= 0 || canvas.height <= 0) {
    return {
      totalCoveragePct: 0,
      tacPct: 0,
      channels: { c: 0, m: 0, y: 0, k: 0 },
      isBalanced: false,
    };
  }
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return analyzeRgbaCmykInk(imgData.data, 2, theme === 'thermal' ? 1.0 : 0.82);
}

export function getStickerPrintGuide(
  lang: Lang,
  theme: StickerPrintTheme,
): StickerPrintGuide {
  if (lang === 'en') {
    return {
      title:
        theme === 'thermal'
          ? 'Print guide · Monochrome Thermal'
          : 'Print guide · Eco-CMYK 10×10 cm (Epson C6500 / Inkjet)',
      formatLine: '100 × 100 mm · 1200 × 1200 px @ 300 DPI · 100% scale (borderless)',
      printerTips: [
        'Epson ColorWorks C6500 / inkjet: select Matte Paper, 100 × 100 mm roll or sheet, Normal/Fine quality, and disable "Fit to page".',
        'Eco-CMYK balance: #FFFFFF background uses 0% ink and removes heavy black boxes; Purple (M+C), Forest (C+Y), Ochre (Y+M), and Graphite (K) distribute wear across all 4 cartridges.',
        'Switch to "Térmica B/N" only for monochrome direct-thermal label printers.',
      ],
    };
  }

  return {
    title:
      theme === 'thermal'
        ? 'Guía de impresión · Térmica Monocromática'
        : 'Guía de impresión · Eco-CMYK 10×10 cm (Epson C6500 / Inyección)',
    formatLine: '100 × 100 mm · 1200 × 1200 px @ 300 DPI · Escala 100% (sin márgenes)',
    printerTips: [
      'Epson ColorWorks C6500 / inyección: elige Papel Mate (Matte Paper), formato 100 × 100 mm, calidad Normal/Fina y desactiva "Ajustar a la página".',
      'Ahorro y balance CMYK: fondo #FFFFFF (0% tinta) sin bloques negros; Púrpura (M+C), Selva (C+Y), Oro (Y+M) y Grafito (K) reparten el desgaste entre los 4 cartuchos.',
      'Usa "Térmica B/N" únicamente en impresoras térmicas monocromáticas.',
    ],
  };
}
