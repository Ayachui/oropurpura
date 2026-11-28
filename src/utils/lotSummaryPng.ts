import QRCode from 'qrcode';
import { CONTENT } from '../data/content';
import type {
  InventoryBlock,
  InventoryConfig,
  InventoryLot,
  Lang,
  LotCategoryId,
} from '../types/inventory';
import {
  extractIngredientHighlights,
  resolveLotCategory,
  resolveLotImageUrl,
} from './lotCategories';
import {
  DEFAULT_WHATSAPP_PHONE,
  formatBlockPrice,
  resolveLotPricePerGram,
  resolveLotPricePerKg,
} from './whatsapp';

export interface LotWhatsAppRenderOptions {
  lang?: Lang;
}

export interface LotWhatsAppImageResult {
  blob: Blob;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
  availableCount: number;
}

interface CategoryCanvasTheme {
  stops: [string, string, string];
  solid: string;
  priceInk: string;
  softFill: string;
  softBorder: string;
  pillText: string;
}

const CATEGORY_THEMES: Record<LotCategoryId, CategoryCanvasTheme> = {
  clasico: {
    stops: ['#2D0B4E', '#5B21B6', '#7C3AED'],
    solid: '#5B21B6',
    priceInk: '#3B0764',
    softFill: 'rgba(91, 33, 182, 0.08)',
    softBorder: 'rgba(91, 33, 182, 0.28)',
    pillText: '#3B0764',
  },
  seleccion: {
    stops: ['#064E3B', '#0F766E', '#10B981'],
    solid: '#0F766E',
    priceInk: '#064E3B',
    softFill: 'rgba(15, 118, 110, 0.09)',
    softBorder: 'rgba(15, 118, 110, 0.30)',
    pillText: '#065F46',
  },
  reserva: {
    stops: ['#4C0519', '#9F1239', '#D97706'],
    solid: '#9F1239',
    priceInk: '#881337',
    softFill: 'rgba(159, 18, 57, 0.08)',
    softBorder: 'rgba(159, 18, 57, 0.28)',
    pillText: '#881337',
  },
  edicion: {
    stops: ['#1E1B4B', '#854D0E', '#CA8A04'],
    solid: '#854D0E',
    priceInk: '#713F12',
    softFill: 'rgba(161, 98, 7, 0.10)',
    softBorder: 'rgba(161, 98, 7, 0.32)',
    pillText: '#713F12',
  },
};

function createCategoryGradient(
  ctx: CanvasRenderingContext2D,
  theme: CategoryCanvasTheme,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, theme.stops[0]);
  g.addColorStop(0.55, theme.stops[1]);
  g.addColorStop(1, theme.stops[2]);
  return g;
}

function resolveHarvestDate(date: InventoryLot['harvestDate'], lang: Lang): string {
  if (typeof date === 'string') return date;
  return date[lang] || date.es;
}

