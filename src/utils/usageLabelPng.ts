import QRCode from 'qrcode';
import type { Lang } from '../types/inventory';
import {
  STICKER_FONT_BODY,
  STICKER_FONT_DISPLAY,
  STICKER_FONT_MONO,
  getStickerPalette,
  loadStickerCrestImage,
  type StickerPrintTheme,
} from './labelInkPalette';
import { resolveActiveWhatsAppPhone } from './whatsapp';

export type UsageLabelTheme = StickerPrintTheme;

export interface UsageLabelStep {
  num: string;
  title: string;
  body: string;
  accentKey: 'purple' | 'emerald' | 'ochre';
}

export interface UsageLabelDose {
  title: string;
  amount: string;
  measure: string;
  liquid: string;
  effect: string;
  accentKey: 'purple' | 'emerald' | 'ochre';
}

export interface UsageLabelCopy {
  brand: string;
  subtitle: string;
  badgeTop: string;
  badgeBottom: string;
  stepsKicker: string;
  steps: UsageLabelStep[];
  warningTitle: string;
  warningBody: string;
  dosesKicker: string;
  doses: UsageLabelDose[];
  storageLabel: string;
  storageBody: string;
  processTag: string;
  reorderPrompt: string;
  qrCaption: string;
  qrUrl: string;
  siteDisplay: string;
  whatsappDisplay: string;
}

