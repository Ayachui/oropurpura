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

const FONT_DISPLAY = '"Montserrat", "IBM Plex Sans", -apple-system, sans-serif';
const FONT_BODY = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

const CATEGORY_THEMES: Record<LotCategoryId, CategoryCanvasTheme> = {
  clasico: {
    stops: ['#2D0B4E', '#5B21B6', '#7C3AED'],
    solid: '#5B21B6',
    priceInk: '#3B0764',
    softFill: 'rgba(91, 33, 182, 0.09)',
    softBorder: 'rgba(91, 33, 182, 0.30)',
    pillText: '#3B0764',
  },
  seleccion: {
    stops: ['#064E3B', '#0F766E', '#10B981'],
    solid: '#0F766E',
    priceInk: '#064E3B',
    softFill: 'rgba(15, 118, 110, 0.09)',
    softBorder: 'rgba(15, 118, 110, 0.32)',
    pillText: '#065F46',
  },
  reserva: {
    stops: ['#4C0519', '#9F1239', '#D97706'],
    solid: '#9F1239',
    priceInk: '#881337',
    softFill: 'rgba(159, 18, 57, 0.09)',
    softBorder: 'rgba(159, 18, 57, 0.30)',
    pillText: '#881337',
  },
  edicion: {
    stops: ['#1E1B4B', '#854D0E', '#CA8A04'],
    solid: '#854D0E',
    priceInk: '#713F12',
    softFill: 'rgba(161, 98, 7, 0.11)',
    softBorder: 'rgba(161, 98, 7, 0.34)',
    pillText: '#713F12',
  },
};

async function ensureCanvasFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 52px "Montserrat"'),
      document.fonts.load('700 30px "Montserrat"'),
      document.fonts.load('600 26px "Montserrat"'),
      document.fonts.load('700 28px "IBM Plex Sans"'),
      document.fonts.load('600 28px "IBM Plex Sans"'),
      document.fonts.load('500 26px "IBM Plex Sans"'),
      document.fonts.load('700 28px "IBM Plex Mono"'),
      document.fonts.load('600 24px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed with fallback fonts
  }
}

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
  const monthsEs = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const monthsEn = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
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