function formatWhatsAppPhoneDisplay(rawPhone?: string): string {
  const digits = (rawPhone || DEFAULT_WHATSAPP_PHONE).replace(/[^\d]/g, '');
  if (digits.startsWith('593') && digits.length === 12) {
    return `+593 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return digits ? `+${digits}` : '+593 98 287 3007';
}

function formatCurrentDateStamp(lang: Lang): string {
  const now = new Date();
  const monthsEs = [
    'ENE',
    'FEB',
    'MAR',
    'ABR',
    'MAY',
    'JUN',
    'JUL',
    'AGO',
    'SEP',
    'OCT',
    'NOV',
    'DIC',
  ];
  const monthsEn = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  const day = String(now.getDate()).padStart(2, '0');
  const month = (lang === 'es' ? monthsEs : monthsEn)[now.getMonth()];
  return `${day} ${month} ${now.getFullYear()}`;
}

function buildBrandCrestSvgDataUrl(ink = '#320A63'): string {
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

function loadImageElement(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

async function loadCanvasSafeImage(
  primaryUrl: string,
  fallbackUrl: string,
): Promise<HTMLImageElement | null> {
  const candidates = primaryUrl === fallbackUrl ? [primaryUrl] : [primaryUrl, fallbackUrl];

  for (const url of candidates) {
    if (!url) continue;
    const isExternal = /^https?:\/\//i.test(url) &&
      (typeof window === 'undefined' || !url.startsWith(window.location.origin));

    try {
      if (!isExternal || url.startsWith('data:')) {
        return await loadImageElement(url);
      }
      try {
        return await loadImageElement(url, 'anonymous');
      } catch {
        const res = await fetch(url, { mode: 'cors' });
        if (!res.ok) continue;
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        try {
          return await loadImageElement(objUrl);
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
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
    sy = (sh - sHeight) / 2;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dw, dh);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) break;
      }
      current = word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  const joinedOriginal = words.join(' ');
  const joinedWrapped = lines.join(' ');
  if (lines.length === maxLines && joinedOriginal !== joinedWrapped) {
    let last = lines[maxLines - 1] || '';
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[maxLines - 1] = `${last}…`;
  }

  return lines;
}

function fitSingleLineFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: string,
  maxPx: number,
  minPx: number,
  family: string,
): number {
  let size = maxPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 1;
  }
  ctx.font = `${weight} ${minPx}px ${family}`;
  return minPx;
}

function fitWrappedTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  maxPx: number,
  minPx: number,
  family: string,
): { fontSize: number; lines: string[] } {
  const normalized = text.trim().replace(/\s+/g, ' ');
  for (let size = maxPx; size >= minPx; size -= 1) {
    ctx.font = `800 ${size}px ${family}`;
    const lines = wrapTextLines(ctx, normalized, maxWidth, maxLines);
    const hasEllipsis = lines.some((l) => l.endsWith('…'));
    if (!hasEllipsis) {
      return { fontSize: size, lines };
    }
  }
  ctx.font = `800 ${minPx}px ${family}`;
  return { fontSize: minPx, lines: wrapTextLines(ctx, normalized, maxWidth, maxLines) };
}

function formatPerGramRate(pricePerGram: number): string {
  const rounded3 = Math.round(pricePerGram * 1000) / 1000;
  const rounded2 = Math.round(pricePerGram * 100) / 100;
  if (Math.abs(rounded3 - rounded2) > 0.0001) {
    return `$${rounded3.toFixed(3)}/G`;
  }
  return `$${rounded2.toFixed(2)}/G`;
}

function drawDiagonalHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeStyle: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1.5;
  const step = 8;
  for (let offset = -h; offset < w + h; offset += step) {
    ctx.beginPath();
    ctx.moveTo(x + offset, y + h);
    ctx.lineTo(x + offset + h, y);
    ctx.stroke();
  }
  ctx.restore();
}

function buildStorefrontUrl(lotId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? window.location.origin
      : 'https://oropurpura.incatrailfoods.com';
  return `${origin}/bloques?lote=${encodeURIComponent(lotId)}`;
}

function getSafeFilename(lot: InventoryLot, lang: Lang): string {
  const safeLot = lot.lotId.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return `oro-purpura-whatsapp-${safeLot}-${lang}.png`;
}

export function buildLotWhatsAppCaption(
  lot: InventoryLot,
  config: InventoryConfig,
  lang: Lang = 'es',
): string {
  const category = resolveLotCategory(lot, config);
  const pricePerKg = resolveLotPricePerKg(lot, config);
  const pricePerGram = resolveLotPricePerGram(lot, config);
  const availableBlocks = lot.blocks
    .filter((b) => b.status === 'disponible')
    .sort((a, b) => a.weight_g - b.weight_g);

  const originText = lot.origin[lang] || lot.origin.es;
  const harvestText = resolveHarvestDate(lot.harvestDate, lang);
  const titleText = lot.title[lang] || lot.title.es;

  if (lang === 'en') {
    const lines = [
      `🟣 *ORO PÚRPURA — ${lot.lotId}*`,
      `*${titleText}*`,
      `${category.stars} ${category.name.en} · $${pricePerKg}/kg`,
      `📍 ${originText} · ${lot.altitude} · ${harvestText}`,
      '',
    ];

    if (availableBlocks.length === 0) {
      lines.push('Currently sold out. Reply to join the waitlist for the next harvest.');
    } else {
      lines.push(`*Available blocks right now (${availableBlocks.length}):*`);
      for (const b of availableBlocks) {
        const cups = Math.max(1, Math.round(b.weight_g / 20));
        lines.push(
          `• *${b.blockId}* — ${b.weight_g} g (~${cups} cups) → *${formatBlockPrice(b.weight_g, pricePerGram)}*`,
        );
      }
      lines.push('');
      lines.push('Reply with the block # to reserve. Servientrega shipping nationwide across Ecuador.');
    }
    return lines.join('\n');
  }

  const lines = [
    `🟣 *ORO PÚRPURA — ${lot.lotId}*`,
    `*${titleText}*`,
    `${category.stars} ${category.name.es} · $${pricePerKg}/kg`,
    `📍 ${originText} · ${lot.altitude} · ${harvestText}`,
    '',
  ];

  if (availableBlocks.length === 0) {
    lines.push('Lote agotado por el momento. Escríbenos para reservar de la próxima cosecha.');
  } else {
    lines.push(`*Bloques disponibles ahora (${availableBlocks.length}):*`);
    for (const b of availableBlocks) {
      const cups = Math.max(1, Math.round(b.weight_g / 20));
      lines.push(
        `• *${b.blockId}* — ${b.weight_g} g (~${cups} tazas) → *${formatBlockPrice(b.weight_g, pricePerGram)}*`,
      );
    }
    lines.push('');
    lines.push('Responde con el # de bloque para reservar. Envíos Servientrega a todo el Ecuador.');
  }
  return lines.join('\n');
}

export async function renderLotWhatsAppCanvas(
  lot: InventoryLot,
  config: InventoryConfig,
  options: LotWhatsAppRenderOptions = {},
): Promise<HTMLCanvasElement> {
  const lang: Lang = options.lang ?? 'es';
  const isEs = lang === 'es';

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const category = resolveLotCategory(lot, config);
  const theme = CATEGORY_THEMES[category.id];
  const pricePerKg = resolveLotPricePerKg(lot, config);
  const pricePerGram = resolveLotPricePerGram(lot, config);

  const allBlocksSorted = [...lot.blocks].sort((a, b) => a.weight_g - b.weight_g);
  const availableBlocks: InventoryBlock[] = allBlocksSorted.filter(
    (b) => b.status === 'disponible',
  );
  const soldCount = lot.blocks.length - availableBlocks.length;
  const totalAvailGrams = availableBlocks.reduce((sum, b) => sum + b.weight_g, 0);
  const totalAvailCups = Math.max(0, Math.round(totalAvailGrams / 20));
  const maxAvailWeight = Math.max(...availableBlocks.map((b) => b.weight_g), 1);
  const minAvailPrice =
    availableBlocks.length > 0
      ? formatBlockPrice(availableBlocks[0].weight_g, pricePerGram)
      : null;

  const W = 1080;
  const PAD = 48;
  const INNER_W = W - PAD * 2; // 984
  const FOOTER_H = 208;
  const BLOCKS_START_Y = 996;

  const useTwoCol = availableBlocks.length >= 7;
  let blocksAreaHeight = 0;
  let singleRowH = 92;
  let singleRowGap = 12;

  if (availableBlocks.length === 0) {
    blocksAreaHeight = 220;
  } else if (!useTwoCol) {
    if (availableBlocks.length <= 3) {
      singleRowH = 104;
      singleRowGap = 16;
    } else if (availableBlocks.length === 4) {
      singleRowH = 96;
      singleRowGap = 14;
    } else {
      singleRowH = 88;
      singleRowGap = 12;
    }
    blocksAreaHeight =
      availableBlocks.length * singleRowH +
      Math.max(0, availableBlocks.length - 1) * singleRowGap;
  } else {
    const gridRows = Math.ceil(availableBlocks.length / 2);
    const cardH = 96;
    const cardGap = 12;
    blocksAreaHeight = gridRows * cardH + Math.max(0, gridRows - 1) * cardGap;
  }

  const summaryBarH = availableBlocks.length > 0 ? 54 : 0;
  const summaryTop = BLOCKS_START_Y + blocksAreaHeight + (availableBlocks.length > 0 ? 16 : 0);
  const afterSummaryY = summaryTop + summaryBarH;

  // Include a clean Formula + Preparation Ritual card whenever there's natural vertical room
  const baseH = 1920;
  const footerTopBase = baseH - FOOTER_H;
  const remainingBeforeFooter = footerTopBase - afterSummaryY - 24;
  const showRitualCard = remainingBeforeFooter >= 154;
  const ritualCardH = showRitualCard ? Math.min(200, Math.max(154, remainingBeforeFooter - 18)) : 0;

  const requiredContentBottom = showRitualCard
    ? afterSummaryY + 18 + ritualCardH + 22
    : afterSummaryY + 24;

  const H = Math.max(baseH, requiredContentBottom + FOOTER_H);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  // Load images in parallel (lot artwork + inline brand crest + QR)
  const artworkUrl = resolveLotImageUrl(lot, config);
  const storeUrl = buildStorefrontUrl(lot.lotId);
  const qrCanvas = document.createElement('canvas');

  const [heroImg, crestImg] = await Promise.all([
    loadCanvasSafeImage(artworkUrl, category.fallbackImage),
    loadImageElement(buildBrandCrestSvgDataUrl('#320A63')).catch(() => null),
    QRCode.toCanvas(qrCanvas, storeUrl, {
      width: 132,
      margin: 1,
      color: {
        dark: '#121016',
        light: '#FFFFFF',
      },
    }),
  ]);

  // 1. Background canvas (Warm Alabaster Porcelain)
  ctx.fillStyle = '#FAF9FC';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient category glow in top corners for depth
  const glow = ctx.createRadialGradient(W * 0.85, 60, 10, W * 0.85, 60, 420);
  glow.addColorStop(0, theme.softFill);
  glow.addColorStop(1, 'rgba(250, 249, 252, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 420);

  // Top full-width category gradient bar
  ctx.fillStyle = createCategoryGradient(ctx, theme, 0, 0, W, 14);
  ctx.fillRect(0, 0, W, 14);

  // 2. Brand Masthead (y: 30..124)
  if (crestImg) {
    ctx.drawImage(crestImg, PAD, 34, 78, 78);
  }
  const brandTextX = crestImg ? PAD + 92 : PAD;
  ctx.fillStyle = '#3B0764';
  ctx.font = '800 38px "Syne", "Montserrat", sans-serif';
  ctx.fillText('ORO PÚRPURA', brandTextX, 74);

  ctx.fillStyle = '#524D5C';
  ctx.font = '600 17px "IBM Plex Mono", monospace';
  ctx.fillText('ORIGEN 5300 • ZAMORA, ECUADOR', brandTextX, 103);

  // Live stock status pill (top right)
  const liveLabel =
    availableBlocks.length > 0
      ? isEs
        ? '● STOCK EN VIVO'
        : '● LIVE STOCK'
      : isEs
        ? '● LOTE AGOTADO'
        : '● SOLD OUT';
  ctx.font = '700 17px "IBM Plex Mono", monospace';
  const liveTextW = ctx.measureText(liveLabel).width;
  const livePillW = liveTextW + 32;
  const livePillX = W - PAD - livePillW;
  const livePillY = 38;
  drawRoundedRect(ctx, livePillX, livePillY, livePillW, 36, 3);
  ctx.fillStyle =
    availableBlocks.length > 0 ? 'rgba(6, 95, 70, 0.11)' : 'rgba(153, 27, 27, 0.10)';
  ctx.fill();
  ctx.strokeStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.textAlign = 'center';
  ctx.fillText(liveLabel, livePillX + livePillW / 2, livePillY + 24);

  // Date stamp under status pill
  ctx.textAlign = 'right';
  ctx.fillStyle = '#524D5C';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${isEs ? 'ACTUALIZADO' : 'UPDATED'} · ${formatCurrentDateStamp(lang)}`,
    W - PAD,
    102,
  );
  ctx.textAlign = 'left';

  // 3. Hero Artwork Banner (y: 132..616, h = 484)
  const heroX = PAD;
  const heroY = 132;
  const heroW = INNER_W;
  const heroH = 484;

  ctx.save();
  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 4);
  ctx.clip();

  if (heroImg) {
    drawImageCover(ctx, heroImg, heroX, heroY, heroW, heroH);
  } else {
    ctx.fillStyle = createCategoryGradient(ctx, theme, heroX, heroY, heroX + heroW, heroY + heroH);
    ctx.fillRect(heroX, heroY, heroW, heroH);
  }

  // Top subtle scrim for pills legibility
  const topScrim = ctx.createLinearGradient(0, heroY, 0, heroY + 130);
  topScrim.addColorStop(0, 'rgba(18, 16, 22, 0.52)');
  topScrim.addColorStop(1, 'rgba(18, 16, 22, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(heroX, heroY, heroW, 130);

  // Bottom dramatic editorial scrim for title & origin legibility
  const botScrim = ctx.createLinearGradient(0, heroY + heroH * 0.42, 0, heroY + heroH);
  botScrim.addColorStop(0, 'rgba(18, 16, 22, 0)');
  botScrim.addColorStop(0.55, 'rgba(18, 16, 22, 0.68)');
  botScrim.addColorStop(1, 'rgba(18, 16, 22, 0.94)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(heroX, heroY + heroH * 0.42, heroW, heroH * 0.58);

  // Category ribbon pill (top-left inside hero)
  const catLabel = `${category.stars}  ${category.name[lang].toUpperCase()}  •  $${pricePerKg}/KG`;
  ctx.font = '700 20px "IBM Plex Mono", monospace';
  const catW = Math.min(heroW - 220, ctx.measureText(catLabel).width + 38);
  drawRoundedRect(ctx, heroX + 24, heroY + 24, catW, 46, 3);
  ctx.fillStyle = createCategoryGradient(ctx, theme, heroX + 24, heroY + 24, heroX + 24 + catW, heroY + 70);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(catLabel, heroX + 43, heroY + 54);

  // Lot ID badge (top-right inside hero)
  ctx.font = '700 21px "IBM Plex Mono", monospace';
  const lotBadgeW = ctx.measureText(lot.lotId).width + 36;
  const lotBadgeX = heroX + heroW - 24 - lotBadgeW;
  drawRoundedRect(ctx, lotBadgeX, heroY + 24, lotBadgeW, 46, 3);
  ctx.fillStyle = 'rgba(18, 16, 22, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FAF9FC';
  ctx.textAlign = 'center';
  ctx.fillText(lot.lotId, lotBadgeX + lotBadgeW / 2, heroY + 54);
  ctx.textAlign = 'left';

  // Lot Title & Terroir (bottom inside hero)
  const harvestStr = resolveHarvestDate(lot.harvestDate, lang);
  const originStr = lot.origin[lang] || lot.origin.es;
  const terroirLine = `${originStr}  ·  ${lot.altitude}  ·  ${harvestStr}`;

  const { fontSize: titleFontSize, lines: titleLines } = fitWrappedTitle(
    ctx,
    (lot.title[lang] || lot.title.es).toUpperCase(),
    heroW - 56,
    2,
    36,
    24,
    '"Syne", "Montserrat", sans-serif',
  );
  const titleLineH = Math.round(titleFontSize * 1.2);
  const originY = heroY + heroH - 28;
  const titleBottomY = originY - 34;
  const titleStartY = titleBottomY - (titleLines.length - 1) * titleLineH;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${titleFontSize}px "Syne", "Montserrat", sans-serif`;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, heroX + 28, titleStartY + idx * titleLineH);
  });

  ctx.fillStyle = '#E9D5FF';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  const [fitTerroir] = wrapTextLines(ctx, terroirLine, heroW - 56, 1);
  if (fitTerroir) {
    ctx.fillText(fitTerroir, heroX + 28, originY);
  }
  ctx.restore();

  // Outer crisp border for hero frame
  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 4);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 4. Summary & Visual Graphics Row (y: 638..902, h = 264)
  const panelY = 638;
  const panelH = 264;
  const panelGap = 20;
  const leftW = 482;
  const rightW = INNER_W - leftW - panelGap; // 482
  const rightX = PAD + leftW + panelGap;

  // --- LEFT PANEL: Stock & Visual Availability Graphic ---
  drawRoundedRect(ctx, PAD, panelY, leftW, panelH, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 16, 22, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = createCategoryGradient(ctx, theme, PAD, panelY, PAD + leftW, panelY + 5);
  ctx.fillRect(PAD, panelY, leftW, 5);

  const lPad = PAD + 22;
  const lInnerW = leftW - 44;

  ctx.fillStyle = '#524D5C';
  ctx.font = '700 15px "IBM Plex Mono", monospace';
  ctx.fillText(isEs ? 'DISPONIBILIDAD DEL LOTE' : 'LOT AVAILABILITY', lPad, panelY + 34);

  // Big availability ratio + total grams
  const bigCountStr = String(availableBlocks.length);
  ctx.fillStyle = '#121016';
  ctx.font = '800 54px "Syne", sans-serif';
  ctx.fillText(bigCountStr, lPad, panelY + 94);
  const bigCountW = ctx.measureText(bigCountStr).width;

  ctx.fillStyle = '#524D5C';
  ctx.font = '700 24px "IBM Plex Mono", monospace';
  ctx.fillText(`/${lot.blocks.length} ${isEs ? 'disp.' : 'avail.'}`, lPad + bigCountW + 8, panelY + 90);

  // Right-aligned total available weight & cups
  ctx.textAlign = 'right';
  ctx.fillStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.font = '700 26px "IBM Plex Mono", monospace';
  ctx.fillText(
    availableBlocks.length > 0 ? `${totalAvailGrams.toLocaleString('en-US')} g` : '0 g',
    PAD + leftW - 22,
    panelY + 74,
  );
  ctx.fillStyle = '#524D5C';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(
    availableBlocks.length > 0
      ? `~${totalAvailCups} ${isEs ? 'tazas' : 'cups'}`
      : isEs
        ? 'Agotado'
        : 'Sold out',
    PAD + leftW - 22,
    panelY + 98,
  );
  ctx.textAlign = 'left';

  // Segmented Proportional Block Bar Graphic
  const segY = panelY + 122;
  const segH = 34;
  const totalLotGrams = Math.max(
    1,
    allBlocksSorted.reduce((s, b) => s + b.weight_g, 0),
  );
  const segGap = allBlocksSorted.length > 10 ? 3 : 5;
  const usableSegW = Math.max(
    40,
    lInnerW - Math.max(0, allBlocksSorted.length - 1) * segGap,
  );

  // Draw available segments first, then sold segments (visually cleaner stock gauge!)
  const orderedForGauge = [
    ...allBlocksSorted.filter((b) => b.status === 'disponible'),
    ...allBlocksSorted.filter((b) => b.status === 'vendido'),
  ];

  let curX = lPad;
  orderedForGauge.forEach((b, i) => {
    const isLast = i === orderedForGauge.length - 1;
    const rawW = (b.weight_g / totalLotGrams) * usableSegW;
    const segW = isLast ? Math.max(6, lPad + lInnerW - curX) : Math.max(6, Math.round(rawW));

    drawRoundedRect(ctx, curX, segY, segW, segH, 2);
    if (b.status === 'disponible') {
      ctx.fillStyle = createCategoryGradient(ctx, theme, lPad, segY, lPad + lInnerW, segY + segH);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ECE9F2';
      ctx.fill();
      drawDiagonalHatch(ctx, curX, segY, segW, segH, 'rgba(82, 77, 92, 0.34)');
      ctx.strokeStyle = 'rgba(18, 16, 22, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(curX + 0.5, segY + 0.5, segW - 1, segH - 1);
    }
    curX += segW + segGap;
  });

  // Gauge legend
  const availPct =
    lot.blocks.length > 0 ? Math.round((totalAvailGrams / totalLotGrams) * 100) : 0;
  const legY = segY + segH + 24;
  ctx.fillStyle = theme.solid;
  ctx.fillRect(lPad, legY - 12, 12, 12);
  ctx.fillStyle = '#121016';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  const availLegText = isEs
    ? `Disponible (${availPct}%)`
    : `Available (${availPct}%)`;
  ctx.fillText(availLegText, lPad + 18, legY);

  const soldLegX = lPad + 225;
  ctx.fillStyle = '#ECE9F2';
  ctx.fillRect(soldLegX, legY - 12, 12, 12);
  ctx.strokeStyle = 'rgba(82, 77, 92, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(soldLegX, legY - 12, 12, 12);
  ctx.fillStyle = '#524D5C';
  ctx.fillText(
    isEs ? `Vendido (${soldCount})` : `Sold (${soldCount})`,
    soldLegX + 18,
    legY,
  );

  // Purity stamp pills at bottom of left panel
  const purityBadges = isEs
    ? ['0% FERMENT.', '0% TUESTE', 'GRANO PELADO']
    : ['0% FERM.', '0% ROAST', 'HULL-FREE'];
  const pillGap = 8;
  const pillW = (lInnerW - pillGap * 2) / 3;
  const purityY = panelY + panelH - 52;

  purityBadges.forEach((txt, idx) => {
    const px = lPad + idx * (pillW + pillGap);
    drawRoundedRect(ctx, px, purityY, pillW, 34, 2);
    ctx.fillStyle = '#F4F2F7';
    ctx.fill();
    ctx.strokeStyle = 'rgba(59, 7, 100, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#3B0764';
    ctx.font = '700 13.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(txt, px + pillW / 2, purityY + 22);
  });
  ctx.textAlign = 'left';

  // --- RIGHT PANEL: Botanical Profile & Tasting Notes ---
  drawRoundedRect(ctx, rightX, panelY, rightW, panelH, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 16, 22, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#3B0764';
  ctx.fillRect(rightX, panelY, rightW, 5);

  const rPad = rightX + 22;
  const rInnerW = rightW - 44;

  ctx.fillStyle = '#524D5C';
  ctx.font = '700 15px "IBM Plex Mono", monospace';
  ctx.fillText(
    isEs ? 'PERFIL BOTÁNICO Y NOTAS DE CATA' : 'BOTANICAL & TASTING PROFILE',
    rPad,
    panelY + 34,
  );

  // Botanical highlight pills (up to 2 neat rows)
  const highlights = extractIngredientHighlights(
    lot.formula[lang] || lot.formula.es,
    lang,
    6,
  );
  let chipX = rPad;
  let chipY = panelY + 50;
  const chipH = 30;
  let chipRows = 1;
  ctx.font = '600 15px "IBM Plex Sans", sans-serif';

  for (const item of highlights) {
    const tw = ctx.measureText(item).width;
    const cw = tw + 22;
    if (chipX + cw > rPad + rInnerW) {
      if (chipRows >= 2) break;
      chipRows += 1;
      chipX = rPad;
      chipY += chipH + 8;
    }
    drawRoundedRect(ctx, chipX, chipY, cw, chipH, 2);
    ctx.fillStyle = theme.softFill;
    ctx.fill();
    ctx.strokeStyle = theme.softBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    ctx.fillText(item, chipX + 11, chipY + 20);
    chipX += cw + 8;
  }

  // Tasting notes
  const tastingTop = highlights.length > 0 ? chipY + chipH + 24 : panelY + 62;
  ctx.fillStyle = '#3B0764';
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillText(isEs ? 'NOTAS SENSORIALES:' : 'TASTING NOTES:', rPad, tastingTop);

  ctx.fillStyle = '#121016';
  ctx.font = '400 17.5px "IBM Plex Sans", sans-serif';
  const tastingLines = wrapTextLines(
    ctx,
    lot.tastingNotes[lang] || lot.tastingNotes.es,
    rInnerW,
    chipRows === 2 ? 2 : 3,
  );
  tastingLines.forEach((line, idx) => {
    ctx.fillText(line, rPad, tastingTop + 24 + idx * 24);
  });

  // Bottom verification / telemetry strip inside right panel
  const inca = lot.incaTrailLot;
  const telemetryParts: string[] = [];
  if (inca?.secondaryDryingTempC) {
    telemetryParts.push(`${isEs ? 'Secado' : 'Drying'} ≤${inca.secondaryDryingTempC}°C`);
  }
  if (inca?.finalMoisturePercent) {
    telemetryParts.push(`${inca.finalMoisturePercent}% ${isEs ? 'hum.' : 'moist.'}`);
  }
  if (inca?.mucilageBrix) {
    telemetryParts.push(`${inca.mucilageBrix}°Brix`);
  }
  if (inca?.nftTokenId) {
    telemetryParts.push(`NFT #${inca.nftTokenId}`);
  }
  const bottomTag =
    telemetryParts.length > 0
      ? telemetryParts.join(' · ')
      : lot.tznk?.badge || 'VERIFICADO • INCA TRAIL FOODS';

  const teleY = panelY + panelH - 52;
  drawRoundedRect(ctx, rPad, teleY, rInnerW, 34, 2);
  ctx.fillStyle = 'rgba(6, 95, 70, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 95, 70, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#065F46';
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  const [fitBottomTag] = wrapTextLines(ctx, `✓ ${bottomTag}`, rInnerW - 20, 1);
  if (fitBottomTag) {
    ctx.fillText(fitBottomTag, rPad + 12, teleY + 22);
  }

  // 5. Available Blocks Section Header (y: 928..986)
  const listHeadY = 958;
  ctx.beginPath();
  ctx.arc(PAD + 8, listHeadY - 8, 7, 0, Math.PI * 2);
  ctx.fillStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.fill();

  ctx.fillStyle = '#121016';
  ctx.font = '800 26px "Syne", sans-serif';
  ctx.fillText(
    isEs ? 'BLOQUES DISPONIBLES AHORA' : 'AVAILABLE BLOCKS RIGHT NOW',
    PAD + 26,
    listHeadY,
  );

  // Rate pill on right
  const rateText = `$${pricePerKg}/KG · ${formatPerGramRate(pricePerGram)}`;
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  const rateW = ctx.measureText(rateText).width + 28;
  drawRoundedRect(ctx, W - PAD - rateW, listHeadY - 26, rateW, 34, 2);
  ctx.fillStyle = theme.softFill;
  ctx.fill();
  ctx.strokeStyle = theme.softBorder;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = theme.pillText;
  ctx.textAlign = 'center';
  ctx.fillText(rateText, W - PAD - rateW / 2, listHeadY - 4);
  ctx.textAlign = 'left';

  // Hairline rule below heading
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 978);
  ctx.lineTo(W - PAD, 978);
  ctx.stroke();

  // 6. Available Blocks List (y: 996..)
  if (availableBlocks.length === 0) {
    drawRoundedRect(ctx, PAD, BLOCKS_START_Y, INNER_W, blocksAreaHeight, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#991B1B';
    ctx.font = '800 32px "Syne", sans-serif';
    ctx.fillText(
      isEs ? 'TODOS LOS BLOQUES FUERON RESERVADOS' : 'ALL BLOCKS HAVE BEEN RESERVED',
      W / 2,
      BLOCKS_START_Y + 96,
    );
    ctx.fillStyle = '#524D5C';
    ctx.font = '400 20px "IBM Plex Sans", sans-serif';
    ctx.fillText(
      isEs
        ? 'Escríbenos por WhatsApp para conocer la próxima cosecha disponible.'
        : 'Message us on WhatsApp to reserve from the next fresh harvest.',
      W / 2,
      BLOCKS_START_Y + 142,
    );
    ctx.textAlign = 'left';
  } else if (!useTwoCol) {
    // SINGLE-COLUMN PREMIUM BLOCK ROWS (1..6 blocks)
    availableBlocks.forEach((block, idx) => {
      const rowY = BLOCKS_START_Y + idx * (singleRowH + singleRowGap);
      const isStarter = idx === 0 && availableBlocks.length > 1;
      const priceText = formatBlockPrice(block.weight_g, pricePerGram);
      const cups = Math.max(1, Math.round(block.weight_g / 20));
      const ratio = block.weight_g / maxAvailWeight;

      // Row card surface
      drawRoundedRect(ctx, PAD, rowY, INNER_W, singleRowH, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isStarter ? theme.solid : 'rgba(18, 16, 22, 0.20)';
      ctx.lineWidth = isStarter ? 2 : 1.5;
      ctx.stroke();

      // Left category gradient accent strip
      ctx.fillStyle = createCategoryGradient(ctx, theme, PAD, rowY, PAD + 8, rowY + singleRowH);
      ctx.fillRect(PAD, rowY, 8, singleRowH);

      // Block ID badge
      const idBadgeX = PAD + 26;
      const idBadgeW = 132;
      const idBadgeH = 40;
      const idBadgeY = isStarter ? rowY + 14 : rowY + (singleRowH - idBadgeH) / 2;

      drawRoundedRect(ctx, idBadgeX, idBadgeY, idBadgeW, idBadgeH, 2);
      ctx.fillStyle = '#121016';
      ctx.fill();

      ctx.fillStyle = '#FAF9FC';
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(block.blockId, idBadgeX + idBadgeW / 2, idBadgeY + 27);

      if (isStarter) {
        const stY = idBadgeY + idBadgeH + 6;
        drawRoundedRect(ctx, idBadgeX, stY, idBadgeW, 24, 2);
        ctx.fillStyle = theme.softFill;
        ctx.fill();
        ctx.fillStyle = theme.pillText;
        ctx.font = '700 12.5px "IBM Plex Mono", monospace';
        ctx.fillText(isEs ? '★ PARA PROBAR' : '★ STARTER', idBadgeX + idBadgeW / 2, stY + 16);
      }
      ctx.textAlign = 'left';

      // Weight & Cups
      const weightX = idBadgeX + idBadgeW + 28;
      const midY = rowY + singleRowH / 2;

      ctx.fillStyle = '#121016';
      ctx.font = '800 38px "Syne", sans-serif';
      ctx.fillText(`${block.weight_g} g`, weightX, midY + 2);

      ctx.fillStyle = '#524D5C';
      ctx.font = '500 17px "IBM Plex Mono", monospace';
      ctx.fillText(
        `~${cups} ${isEs ? (cups === 1 ? 'taza' : 'tazas') : cups === 1 ? 'cup' : 'cups'} (20 g)`,
        weightX,
        midY + 28,
      );

      // Visual Weight Proportion Bar Graphic (center)
      const barX = PAD + 480;
      const barW = 240;
      const barH = 12;
      const barY = midY + 4;

      ctx.fillStyle = '#524D5C';
      ctx.font = '600 13.5px "IBM Plex Mono", monospace';
      ctx.fillText(
        isEs ? 'TAMAÑO DEL BLOQUE' : 'BLOCK SIZE',
        barX,
        barY - 12,
      );

      drawRoundedRect(ctx, barX, barY, barW, barH, 6);
      ctx.fillStyle = '#ECE9F2';
      ctx.fill();

      const fillW = Math.max(18, Math.round(barW * ratio));
      drawRoundedRect(ctx, barX, barY, fillW, barH, 6);
      ctx.fillStyle = createCategoryGradient(ctx, theme, barX, barY, barX + fillW, barY + barH);
      ctx.fill();

      // Price (right)
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.priceInk;
      ctx.font = '700 40px "IBM Plex Mono", monospace';
      ctx.fillText(priceText, W - PAD - 24, midY + 6);

      ctx.fillStyle = '#524D5C';
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      ctx.fillText('USD', W - PAD - 24, midY + 28);
      ctx.textAlign = 'left';
    });
  } else {
    // TWO-COLUMN GRID (7+ blocks)
    const colGap = 20;
    const cardW = (INNER_W - colGap) / 2; // 482
    const cardH = 96;
    const rowGap = 12;

    availableBlocks.forEach((block, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = PAD + col * (cardW + colGap);
      const cy = BLOCKS_START_Y + row * (cardH + rowGap);
      const isStarter = idx === 0;
      const priceText = formatBlockPrice(block.weight_g, pricePerGram);
      const cups = Math.max(1, Math.round(block.weight_g / 20));
      const ratio = block.weight_g / maxAvailWeight;

      drawRoundedRect(ctx, cx, cy, cardW, cardH, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isStarter ? theme.solid : 'rgba(18, 16, 22, 0.20)';
      ctx.lineWidth = isStarter ? 2 : 1.5;
      ctx.stroke();

      // Left accent
      ctx.fillStyle = createCategoryGradient(ctx, theme, cx, cy, cx + 7, cy + cardH);
      ctx.fillRect(cx, cy, 7, cardH);

      // Top row: ID pill + starter star on left, price on right
      const idX = cx + 20;
      const idY = cy + 14;
      const idW = 108;
      drawRoundedRect(ctx, idX, idY, idW, 30, 2);
      ctx.fillStyle = '#121016';
      ctx.fill();
      ctx.fillStyle = '#FAF9FC';
      ctx.font = '700 18px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(block.blockId, idX + idW / 2, idY + 21);
      ctx.textAlign = 'left';

      if (isStarter) {
        ctx.fillStyle = theme.pillText;
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.fillText(isEs ? '★ INICIO' : '★ START', idX + idW + 10, idY + 20);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = theme.priceInk;
      ctx.font = '700 30px "IBM Plex Mono", monospace';
      ctx.fillText(priceText, cx + cardW - 18, cy + 40);
      ctx.textAlign = 'left';

      // Bottom row: weight + cups + proportional mini bar
      ctx.fillStyle = '#121016';
      ctx.font = '800 25px "Syne", sans-serif';
      const weightStr = `${block.weight_g} g`;
      ctx.fillText(weightStr, idX, cy + 74);
      const wWidth = ctx.measureText(weightStr).width;

      ctx.fillStyle = '#524D5C';
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillText(`· ~${cups} ${isEs ? 'tazas' : 'cups'}`, idX + wWidth + 8, cy + 73);

      // Proportional weight bar at bottom right
      const barW = 128;
      const barH = 7;
      const barX = cx + cardW - 18 - barW;
      const barY = cy + 65;
      drawRoundedRect(ctx, barX, barY, barW, barH, 3.5);
      ctx.fillStyle = '#ECE9F2';
      ctx.fill();

      const fillW = Math.max(12, Math.round(barW * ratio));
      drawRoundedRect(ctx, barX, barY, fillW, barH, 3.5);
      ctx.fillStyle = createCategoryGradient(ctx, theme, barX, barY, barX + fillW, barY + barH);
      ctx.fill();
    });
  }

  // 7. Available Summary Strip
  if (availableBlocks.length > 0) {
    drawRoundedRect(ctx, PAD, summaryTop, INNER_W, summaryBarH, 3);
    ctx.fillStyle = theme.softFill;
    ctx.fill();
    ctx.strokeStyle = theme.softBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    const leftSummary = isEs
      ? `TOTAL DISPONIBLE: ${availableBlocks.length} ${availableBlocks.length === 1 ? 'BLOQUE' : 'BLOQUES'} · ${totalAvailGrams.toLocaleString('en-US')} g (~${totalAvailCups} tazas)`
      : `TOTAL AVAILABLE: ${availableBlocks.length} ${availableBlocks.length === 1 ? 'BLOCK' : 'BLOCKS'} · ${totalAvailGrams.toLocaleString('en-US')} g (~${totalAvailCups} cups)`;
    ctx.fillText(leftSummary, PAD + 20, summaryTop + 33);

    if (minAvailPrice) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#121016';
      ctx.font = '700 17px "IBM Plex Mono", monospace';
      ctx.fillText(
        isEs ? `DESDE ${minAvailPrice} USD` : `FROM ${minAvailPrice} USD`,
        W - PAD - 20,
        summaryTop + 33,
      );
      ctx.textAlign = 'left';
    }
  }

  // 8. Formula & Preparation Ritual Card (shown when space allows for a complete 9:16 editorial composition)
  if (showRitualCard) {
    const ritualY = afterSummaryY + 18;
    drawRoundedRect(ctx, PAD, ritualY, INNER_W, ritualCardH, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left 58%: Ingredients / Formula
    const fX = PAD + 24;
    const fW = 540;
    ctx.fillStyle = '#3B0764';
    ctx.font = '700 14.5px "IBM Plex Mono", monospace';
    ctx.fillText(isEs ? 'INGREDIENTES / FÓRMULA EXACTA' : 'INGREDIENTS / EXACT FORMULA', fX, ritualY + 34);

    ctx.fillStyle = '#121016';
    ctx.font = '400 18px "IBM Plex Sans", sans-serif';
    const fLines = wrapTextLines(ctx, lot.formula[lang] || lot.formula.es, fW, 4);
    fLines.forEach((line, idx) => {
      ctx.fillText(line, fX, ritualY + 62 + idx * 25);
    });

    // Vertical divider
    const divX = PAD + 590;
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(divX, ritualY + 20);
    ctx.lineTo(divX, ritualY + ritualCardH - 20);
    ctx.stroke();

    // Right 40%: Preparation / Dosing Guide
    const pX = divX + 24;
    const pW = PAD + INNER_W - pX - 20;
    ctx.fillStyle = '#065F46';
    ctx.font = '700 14.5px "IBM Plex Mono", monospace';
    ctx.fillText(isEs ? 'RITUAL DE PREPARACIÓN' : 'PREPARATION RITUAL', pX, ritualY + 34);

    const ritualMetric = '20 g · 180 ml · 72–75 °C';
    ctx.fillStyle = '#121016';
    fitSingleLineFont(
      ctx,
      ritualMetric,
      pW,
      '700',
      22,
      16,
      '"IBM Plex Mono", monospace',
    );
    ctx.fillText(ritualMetric, pX, ritualY + 70);

    ctx.fillStyle = '#524D5C';
    ctx.font = '400 16.5px "IBM Plex Sans", sans-serif';
    const prepText = isEs
      ? 'Partir 2 cdas. de trozos en agua o bebida vegetal caliente (sin hervir) y licuar o batir 20 s.'
      : 'Break 2 tbsp of chunks into hot water or plant milk (never boiling) and blend/whisk 20 s.';
    const pLines = wrapTextLines(ctx, prepText, pW, 3);
    pLines.forEach((line, idx) => {
      ctx.fillText(line, pX, ritualY + 102 + idx * 23);
    });
  }

  // 9. Dark Obsidian WhatsApp Footer (anchored to bottom)
  const footerY = H - FOOTER_H;
  ctx.fillStyle = '#121016';
  ctx.fillRect(0, footerY, W, FOOTER_H);

  // Top category-gradient accent bar on footer
  ctx.fillStyle = createCategoryGradient(ctx, theme, 0, footerY, W, footerY + 5);
  ctx.fillRect(0, footerY, W, 5);

  // Footer left content
  const fTextX = PAD;
  const fTextMaxW = INNER_W - 176;

  ctx.fillStyle = '#34D399';
  ctx.font = '700 15.5px "IBM Plex Mono", monospace';
  ctx.fillText(
    isEs ? '● RESERVA DIRECTA POR WHATSAPP' : '● DIRECT WHATSAPP RESERVATION',
    fTextX,
    footerY + 42,
  );

  const ctaText = isEs
    ? 'RESPONDE CON EL # DE BLOQUE PARA RESERVAR'
    : 'REPLY WITH THE BLOCK # TO RESERVE';
  ctx.fillStyle = '#FFFFFF';
  fitSingleLineFont(
    ctx,
    ctaText,
    fTextMaxW,
    '800',
    24,
    16,
    '"Syne", "Montserrat", sans-serif',
  );
  ctx.fillText(ctaText, fTextX, footerY + 80);

  const paymentsNote = isEs
    ? config.logistics?.paymentsSummaryEs || CONTENT.es.logistics.paymentsSummary
    : config.logistics?.paymentsSummaryEn || CONTENT.en.logistics.paymentsSummary;
  const shippingSnippet = isEs
    ? 'Envío Servientrega a todo el Ecuador'
    : 'Servientrega shipping across Ecuador';
  ctx.fillStyle = '#CFCBD9';
  ctx.font = '400 16px "IBM Plex Sans", sans-serif';
  const logisticsLines = wrapTextLines(
    ctx,
    `${shippingSnippet} · ${paymentsNote}`,
    fTextMaxW,
    2,
  );
  logisticsLines.forEach((line, idx) => {
    ctx.fillText(line, fTextX, footerY + 112 + idx * 22);
  });

  // Contact bar
  const phoneDisplay = formatWhatsAppPhoneDisplay(config.whatsappPhone);
  ctx.fillStyle = '#E9D5FF';
  ctx.font = '700 17.5px "IBM Plex Mono", monospace';
  ctx.fillText(
    `WA: ${phoneDisplay}   •   oropurpura.incatrailfoods.com`,
    fTextX,
    footerY + 178,
  );

  // Footer right QR code card
  const qrBoxW = 148;
  const qrBoxH = 166;
  const qrBoxX = W - PAD - qrBoxW;
  const qrBoxY = footerY + 23;

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.drawImage(qrCanvas, qrBoxX + 8, qrBoxY + 8, 132, 132);

  ctx.fillStyle = '#121016';
  ctx.font = '700 12.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    isEs ? 'VER TIENDA LIVE' : 'VIEW LIVE SHOP',
    qrBoxX + qrBoxW / 2,
    qrBoxY + 156,
  );
  ctx.textAlign = 'left';

  return canvas;
}

export async function generateLotWhatsAppImage(
  lot: InventoryLot,
  config: InventoryConfig,
  options: LotWhatsAppRenderOptions = {},
): Promise<LotWhatsAppImageResult> {
  const lang: Lang = options.lang ?? 'es';
  const canvas = await renderLotWhatsAppCanvas(lot, config, { lang });
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png'),
  );
  if (!blob) {
    throw new Error('No se pudo generar la imagen PNG del lote.');
  }
  const dataUrl = canvas.toDataURL('image/png');
  const availableCount = lot.blocks.filter((b) => b.status === 'disponible').length;

  return {
    blob,
    dataUrl,
    filename: getSafeFilename(lot, lang),
    width: canvas.width,
    height: canvas.height,
    availableCount,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export async function downloadLotWhatsAppPng(
  lot: InventoryLot,
  config: InventoryConfig,
  options: LotWhatsAppRenderOptions = {},
): Promise<void> {
  const result = await generateLotWhatsAppImage(lot, config, options);
  triggerBlobDownload(result.blob, result.filename);
}