export function formatUsageWhatsAppDisplay(rawPhone?: string): string {
  const digits = resolveActiveWhatsAppPhone(rawPhone);
  if (digits.startsWith('593') && digits.length === 12) {
    return `+593 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return `+${digits}`;
}

export function getUsageLabelCopy(lang: Lang, whatsappPhone?: string): UsageLabelCopy {
  const whatsappDisplay = formatUsageWhatsAppDisplay(whatsappPhone);
  const qrUrl = 'https://oropurpura.incatrailfoods.com/bloques';
  const siteDisplay = 'oropurpura.incatrailfoods.com/bloques';

  if (lang === 'en') {
    return {
      brand: 'ORO PÚRPURA',
      subtitle: 'HOW TO BREW LIVING CACAO',
      badgeTop: '30 SEC',
      badgeBottom: 'NO SCALE NEEDED',
      stepsKicker: '3-STEP PREPARATION',
      steps: [
        {
          num: '01',
          title: 'BREAK CHUNKS',
          body: 'Cleave the block with a kitchen knife into rough chunks and crumbles.',
          accentKey: 'purple',
        },
        {
          num: '02',
          title: 'MEASURE BY SPOON',
          body: 'Scoop 2 tablespoons (≈ 20 g) directly into your cup or blender.',
          accentKey: 'emerald',
        },
        {
          num: '03',
          title: 'WHISK 20–30 SEC (72–75 °C)',
          body: 'Pour 180 ml hot water (below boiling) and froth until velvety.',
          accentKey: 'ochre',
        },
      ],
      warningTitle: '⚠ DO NOT BOIL WATER (72–75 °C)',
      warningBody: 'Over 80 °C degrades living polyphenols and Amazonian botanicals.',
      dosesKicker: 'RECOMMENDED DOSES',
      doses: [
        {
          title: 'DAILY CUP',
          amount: '20 g',
          measure: '2 tbsp',
          liquid: '180 ml · 72–75 °C',
          effect: 'Clean focus 4–6 h',
          accentKey: 'purple',
        },
        {
          title: 'CEREMONIAL',
          amount: '40 g',
          measure: '4 tbsp',
          liquid: '200 ml · 72–75 °C',
          effect: 'Ritual & deep work',
          accentKey: 'emerald',
        },
        {
          title: 'DIRECT (EAT)',
          amount: '5–10 g',
          measure: '1 chunk',
          liquid: 'No water',
          effect: 'Melt slowly on palate',
          accentKey: 'ochre',
        },
      ],
      storageLabel: 'STORAGE:',
      storageBody:
        'Keep sealed in a cool, dry place (< 24 °C), away from sunlight. In warm climates, chill 20 min before breaking.',
      processTag: '0% FERMENTATION · 0% ROASTING · AMAZONIAN SYNERGY',
      reorderPrompt: 'Running low? Scan to order your next Zamora harvest:',
      qrCaption: 'ORDER BLOCK',
      qrUrl,
      siteDisplay,
      whatsappDisplay,
    };
  }

  return {
    brand: 'ORO PÚRPURA',
    subtitle: 'CÓMO PREPARAR TU CACAO VIVO',
    badgeTop: '30 SEG',
    badgeBottom: 'SIN BALANZA',
    stepsKicker: 'PREPARACIÓN EN 3 PASOS',
    steps: [
      {
        num: '01',
        title: 'PARTE TROZOS',
        body: 'Corta el bloque con cuchillo en trozos irregulares y migas.',
        accentKey: 'purple',
      },
      {
        num: '02',
        title: 'MIDE A CUCHARADAS',
        body: 'Coloca 2 cdas. soperas (≈ 20 g) en tu taza o licuadora.',
        accentKey: 'emerald',
      },
      {
        num: '03',
        title: 'BATE 20–30 SEG (72–75 °C)',
        body: 'Añade 180 ml de agua caliente sin hervir y bate hasta espumar.',
        accentKey: 'ochre',
      },
    ],
    warningTitle: '⚠ NO HERVIR EL AGUA (72–75 °C)',
    warningBody: 'Más de 80 °C degrada sus polifenoles vivos y aceites amazónicos.',
    dosesKicker: 'DOSIS RECOMENDADAS',
    doses: [
      {
        title: 'TAZA DIARIA',
        amount: '20 g',
        measure: '2 cdas.',
        liquid: '180 ml · 72–75 °C',
        effect: 'Enfoque limpio 4–6 h',
        accentKey: 'purple',
      },
      {
        title: 'CEREMONIAL',
        amount: '40 g',
        measure: '4 cdas.',
        liquid: '200 ml · 72–75 °C',
        effect: 'Ritual y creatividad',
        accentKey: 'emerald',
      },
      {
        title: 'DIRECTO (EAT)',
        amount: '5–10 g',
        measure: '1 trozo',
        liquid: 'Sin agua',
        effect: 'Funde lento en boca',
        accentKey: 'ochre',
      },
    ],
    storageLabel: 'CONSERVACIÓN:',
    storageBody:
      'Mantener cerrado en lugar fresco y seco (< 24 °C), lejos del sol. En clima cálido, refrigerar 20 min antes de partir.',
    processTag: '0% FERMENTACIÓN · 0% TUESTE · SINERGIA AMAZÓNICA',
    reorderPrompt: '¿Se acaba tu bloque? Escanea para pedir tu próxima cosecha:',
    qrCaption: 'PEDIR BLOQUE',
    qrUrl,
    siteDisplay,
    whatsappDisplay,
  };
}

async function ensureUsageLabelFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 44px "Montserrat"'),
      document.fonts.load('700 24px "Montserrat"'),
      document.fonts.load('600 22px "IBM Plex Sans"'),
      document.fonts.load('500 21px "IBM Plex Sans"'),
      document.fonts.load('700 26px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed with fallback fonts if font loading fails
  }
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

  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1] || '';
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[maxLines - 1] = `${last}…`;
  }

  return lines;
}

function splitFirstLineByWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): { firstLine: string; rest: string } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { firstLine: '', rest: '' };

  let firstLine = words[0];
  let idx = 1;
  while (idx < words.length) {
    const candidate = `${firstLine} ${words[idx]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      firstLine = candidate;
      idx += 1;
    } else {
      break;
    }
  }

  return {
    firstLine,
    rest: words.slice(idx).join(' '),
  };
}