async function fetchImageViaObjectUrl(
  fetchUrl: string,
  mode: RequestMode = 'cors',
): Promise<HTMLImageElement | null> {
  const res = await fetch(fetchUrl, { mode });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType && !contentType.startsWith('image/')) return null;
  const blob = await res.blob();
  if (blob.size <= 0) return null;
  const objUrl = URL.createObjectURL(blob);
  try {
    return await loadImageElement(objUrl);
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

async function loadCanvasSafeImage(
  primaryUrl: string,
  fallbackUrl: string,
): Promise<HTMLImageElement | null> {
  const candidates = primaryUrl === fallbackUrl ? [primaryUrl] : [primaryUrl, fallbackUrl];

  for (const url of candidates) {
    if (!url) continue;
    const isExternal =
      /^https?:\/\//i.test(url) &&
      (typeof window === 'undefined' || !url.startsWith(window.location.origin));

    try {
      if (!isExternal || url.startsWith('data:')) {
        return await loadImageElement(url);
      }

      try {
        return await loadImageElement(url, 'anonymous');
      } catch {
        // Direct anonymous <img> failed (likely missing CORS headers on storage.googleapis.com)
      }

      const encoded = encodeURIComponent(url);
      const fetchAttempts: Array<{ target: string; mode: RequestMode }> = [
        { target: url, mode: 'cors' },
        { target: `/api/oropurpura/image-proxy?url=${encoded}`, mode: 'same-origin' },
        { target: `https://www.tzunki.com/api/oropurpura/image-proxy?url=${encoded}`, mode: 'cors' },
        { target: `https://wsrv.nl/?url=${encoded}`, mode: 'cors' },
      ];

      for (const attempt of fetchAttempts) {
        try {
          const img = await fetchImageViaObjectUrl(attempt.target, attempt.mode);
          if (img) return img;
        } catch {
          // Try next fetch strategy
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
    return `$${rounded3.toFixed(3)}/g`;
  }
  return `$${rounded2.toFixed(2)}/g`;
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
  ctx.lineWidth = 1.8;
  const step = 9;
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

  await ensureCanvasFontsLoaded();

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

  // High-legibility mobile geometry (minimum small text >= 22–26px on 1080px canvas)
  const W = 1080;
  const PAD = 38;
  const INNER_W = W - PAD * 2; // 1004
  const HERO_Y = 138;
  const HERO_H = 446;
  const PANEL_Y = HERO_Y + HERO_H + 20; // 604
  const PANEL_H = 318;
  const LIST_HEAD_Y = PANEL_Y + PANEL_H + 56; // 978
  const BLOCKS_START_Y = LIST_HEAD_Y + 34; // 1012
  const FOOTER_H = 250;

  const useTwoCol = availableBlocks.length >= 6;
  let blocksAreaHeight = 0;
  let singleRowH = 122;
  let singleRowGap = 14;
  const twoColCardH = 126;
  const twoColRowGap = 14;

  if (availableBlocks.length === 0) {
    blocksAreaHeight = 240;
  } else if (!useTwoCol) {
    if (availableBlocks.length <= 3) {
      singleRowH = 124;
      singleRowGap = 16;
    } else if (availableBlocks.length === 4) {
      singleRowH = 116;
      singleRowGap = 14;
    } else {
      singleRowH = 110;
      singleRowGap = 12;
    }
    blocksAreaHeight =
      availableBlocks.length * singleRowH +
      Math.max(0, availableBlocks.length - 1) * singleRowGap;
  } else {
    const gridRows = Math.ceil(availableBlocks.length / 2);
    blocksAreaHeight = gridRows * twoColCardH + Math.max(0, gridRows - 1) * twoColRowGap;
  }

  const summaryBarH = availableBlocks.length > 0 ? 66 : 0;
  const summaryTop = BLOCKS_START_Y + blocksAreaHeight + (availableBlocks.length > 0 ? 16 : 0);
  const afterSummaryY = summaryTop + summaryBarH;

  // Always show Ritual & Formula card when <= 4 blocks, or when space allows cleanly
  const baseH = 1920;
  const showRitualCard = availableBlocks.length > 0 && availableBlocks.length <= 4;
  const ritualCardH = showRitualCard ? 228 : 0;

  const requiredContentBottom = showRitualCard
    ? afterSummaryY + 18 + ritualCardH + 24
    : afterSummaryY + 26;

  const H = Math.max(baseH, requiredContentBottom + FOOTER_H);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  const artworkUrl = resolveLotImageUrl(lot, config);
  const storeUrl = buildStorefrontUrl(lot.lotId);
  const qrCanvas = document.createElement('canvas');

  const [heroImg, crestImg] = await Promise.all([
    loadCanvasSafeImage(artworkUrl, category.fallbackImage),
    loadImageElement(buildBrandCrestSvgDataUrl('#320A63')).catch(() => null),
    QRCode.toCanvas(qrCanvas, storeUrl, {
      width: 152,
      margin: 1,
      color: {
        dark: '#121016',
        light: '#FFFFFF',
      },
    }),
  ]);

  // 1. Background
  ctx.fillStyle = '#FAF9FC';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.85, 60, 10, W * 0.85, 60, 420);
  glow.addColorStop(0, theme.softFill);
  glow.addColorStop(1, 'rgba(250, 249, 252, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 420);

  ctx.fillStyle = createCategoryGradient(ctx, theme, 0, 0, W, 14);
  ctx.fillRect(0, 0, W, 14);

  // 2. Brand Masthead (Larger, crisp mobile labels)
  if (crestImg) {
    ctx.drawImage(crestImg, PAD, 30, 86, 86);
  }
  const brandTextX = crestImg ? PAD + 100 : PAD;
  ctx.fillStyle = '#3B0764';
  ctx.font = `800 44px ${FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', brandTextX, 74);

  ctx.fillStyle = '#524D5C';
  ctx.font = `600 24px ${FONT_BODY}`;
  ctx.fillText('ORIGEN 5300 · ZAMORA', brandTextX, 110);

  // Live stock pill (top right)
  const liveLabel =
    availableBlocks.length > 0
      ? isEs
        ? '● STOCK EN VIVO'
        : '● LIVE STOCK'
      : isEs
        ? '● AGOTADO'
        : '● SOLD OUT';
  ctx.font = `700 24px ${FONT_DISPLAY}`;
  const livePillW = ctx.measureText(liveLabel).width + 38;
  const livePillX = W - PAD - livePillW;
  const livePillY = 30;
  drawRoundedRect(ctx, livePillX, livePillY, livePillW, 46, 5);
  ctx.fillStyle =
    availableBlocks.length > 0 ? 'rgba(6, 95, 70, 0.12)' : 'rgba(153, 27, 27, 0.11)';
  ctx.fill();
  ctx.strokeStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.textAlign = 'center';
  ctx.fillText(liveLabel, livePillX + livePillW / 2, livePillY + 31);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#524D5C';
  ctx.font = `600 22px ${FONT_MONO}`;
  ctx.fillText(formatCurrentDateStamp(lang), W - PAD, 110);
  ctx.textAlign = 'left';

  // 3. Hero Artwork Banner
  const heroX = PAD;
  const heroW = INNER_W;

  ctx.save();
  drawRoundedRect(ctx, heroX, HERO_Y, heroW, HERO_H, 6);
  ctx.clip();

  if (heroImg) {
    drawImageCover(ctx, heroImg, heroX, HERO_Y, heroW, HERO_H);
  } else {
    ctx.fillStyle = createCategoryGradient(ctx, theme, heroX, HERO_Y, heroX + heroW, HERO_Y + HERO_H);
    ctx.fillRect(heroX, HERO_Y, heroW, HERO_H);
  }

  const topScrim = ctx.createLinearGradient(0, HERO_Y, 0, HERO_Y + 140);
  topScrim.addColorStop(0, 'rgba(18, 16, 22, 0.58)');
  topScrim.addColorStop(1, 'rgba(18, 16, 22, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(heroX, HERO_Y, heroW, 140);

  const botScrim = ctx.createLinearGradient(0, HERO_Y + HERO_H * 0.34, 0, HERO_Y + HERO_H);
  botScrim.addColorStop(0, 'rgba(18, 16, 22, 0)');
  botScrim.addColorStop(0.5, 'rgba(18, 16, 22, 0.75)');
  botScrim.addColorStop(1, 'rgba(18, 16, 22, 0.96)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(heroX, HERO_Y + HERO_H * 0.34, heroW, HERO_H * 0.66);

  // Category ribbon pill (top-left)
  const catLabel = `${category.stars} ${category.name[lang].toUpperCase()} · $${pricePerKg}/kg`;
  ctx.font = `800 25px ${FONT_DISPLAY}`;
  const catW = Math.min(heroW - 250, ctx.measureText(catLabel).width + 44);
  drawRoundedRect(ctx, heroX + 24, HERO_Y + 24, catW, 56, 5);
  ctx.fillStyle = createCategoryGradient(
    ctx,
    theme,
    heroX + 24,
    HERO_Y + 24,
    heroX + 24 + catW,
    HERO_Y + 80,
  );
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(catLabel, heroX + 46, HERO_Y + 61);

  // Lot ID badge (top-right)
  ctx.font = `700 27px ${FONT_MONO}`;
  const lotBadgeW = ctx.measureText(lot.lotId).width + 42;
  const lotBadgeX = heroX + heroW - 24 - lotBadgeW;
  drawRoundedRect(ctx, lotBadgeX, HERO_Y + 24, lotBadgeW, 56, 5);
  ctx.fillStyle = 'rgba(18, 16, 22, 0.90)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.40)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FAF9FC';
  ctx.textAlign = 'center';
  ctx.fillText(lot.lotId, lotBadgeX + lotBadgeW / 2, HERO_Y + 61);
  ctx.textAlign = 'left';

  // Lot Title & Terroir (Generous 27px terroir subtitle!)
  const harvestStr = resolveHarvestDate(lot.harvestDate, lang);
  const originStr = lot.origin[lang] || lot.origin.es;
  const terroirLine = `${originStr} · ${lot.altitude} · ${harvestStr}`;

  const { fontSize: titleFontSize, lines: titleLines } = fitWrappedTitle(
    ctx,
    lot.title[lang] || lot.title.es,
    heroW - 56,
    2,
    48,
    32,
    FONT_DISPLAY,
  );
  const titleLineH = Math.round(titleFontSize * 1.18);
  const originY = HERO_Y + HERO_H - 26;
  const titleBottomY = originY - 42;
  const titleStartY = titleBottomY - (titleLines.length - 1) * titleLineH;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${titleFontSize}px ${FONT_DISPLAY}`;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, heroX + 28, titleStartY + idx * titleLineH);
  });

  ctx.fillStyle = '#F3E8FF';
  fitSingleLineFont(ctx, terroirLine, heroW - 56, '600', 26, 21, FONT_BODY);
  const [fitTerroir] = wrapTextLines(ctx, terroirLine, heroW - 56, 1);
  if (fitTerroir) {
    ctx.fillText(fitTerroir, heroX + 28, originY);
  }
  ctx.restore();

  drawRoundedRect(ctx, heroX, HERO_Y, heroW, HERO_H, 6);
  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 4. Two-Column Summary & Graphics Row (Larger, phone-first texts!)
  const panelGap = 18;
  const leftW = (INNER_W - panelGap) / 2; // 493
  const rightW = leftW;
  const rightX = PAD + leftW + panelGap;

  // --- LEFT PANEL: Availability Graphic ---
  drawRoundedRect(ctx, PAD, PANEL_Y, leftW, PANEL_H, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 16, 22, 0.24)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = createCategoryGradient(ctx, theme, PAD, PANEL_Y, PAD + leftW, PANEL_Y + 6);
  ctx.fillRect(PAD, PANEL_Y, leftW, 6);

  const lPad = PAD + 22;
  const lInnerW = leftW - 44;

  ctx.fillStyle = '#524D5C';
  ctx.font = `700 23px ${FONT_DISPLAY}`;
  ctx.fillText(isEs ? 'DISPONIBILIDAD' : 'AVAILABILITY', lPad, PANEL_Y + 42);

  const bigCountStr = String(availableBlocks.length);
  ctx.fillStyle = '#121016';
  ctx.font = `800 66px ${FONT_DISPLAY}`;
  ctx.fillText(bigCountStr, lPad, PANEL_Y + 116);
  const bigCountW = ctx.measureText(bigCountStr).width;

  ctx.fillStyle = '#524D5C';
  ctx.font = `700 29px ${FONT_BODY}`;
  ctx.fillText(`/${lot.blocks.length} ${isEs ? 'disp.' : 'avail.'}`, lPad + bigCountW + 6, PANEL_Y + 111);

  ctx.textAlign = 'right';
  ctx.fillStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.font = `800 35px ${FONT_DISPLAY}`;
  ctx.fillText(
    availableBlocks.length > 0 ? `${totalAvailGrams.toLocaleString('en-US')} g` : '0 g',
    PAD + leftW - 22,
    PANEL_Y + 86,
  );
  ctx.fillStyle = '#524D5C';
  ctx.font = `600 25px ${FONT_BODY}`;
  ctx.fillText(
    availableBlocks.length > 0
      ? `~${totalAvailCups} ${isEs ? 'tazas' : 'cups'}`
      : isEs
        ? 'Agotado'
        : 'Sold out',
    PAD + leftW - 22,
    PANEL_Y + 118,
  );
  ctx.textAlign = 'left';

  // Segmented Proportional Bar
  const segY = PANEL_Y + 144;
  const segH = 38;
  const totalLotGrams = Math.max(
    1,
    allBlocksSorted.reduce((s, b) => s + b.weight_g, 0),
  );
  const segGap = allBlocksSorted.length > 10 ? 3 : 5;
  const usableSegW = Math.max(
    40,
    lInnerW - Math.max(0, allBlocksSorted.length - 1) * segGap,
  );

  const orderedForGauge = [
    ...allBlocksSorted.filter((b) => b.status === 'disponible'),
    ...allBlocksSorted.filter((b) => b.status === 'vendido'),
  ];

  let curX = lPad;
  orderedForGauge.forEach((b, i) => {
    const isLast = i === orderedForGauge.length - 1;
    const rawW = (b.weight_g / totalLotGrams) * usableSegW;
    const segW = isLast ? Math.max(6, lPad + lInnerW - curX) : Math.max(6, Math.round(rawW));

    drawRoundedRect(ctx, curX, segY, segW, segH, 3);
    if (b.status === 'disponible') {
      ctx.fillStyle = createCategoryGradient(ctx, theme, lPad, segY, lPad + lInnerW, segY + segH);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ECE9F2';
      ctx.fill();
      drawDiagonalHatch(ctx, curX, segY, segW, segH, 'rgba(82, 77, 92, 0.36)');
      ctx.strokeStyle = 'rgba(18, 16, 22, 0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(curX + 0.5, segY + 0.5, segW - 1, segH - 1);
    }
    curX += segW + segGap;
  });

  const availPct =
    lot.blocks.length > 0 ? Math.round((totalAvailGrams / totalLotGrams) * 100) : 0;
  const legY = segY + segH + 34;
  ctx.fillStyle = theme.solid;
  ctx.fillRect(lPad, legY - 16, 16, 16);
  ctx.fillStyle = '#121016';
  ctx.font = `600 24px ${FONT_BODY}`;
  ctx.fillText(isEs ? `Disp. ${availPct}%` : `Avail. ${availPct}%`, lPad + 24, legY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#524D5C';
  ctx.fillText(
    isEs ? `Vendido: ${soldCount}` : `Sold: ${soldCount}`,
    PAD + leftW - 22,
    legY,
  );
  ctx.textAlign = 'left';

  // Purity stamp bar (Single wide readable pill!)
  const purityY = PANEL_Y + PANEL_H - 60;
  drawRoundedRect(ctx, lPad, purityY, lInnerW, 44, 4);
  ctx.fillStyle = '#F4F2F7';
  ctx.fill();
  ctx.strokeStyle = 'rgba(59, 7, 100, 0.26)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const purityText = isEs
    ? '0% FERM. · 0% TUESTE · PELADO'
    : '0% FERM. · 0% ROAST · HULL-FREE';
  ctx.fillStyle = '#3B0764';
  fitSingleLineFont(ctx, purityText, lInnerW - 22, '700', 22, 18, FONT_DISPLAY);
  ctx.textAlign = 'center';
  ctx.fillText(purityText, lPad + lInnerW / 2, purityY + 30);
  ctx.textAlign = 'left';

  // --- RIGHT PANEL: Botanical Profile & Tasting Notes ---
  drawRoundedRect(ctx, rightX, PANEL_Y, rightW, PANEL_H, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 16, 22, 0.24)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#3B0764';
  ctx.fillRect(rightX, PANEL_Y, rightW, 6);

  const rPad = rightX + 22;
  const rInnerW = rightW - 44;

  ctx.fillStyle = '#524D5C';
  ctx.font = `700 23px ${FONT_DISPLAY}`;
  ctx.fillText(isEs ? 'PERFIL Y NOTAS' : 'TASTING PROFILE', rPad, PANEL_Y + 42);

  // Botanical highlight pills (1 crisp row, large 23px text!)
  const highlights = extractIngredientHighlights(
    lot.formula[lang] || lot.formula.es,
    lang,
    4,
  );
  let chipX = rPad;
  const chipY = PANEL_Y + 58;
  const chipH = 42;
  ctx.font = `600 22.5px ${FONT_BODY}`;

  for (const item of highlights) {
    const tw = ctx.measureText(item).width;
    const cw = tw + 24;
    if (chipX + cw > rPad + rInnerW) {
      break;
    }
    drawRoundedRect(ctx, chipX, chipY, cw, chipH, 4);
    ctx.fillStyle = theme.softFill;
    ctx.fill();
    ctx.strokeStyle = theme.softBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    ctx.fillText(item, chipX + 12, chipY + 29);
    chipX += cw + 8;
  }

  // Tasting notes (Generous 26px IBM Plex Sans — effortless on phones!)
  const tastingTop = highlights.length > 0 ? chipY + chipH + 34 : PANEL_Y + 80;
  ctx.fillStyle = '#121016';
  ctx.font = `500 25.5px ${FONT_BODY}`;
  const tastingLines = wrapTextLines(
    ctx,
    lot.tastingNotes[lang] || lot.tastingNotes.es,
    rInnerW,
    3,
  );
  tastingLines.forEach((line, idx) => {
    ctx.fillText(line, rPad, tastingTop + idx * 33);
  });

  // Bottom verification / telemetry pill
  const inca = lot.incaTrailLot;
  const telemetryParts: string[] = [];
  if (inca?.secondaryDryingTempC) {
    telemetryParts.push(`≤${inca.secondaryDryingTempC}°C`);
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
  if (telemetryParts.length === 1 && inca?.secondaryDryingTempC) {
    telemetryParts[0] = `${isEs ? 'Secado' : 'Dry'} ≤${inca.secondaryDryingTempC}°C`;
  }
  const bottomTag =
    telemetryParts.length > 0
      ? telemetryParts.join(' · ')
      : lot.tznk?.badge || 'VERIFICADO · INCA TRAIL FOODS';

  const teleY = PANEL_Y + PANEL_H - 60;
  drawRoundedRect(ctx, rPad, teleY, rInnerW, 44, 4);
  ctx.fillStyle = 'rgba(6, 95, 70, 0.09)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 95, 70, 0.30)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const teleRaw = `✓ ${bottomTag}`;
  ctx.fillStyle = '#065F46';
  fitSingleLineFont(ctx, teleRaw, rInnerW - 24, '700', 22, 14, FONT_BODY);
  const teleSafe = wrapTextLines(ctx, teleRaw, rInnerW - 24, 1)[0] || teleRaw;
  ctx.textAlign = 'center';
  ctx.fillText(teleSafe, rPad + rInnerW / 2, teleY + 30);
  ctx.textAlign = 'left';

  // 5. Available Blocks Section Header
  ctx.beginPath();
  ctx.arc(PAD + 9, LIST_HEAD_Y - 11, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = availableBlocks.length > 0 ? '#065F46' : '#991B1B';
  ctx.fill();

  ctx.fillStyle = '#121016';
  ctx.font = `800 33px ${FONT_DISPLAY}`;
  ctx.fillText(
    isEs ? 'BLOQUES DISPONIBLES' : 'AVAILABLE BLOCKS',
    PAD + 28,
    LIST_HEAD_Y,
  );

  // Rate pill on right
  const rateText = `$${pricePerKg}/kg · ${formatPerGramRate(pricePerGram)}`;
  ctx.font = `700 24px ${FONT_MONO}`;
  const rateW = ctx.measureText(rateText).width + 34;
  drawRoundedRect(ctx, W - PAD - rateW, LIST_HEAD_Y - 34, rateW, 46, 4);
  ctx.fillStyle = theme.softFill;
  ctx.fill();
  ctx.strokeStyle = theme.softBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = theme.pillText;
  ctx.textAlign = 'center';
  ctx.fillText(rateText, W - PAD - rateW / 2, LIST_HEAD_Y - 3);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#121016';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(PAD, LIST_HEAD_Y + 18);
  ctx.lineTo(W - PAD, LIST_HEAD_Y + 18);
  ctx.stroke();

  // 6. Available Blocks List
  if (availableBlocks.length === 0) {
    drawRoundedRect(ctx, PAD, BLOCKS_START_Y, INNER_W, blocksAreaHeight, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.24)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#991B1B';
    ctx.font = `800 36px ${FONT_DISPLAY}`;
    ctx.fillText(
      isEs ? 'LOTE AGOTADO ACTUALMENTE' : 'CURRENTLY SOLD OUT',
      W / 2,
      BLOCKS_START_Y + 106,
    );
    ctx.fillStyle = '#524D5C';
    ctx.font = `500 28px ${FONT_BODY}`;
    ctx.fillText(
      isEs
        ? 'Escríbenos por WhatsApp para la próxima cosecha.'
        : 'Message us on WhatsApp for the next fresh harvest.',
      W / 2,
      BLOCKS_START_Y + 160,
    );
    ctx.textAlign = 'left';
  } else if (!useTwoCol) {
    // SINGLE-COLUMN BOLD ROWS (1..5 blocks)
    availableBlocks.forEach((block, idx) => {
      const rowY = BLOCKS_START_Y + idx * (singleRowH + singleRowGap);
      const isStarter = idx === 0 && availableBlocks.length > 1;
      const priceText = formatBlockPrice(block.weight_g, pricePerGram);
      const cups = Math.max(1, Math.round(block.weight_g / 20));
      const ratio = block.weight_g / maxAvailWeight;

      drawRoundedRect(ctx, PAD, rowY, INNER_W, singleRowH, 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isStarter ? theme.solid : 'rgba(18, 16, 22, 0.22)';
      ctx.lineWidth = isStarter ? 2.5 : 1.6;
      ctx.stroke();

      ctx.fillStyle = createCategoryGradient(ctx, theme, PAD, rowY, PAD + 10, rowY + singleRowH);
      ctx.fillRect(PAD, rowY, 10, singleRowH);

      // Block ID badge
      const idBadgeX = PAD + 26;
      const idBadgeW = 160;
      const idBadgeH = 50;
      const idBadgeY = isStarter ? rowY + 14 : rowY + (singleRowH - idBadgeH) / 2;

      drawRoundedRect(ctx, idBadgeX, idBadgeY, idBadgeW, idBadgeH, 4);
      ctx.fillStyle = '#121016';
      ctx.fill();

      ctx.fillStyle = '#FAF9FC';
      ctx.font = `700 30px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(block.blockId, idBadgeX + idBadgeW / 2, idBadgeY + 36);

      if (isStarter) {
        const stY = idBadgeY + idBadgeH + 8;
        drawRoundedRect(ctx, idBadgeX, stY, idBadgeW, 34, 4);
        ctx.fillStyle = theme.softFill;
        ctx.fill();
        ctx.fillStyle = theme.pillText;
        ctx.font = `700 20px ${FONT_DISPLAY}`;
        ctx.fillText(isEs ? '★ INICIO' : '★ STARTER', idBadgeX + idBadgeW / 2, stY + 24);
      }
      ctx.textAlign = 'left';

      // Weight & Cups (Big & legible!)
      const weightX = idBadgeX + idBadgeW + 28;
      const midY = rowY + singleRowH / 2;

      ctx.fillStyle = '#121016';
      ctx.font = `800 48px ${FONT_DISPLAY}`;
      ctx.fillText(`${block.weight_g} g`, weightX, midY + 4);

      ctx.fillStyle = '#524D5C';
      ctx.font = `600 26px ${FONT_BODY}`;
      ctx.fillText(
        `~${cups} ${isEs ? (cups === 1 ? 'taza' : 'tazas') : cups === 1 ? 'cup' : 'cups'}`,
        weightX,
        midY + 38,
      );

      // Visual Weight Proportion Bar Graphic
      const barX = PAD + 494;
      const barW = 190;
      const barH = 16;
      const barY = midY + 6;

      ctx.fillStyle = '#524D5C';
      ctx.font = `700 20px ${FONT_DISPLAY}`;
      ctx.fillText(isEs ? 'TAMAÑO' : 'SIZE', barX, barY - 12);

      drawRoundedRect(ctx, barX, barY, barW, barH, 8);
      ctx.fillStyle = '#ECE9F2';
      ctx.fill();

      const fillW = Math.max(24, Math.round(barW * ratio));
      drawRoundedRect(ctx, barX, barY, fillW, barH, 8);
      ctx.fillStyle = createCategoryGradient(ctx, theme, barX, barY, barX + fillW, barY + barH);
      ctx.fill();

      // Big unmissable Price (right)
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.priceInk;
      ctx.font = `800 54px ${FONT_DISPLAY}`;
      ctx.fillText(priceText, W - PAD - 24, midY + 8);

      ctx.fillStyle = '#524D5C';
      ctx.font = `700 22px ${FONT_MONO}`;
      ctx.fillText('USD', W - PAD - 24, midY + 38);
      ctx.textAlign = 'left';
    });
  } else {
    // TWO-COLUMN GRID (6+ blocks — large, crisp mobile texts!)
    const colGap = 18;
    const cardW = (INNER_W - colGap) / 2; // 493

    availableBlocks.forEach((block, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = PAD + col * (cardW + colGap);
      const cy = BLOCKS_START_Y + row * (twoColCardH + twoColRowGap);
      const isStarter = idx === 0;
      const priceText = formatBlockPrice(block.weight_g, pricePerGram);
      const cups = Math.max(1, Math.round(block.weight_g / 20));
      const ratio = block.weight_g / maxAvailWeight;

      drawRoundedRect(ctx, cx, cy, cardW, twoColCardH, 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isStarter ? theme.solid : 'rgba(18, 16, 22, 0.22)';
      ctx.lineWidth = isStarter ? 2.4 : 1.6;
      ctx.stroke();

      ctx.fillStyle = createCategoryGradient(ctx, theme, cx, cy, cx + 9, cy + twoColCardH);
      ctx.fillRect(cx, cy, 9, twoColCardH);

      // Top row: ID pill + bold price
      const idX = cx + 20;
      const idY = cy + 14;
      const idW = 136;
      drawRoundedRect(ctx, idX, idY, idW, 40, 4);
      ctx.fillStyle = '#121016';
      ctx.fill();
      ctx.fillStyle = '#FAF9FC';
      ctx.font = `700 25px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(block.blockId, idX + idW / 2, idY + 29);
      ctx.textAlign = 'left';

      if (isStarter) {
        ctx.fillStyle = theme.pillText;
        ctx.font = `700 20px ${FONT_DISPLAY}`;
        ctx.fillText(isEs ? '★ INICIO' : '★ START', idX + idW + 10, idY + 28);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = theme.priceInk;
      ctx.font = `800 42px ${FONT_DISPLAY}`;
      ctx.fillText(priceText, cx + cardW - 18, cy + 50);
      ctx.textAlign = 'left';

      // Bottom row: bold weight + larger cups + proportional bar
      ctx.fillStyle = '#121016';
      ctx.font = `800 36px ${FONT_DISPLAY}`;
      const weightStr = `${block.weight_g} g`;
      ctx.fillText(weightStr, idX, cy + 102);
      const wWidth = ctx.measureText(weightStr).width;

      ctx.fillStyle = '#524D5C';
      ctx.font = `600 24px ${FONT_BODY}`;
      ctx.fillText(`· ~${cups} ${isEs ? 'tazas' : 'cups'}`, idX + wWidth + 10, cy + 101);

      const barW = 104;
      const barH = 10;
      const barX = cx + cardW - 18 - barW;
      const barY = cy + 88;
      drawRoundedRect(ctx, barX, barY, barW, barH, 5);
      ctx.fillStyle = '#ECE9F2';
      ctx.fill();

      const fillW = Math.max(14, Math.round(barW * ratio));
      drawRoundedRect(ctx, barX, barY, fillW, barH, 5);
      ctx.fillStyle = createCategoryGradient(ctx, theme, barX, barY, barX + fillW, barY + barH);
      ctx.fill();
    });
  }

  // 7. Available Summary Strip
  if (availableBlocks.length > 0) {
    drawRoundedRect(ctx, PAD, summaryTop, INNER_W, summaryBarH, 5);
    ctx.fillStyle = theme.softFill;
    ctx.fill();
    ctx.strokeStyle = theme.softBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = theme.pillText;
    const leftSummary = isEs
      ? `TOTAL: ${availableBlocks.length} ${availableBlocks.length === 1 ? 'BLOQUE' : 'BLOQUES'} · ${totalAvailGrams.toLocaleString('en-US')} g (~${totalAvailCups} tazas)`
      : `TOTAL: ${availableBlocks.length} ${availableBlocks.length === 1 ? 'BLOCK' : 'BLOCKS'} · ${totalAvailGrams.toLocaleString('en-US')} g (~${totalAvailCups} cups)`;
    fitSingleLineFont(ctx, leftSummary, INNER_W - 260, '700', 25, 20, FONT_DISPLAY);
    ctx.fillText(leftSummary, PAD + 22, summaryTop + 42);

    if (minAvailPrice) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#121016';
      ctx.font = `800 26px ${FONT_DISPLAY}`;
      ctx.fillText(
        isEs ? `DESDE ${minAvailPrice}` : `FROM ${minAvailPrice}`,
        W - PAD - 22,
        summaryTop + 42,
      );
      ctx.textAlign = 'left';
    }
  }

  // 8. Formula & Preparation Ritual Card (Generous phone-legible 25px body!)
  if (showRitualCard) {
    const ritualY = afterSummaryY + 18;
    drawRoundedRect(ctx, PAD, ritualY, INNER_W, ritualCardH, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const fX = PAD + 24;
    const fW = 540;
    ctx.fillStyle = '#3B0764';
    ctx.font = `700 23px ${FONT_DISPLAY}`;
    ctx.fillText(isEs ? 'FÓRMULA EXACTA' : 'EXACT FORMULA', fX, ritualY + 40);

    ctx.fillStyle = '#121016';
    ctx.font = `500 25px ${FONT_BODY}`;
    const fLines = wrapTextLines(ctx, lot.formula[lang] || lot.formula.es, fW, 4);
    fLines.forEach((line, idx) => {
      ctx.fillText(line, fX, ritualY + 78 + idx * 34);
    });

    const divX = PAD + 584;
    ctx.strokeStyle = 'rgba(18, 16, 22, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(divX, ritualY + 22);
    ctx.lineTo(divX, ritualY + ritualCardH - 22);
    ctx.stroke();

    const pX = divX + 24;
    const pW = PAD + INNER_W - pX - 20;
    ctx.fillStyle = '#065F46';
    ctx.font = `700 23px ${FONT_DISPLAY}`;
    ctx.fillText(isEs ? 'PREPARACIÓN' : 'PREPARATION', pX, ritualY + 40);

    const ritualMetric = '20 g · 180 ml · 72–75 °C';
    ctx.fillStyle = '#121016';
    fitSingleLineFont(ctx, ritualMetric, pW, '800', 28, 22, FONT_DISPLAY);
    ctx.fillText(ritualMetric, pX, ritualY + 82);

    ctx.fillStyle = '#524D5C';
    ctx.font = `500 24.5px ${FONT_BODY}`;
    const prepText = isEs
      ? '2 cdas. de trozos en agua caliente (sin hervir) y batir 20 s.'
      : '2 tbsp of chunks in hot water (never boiling), whisk 20 s.';
    const pLines = wrapTextLines(ctx, prepText, pW, 3);
    pLines.forEach((line, idx) => {
      ctx.fillText(line, pX, ritualY + 124 + idx * 33);
    });
  }

  // 9. Dark Obsidian WhatsApp Footer (Enlarged, crystal-clear phone copy)
  const footerY = H - FOOTER_H;
  ctx.fillStyle = '#121016';
  ctx.fillRect(0, footerY, W, FOOTER_H);

  ctx.fillStyle = createCategoryGradient(ctx, theme, 0, footerY, W, footerY + 6);
  ctx.fillRect(0, footerY, W, 6);

  const fTextX = PAD;
  const fTextMaxW = INNER_W - 200;

  ctx.fillStyle = '#34D399';
  ctx.font = `700 23px ${FONT_DISPLAY}`;
  ctx.fillText(
    isEs ? '● RESERVA DIRECTA POR WHATSAPP' : '● DIRECT WHATSAPP ORDER',
    fTextX,
    footerY + 48,
  );

  const ctaText = isEs
    ? 'RESPONDE CON EL # DE BLOQUE PARA RESERVAR'
    : 'REPLY WITH THE BLOCK # TO RESERVE';
  ctx.fillStyle = '#FFFFFF';
  fitSingleLineFont(ctx, ctaText, fTextMaxW, '800', 33, 24, FONT_DISPLAY);
  ctx.fillText(ctaText, fTextX, footerY + 94);

  const paymentsNote = isEs
    ? config.logistics?.paymentsSummaryEs || CONTENT.es.logistics.paymentsSummary
    : config.logistics?.paymentsSummaryEn || CONTENT.en.logistics.paymentsSummary;
  const shippingSnippet = isEs
    ? 'Envío Servientrega a todo el Ecuador'
    : 'Servientrega shipping across Ecuador';
  ctx.fillStyle = '#DCD8E8';
  ctx.font = `500 24.5px ${FONT_BODY}`;
  const logisticsLines = wrapTextLines(
    ctx,
    `${shippingSnippet} · ${paymentsNote}`,
    fTextMaxW,
    2,
  );
  logisticsLines.forEach((line, idx) => {
    ctx.fillText(line, fTextX, footerY + 136 + idx * 31);
  });

  const phoneDisplay = formatWhatsAppPhoneDisplay(config.whatsappPhone);
  const contactStr = `WA ${phoneDisplay} · oropurpura.incatrailfoods.com`;
  ctx.fillStyle = '#E9D5FF';
  fitSingleLineFont(ctx, contactStr, fTextMaxW, '700', 25, 20, FONT_MONO);
  ctx.fillText(contactStr, fTextX, footerY + 218);

  // Right QR Code Card
  const qrBoxW = 176;
  const qrBoxH = 200;
  const qrBoxX = W - PAD - qrBoxW;
  const qrBoxY = footerY + 26;

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.drawImage(qrCanvas, qrBoxX + 12, qrBoxY + 12, 152, 152);

  ctx.fillStyle = '#121016';
  ctx.font = `700 20px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    isEs ? 'VER TIENDA' : 'VIEW SHOP',
    qrBoxX + qrBoxW / 2,
    qrBoxY + 188,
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