function fitTextFontSize(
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

export async function renderUsageLabelCanvas(options: {
  lang: Lang;
  theme: UsageLabelTheme;
  whatsappPhone?: string;
}): Promise<HTMLCanvasElement> {
  await ensureUsageLabelFontsLoaded();

  const copy = getUsageLabelCopy(options.lang, options.whatsappPhone);
  const palette = getStickerPalette(options.theme);

  const size = 1200; // 10x10 cm @ 300 DPI
  const inset = 22;
  const pad = 50;
  const innerW = size - pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D para generar la instrucción 10×10.');
  }

  // Pure #FFFFFF background + thin gold outer hairline frame
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = palette.borderOuter;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  // Subtle corner L-accent ticks
  const tickLen = 18;
  ctx.lineWidth = 3.5;
  const corners: Array<{ x: number; y: number; dx: number; dy: number; color: string }> = [
    { x: inset, y: inset, dx: 1, dy: 1, color: palette.purple },
    { x: size - inset, y: inset, dx: -1, dy: 1, color: palette.emerald },
    { x: inset, y: size - inset, dx: 1, dy: -1, color: palette.emerald },
    { x: size - inset, y: size - inset, dx: -1, dy: -1, color: palette.purple },
  ];
  for (const c of corners) {
    ctx.strokeStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * tickLen, c.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(c.x, c.y + c.dy * tickLen);
    ctx.stroke();
  }

  // Top 3-color CMYK-balanced tri-stripe
  const stripeW = (size - (inset + 2) * 2) / 3;
  const stripeY = inset + 2;
  const stripeH = 7;
  palette.stripe.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.fillRect(inset + 2 + idx * stripeW, stripeY, Math.ceil(stripeW), stripeH);
  });

  // Band 1: Header (Crest + ORO PÚRPURA + Outlined Gold Badge)
  const crestImg = await loadStickerCrestImage(palette.purple);
  if (crestImg) {
    ctx.drawImage(crestImg, pad, 54, 50, 50);
  }

  const brandX = pad + 64;
  ctx.fillStyle = palette.purple;
  ctx.font = `800 44px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText(copy.brand, brandX, 90);

  const badgeW = 248;
  const badgeH = 74;
  const badgeX = size - pad - badgeW;
  const badgeY = 50;

  ctx.fillStyle = palette.ink;
  const subPx = fitTextFontSize(
    ctx,
    copy.subtitle,
    badgeX - brandX - 18,
    '700',
    20,
    15,
    STICKER_FONT_DISPLAY,
  );
  ctx.font = `700 ${subPx}px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText(copy.subtitle, brandX, 120);

  // Outlined right badge (#FFFFFF interior = 0% solid black box)
  ctx.fillStyle = palette.surface;
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeStyle = palette.goldStroke;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.gold;
  ctx.font = `800 24px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.badgeTop, badgeX + badgeW - 16, badgeY + 32);

  ctx.fillStyle = palette.purple;
  ctx.font = `700 18px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.badgeBottom, badgeX + badgeW - 16, badgeY + 60);
  ctx.textAlign = 'left';

  // Gold hairline header divider
  ctx.strokeStyle = palette.dividerGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, 148);
  ctx.lineTo(size - pad, 148);
  ctx.stroke();

  // Band 2: 3 Preparation Steps (3-color outlined squares)
  ctx.fillStyle = palette.muted;
  ctx.font = `700 20px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.stepsKicker, pad, 186);

  let stepY = 206;
  const stepRowH = 98;
  for (const step of copy.steps) {
    const strokeCol =
      step.accentKey === 'emerald'
        ? palette.emerald
        : step.accentKey === 'ochre'
          ? palette.goldStroke
          : palette.purple;
    const textCol =
      step.accentKey === 'emerald'
        ? palette.emerald
        : step.accentKey === 'ochre'
          ? palette.gold
          : palette.purple;

    const numSize = 62;
    ctx.fillStyle = palette.surface;
    ctx.fillRect(pad, stepY + 4, numSize, numSize);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad, stepY + 4, numSize, numSize);

    ctx.fillStyle = textCol;
    ctx.font = `800 27px ${STICKER_FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(step.num, pad + numSize / 2, stepY + 45);
    ctx.textAlign = 'left';

    const textX = pad + numSize + 20;
    const textW = innerW - numSize - 20;

    ctx.fillStyle = textCol;
    ctx.font = `800 24px ${STICKER_FONT_DISPLAY}`;
    ctx.fillText(step.title, textX, stepY + 25);

    ctx.fillStyle = palette.ink;
    ctx.font = `500 23px ${STICKER_FONT_BODY}`;
    const bodyLines = wrapTextLines(ctx, step.body, textW, 2);
    let bodyY = stepY + 56;
    for (const line of bodyLines) {
      ctx.fillText(line, textX, bodyY);
      bodyY += 28;
    }

    stepY += stepRowH;
  }

  // Band 3: Temperature Warning Strip (#FFFFFF interior + gold border & left accent bar)
  const warnY = 510;
  const warnH = 76;
  ctx.fillStyle = palette.surface;
  ctx.fillRect(pad, warnY, innerW, warnH);

  ctx.strokeStyle = palette.goldStroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, warnY, innerW, warnH);

  ctx.fillStyle = palette.goldStroke;
  ctx.fillRect(pad, warnY, 9, warnH);

  ctx.fillStyle = palette.gold;
  ctx.font = `800 22.5px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText(copy.warningTitle, pad + 24, warnY + 31);

  const warnBodyPx = fitTextFontSize(
    ctx,
    copy.warningBody,
    innerW - 36,
    '600',
    21,
    16,
    STICKER_FONT_BODY,
  );
  ctx.fillStyle = palette.ink;
  ctx.font = `600 ${warnBodyPx}px ${STICKER_FONT_BODY}`;
  ctx.fillText(copy.warningBody, pad + 24, warnY + 61);

  // Band 4: Recommended Doses (3 outlined cards with channel-matched top bar, title & liquid)
  ctx.fillStyle = palette.muted;
  ctx.font = `700 20px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.dosesKicker, pad, 622);

  const cardY = 638;
  const cardH = 192;
  const cardGap = 18;
  const cardW = (innerW - cardGap * 2) / 3;

  copy.doses.forEach((dose, idx) => {
    const cx = pad + idx * (cardW + cardGap);
    const cardStroke =
      dose.accentKey === 'emerald'
        ? palette.emerald
        : dose.accentKey === 'ochre'
          ? palette.goldStroke
          : palette.purple;
    const cardTextAccent =
      dose.accentKey === 'emerald'
        ? palette.emerald
        : dose.accentKey === 'ochre'
          ? palette.gold
          : palette.purple;

    ctx.fillStyle = palette.surface;
    ctx.fillRect(cx, cardY, cardW, cardH);

    ctx.strokeStyle = cardStroke;
    ctx.lineWidth = 1.75;
    ctx.strokeRect(cx, cardY, cardW, cardH);

    // Thin top bar inside card
    ctx.fillStyle = cardStroke;
    ctx.fillRect(cx, cardY, cardW, 6);

    const innerPad = 16;
    ctx.fillStyle = cardTextAccent;
    ctx.font = `800 19.5px ${STICKER_FONT_DISPLAY}`;
    ctx.fillText(dose.title, cx + innerPad, cardY + 36);

    ctx.fillStyle = palette.ink;
    const amountFontPx = dose.amount.length > 4 ? 34 : 40;
    ctx.font = `800 ${amountFontPx}px ${STICKER_FONT_DISPLAY}`;
    ctx.fillText(dose.amount, cx + innerPad, cardY + 86);
    const amountW = ctx.measureText(dose.amount).width;

    ctx.fillStyle = palette.muted;
    ctx.font = `700 19px ${STICKER_FONT_MONO}`;
    ctx.fillText(`· ${dose.measure}`, cx + innerPad + amountW + 8, cardY + 84);

    ctx.fillStyle = cardTextAccent;
    ctx.font = `700 19.5px ${STICKER_FONT_MONO}`;
    ctx.fillText(dose.liquid, cx + innerPad, cardY + 130);

    ctx.fillStyle = palette.ink;
    ctx.font = `500 19.5px ${STICKER_FONT_BODY}`;
    const [effectFit] = wrapTextLines(ctx, dose.effect, cardW - innerPad * 2, 1);
    if (effectFit) {
      ctx.fillText(effectFit, cx + innerPad, cardY + 166);
    }
  });

  // Band 5: Storage Note (#FFFFFF interior + gold border)
  const storageY = 848;
  const storageH = 84;
  ctx.fillStyle = palette.surface;
  ctx.fillRect(pad, storageY, innerW, storageH);

  ctx.strokeStyle = palette.goldStroke;
  ctx.lineWidth = 1.75;
  ctx.strokeRect(pad, storageY, innerW, storageH);

  ctx.fillStyle = palette.gold;
  ctx.font = `700 19.5px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.storageLabel, pad + 16, storageY + 33);
  const labelW = ctx.measureText(`${copy.storageLabel} `).width;

  ctx.fillStyle = palette.ink;
  ctx.font = `500 20.5px ${STICKER_FONT_BODY}`;
  const { firstLine, rest } = splitFirstLineByWords(ctx, copy.storageBody, innerW - 32 - labelW);
  ctx.fillText(firstLine, pad + 16 + labelW, storageY + 33);

  if (rest) {
    const secondLine = wrapTextLines(ctx, rest, innerW - 32, 1)[0] || '';
    if (secondLine) {
      ctx.fillText(secondLine, pad + 16, storageY + 65);
    }
  }

  // Band 6: Emerald Footer Divider + Process / Reorder Contact + Deep Forest QR
  const footerY = 954;
  ctx.strokeStyle = palette.dividerEmerald;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footerY);
  ctx.lineTo(size - pad, footerY);
  ctx.stroke();

  const qrSize = 150;
  const qrX = size - pad - qrSize;
  const qrY = footerY + 18;

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, copy.qrUrl, {
    width: qrSize,
    margin: 1,
    color: {
      dark: palette.qrInk,
      light: '#FFFFFF',
    },
  });
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
  ctx.strokeStyle = palette.qrInk;
  ctx.lineWidth = 2;
  ctx.strokeRect(qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = palette.gold;
  ctx.font = `700 18.5px ${STICKER_FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(copy.qrCaption, qrX + qrSize / 2, qrY + qrSize + 24);
  ctx.textAlign = 'left';

  const footerTextW = innerW - qrSize - 26;

  ctx.fillStyle = palette.emerald;
  const processPx = fitTextFontSize(
    ctx,
    copy.processTag,
    footerTextW,
    '700',
    19.5,
    15,
    STICKER_FONT_MONO,
  );
  ctx.font = `700 ${processPx}px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.processTag, pad, footerY + 38);

  ctx.fillStyle = palette.ink;
  ctx.font = `600 21.5px ${STICKER_FONT_BODY}`;
  const promptLines = wrapTextLines(ctx, copy.reorderPrompt, footerTextW, 2);
  let promptY = footerY + 72;
  for (const line of promptLines) {
    ctx.fillText(line, pad, promptY);
    promptY += 26;
  }

  ctx.fillStyle = palette.purple;
  ctx.font = `800 31px ${STICKER_FONT_MONO}`;
  ctx.fillText(`WA ${copy.whatsappDisplay}`, pad, Math.max(footerY + 138, promptY + 16));

  ctx.fillStyle = palette.muted;
  ctx.font = `600 20px ${STICKER_FONT_MONO}`;
  ctx.fillText(copy.siteDisplay, pad, footerY + 174);

  return canvas;
}

export async function downloadUsageLabelPng(options: {
  lang: Lang;
  theme: UsageLabelTheme;
  whatsappPhone?: string;
}): Promise<void> {
  const canvas = await renderUsageLabelCanvas(options);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png'),
  );
  if (!blob) {
    throw new Error('No se pudo generar el archivo PNG de la instrucción 10×10.');
  }

  const filename = `oro-purpura-instruccion-10x10-${options.lang}-${options.theme}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
