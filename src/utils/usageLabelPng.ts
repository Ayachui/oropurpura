import QRCode from 'qrcode';
import type { Lang } from '../types/inventory';
import { resolveActiveWhatsAppPhone } from './whatsapp';

export type UsageLabelTheme = 'brand' | 'thermal';

export interface UsageLabelStep {
  num: string;
  title: string;
  body: string;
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

const FONT_DISPLAY = '"Montserrat", "IBM Plex Sans", -apple-system, sans-serif';
const FONT_BODY = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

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
          body: 'Chop the block with a kitchen knife into small chunks or shavings.',
        },
        {
          num: '02',
          title: 'MEASURE BY SPOON',
          body: 'Add 2 tablespoons (≈ 20 g) directly into your cup or blender.',
        },
        {
          num: '03',
          title: 'WHISK 30 SEC (72–75 °C)',
          body: 'Pour 180 ml hot water (below boiling) and froth until creamy.',
        },
      ],
      warningTitle: '⚠ DO NOT BOIL WATER (72–75 °C)',
      warningBody: 'Over 80 °C degrades living antioxidants.',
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
        'Keep sealed in a cool, dry place (< 24 °C), away from sunlight. In warm climates, chill 20 min before chopping.',
      processTag: '0% FERMENTATION · 0% ROASTING · PEELED NIBS',
      reorderPrompt: 'Running low? Scan to order your next harvest block:',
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
        body: 'Corta el bloque con cuchillo en trozos pequeños o virutas.',
      },
      {
        num: '02',
        title: 'MIDE A CUCHARADAS',
        body: 'Coloca 2 cdas. soperas (≈ 20 g) en tu taza o licuadora.',
      },
      {
        num: '03',
        title: 'BATE 30 SEG (72–75 °C)',
        body: 'Añade 180 ml de agua caliente sin hervir y bate hasta espumar.',
      },
    ],
    warningTitle: '⚠ NO HERVIR EL AGUA (72–75 °C)',
    warningBody: 'Más de 80 °C destruye sus antioxidantes vivos.',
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
      'Mantener cerrado en lugar fresco y seco (< 24 °C), lejos del sol. En clima cálido, refrigerar 20 min antes de picar.',
    processTag: '0% FERMENTACIÓN · 0% TUESTE · GRANO PELADO',
    reorderPrompt: '¿Se acaba tu bloque? Escanea para pedir la próxima cosecha:',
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
      document.fonts.load('800 54px "Montserrat"'),
      document.fonts.load('800 44px "Montserrat"'),
      document.fonts.load('700 25px "Montserrat"'),
      document.fonts.load('600 24px "IBM Plex Sans"'),
      document.fonts.load('500 22px "IBM Plex Sans"'),
      document.fonts.load('700 28px "IBM Plex Mono"'),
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

export async function renderUsageLabelCanvas(options: {
  lang: Lang;
  theme: UsageLabelTheme;
  whatsappPhone?: string;
}): Promise<HTMLCanvasElement> {
  await ensureUsageLabelFontsLoaded();

  const copy = getUsageLabelCopy(options.lang, options.whatsappPhone);
  const isThermal = options.theme === 'thermal';

  const palette = isThermal
    ? {
        bg: '#FFFFFF',
        cardBg: '#FFFFFF',
        calloutBg: '#FFFFFF',
        ink: '#000000',
        muted: '#000000',
        border: '#000000',
        borderSoft: '#000000',
        purple: '#000000',
        emerald: '#000000',
        ochre: '#000000',
        badgeBg: '#000000',
        badgeInk: '#FFFFFF',
        badgeSubInk: '#FFFFFF',
      }
    : {
        bg: '#FAF9FC',
        cardBg: '#FFFFFF',
        calloutBg: '#EFEBF7',
        ink: '#121016',
        muted: '#524D5C',
        border: '#121016',
        borderSoft: 'rgba(18, 16, 22, 0.25)',
        purple: '#3B0764',
        emerald: '#065F46',
        ochre: '#9A6B16',
        badgeBg: '#121016',
        badgeInk: '#FFFFFF',
        badgeSubInk: '#E9D5FF',
      };

  const size = 1200; // 10x10 cm @ ~300 DPI
  const pad = 50;
  const innerW = size - pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D para generar la instrucción 10×10.');
  }

  // Background + outer border
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  // Top accent bar
  ctx.fillStyle = palette.purple;
  ctx.fillRect(10, 10, size - 20, 14);

  // Band 1: Header
  ctx.fillStyle = palette.purple;
  ctx.font = `800 54px ${FONT_DISPLAY}`;
  ctx.fillText(copy.brand, pad, 92);

  ctx.fillStyle = palette.ink;
  ctx.font = `700 24px ${FONT_DISPLAY}`;
  ctx.fillText(copy.subtitle, pad, 130);

  const badgeW = 286;
  const badgeH = 88;
  const badgeX = size - pad - badgeW;
  const badgeY = 48;
  ctx.fillStyle = palette.badgeBg;
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);

  ctx.fillStyle = palette.badgeInk;
  ctx.font = `800 28px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(copy.badgeTop, size - pad - 18, badgeY + 38);

  ctx.fillStyle = palette.badgeSubInk;
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.fillText(copy.badgeBottom, size - pad - 18, badgeY + 70);
  ctx.textAlign = 'left';

  // Header divider
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pad, 156);
  ctx.lineTo(size - pad, 156);
  ctx.stroke();

  // Band 2: 3 Preparation Steps
  ctx.fillStyle = palette.muted;
  ctx.font = `700 21px ${FONT_MONO}`;
  ctx.fillText(copy.stepsKicker, pad, 194);

  let stepY = 216;
  const stepRowH = 98;
  for (const step of copy.steps) {
    // Number square
    const numSize = 68;
    ctx.fillStyle = palette.badgeBg;
    ctx.fillRect(pad, stepY + 4, numSize, numSize);

    ctx.fillStyle = palette.badgeInk;
    ctx.font = `800 30px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(step.num, pad + numSize / 2, stepY + 48);
    ctx.textAlign = 'left';

    // Step title & body
    const textX = pad + numSize + 20;
    const textW = innerW - numSize - 20;

    ctx.fillStyle = palette.purple;
    ctx.font = `800 25px ${FONT_DISPLAY}`;
    ctx.fillText(step.title, textX, stepY + 26);

    ctx.fillStyle = palette.ink;
    ctx.font = `500 24px ${FONT_BODY}`;
    const bodyLines = wrapTextLines(ctx, step.body, textW, 2);
    let bodyY = stepY + 58;
    for (const line of bodyLines) {
      ctx.fillText(line, textX, bodyY);
      bodyY += 29;
    }

    stepY += stepRowH;
  }

  // Band 3: Temperature Warning Strip
  const warnY = 518;
  const warnH = 76;
  ctx.fillStyle = palette.calloutBg;
  ctx.fillRect(pad, warnY, innerW, warnH);

  ctx.strokeStyle = palette.purple;
  ctx.lineWidth = isThermal ? 3 : 2;
  ctx.strokeRect(pad, warnY, innerW, warnH);

  ctx.fillStyle = palette.purple;
  ctx.fillRect(pad, warnY, 10, warnH);

  ctx.fillStyle = palette.purple;
  ctx.font = `800 23px ${FONT_DISPLAY}`;
  ctx.fillText(copy.warningTitle, pad + 24, warnY + 32);

  ctx.fillStyle = palette.ink;
  ctx.font = `600 22px ${FONT_BODY}`;
  ctx.fillText(copy.warningBody, pad + 24, warnY + 61);

  // Band 4: Recommended Doses (3 Columns)
  ctx.fillStyle = palette.muted;
  ctx.font = `700 21px ${FONT_MONO}`;
  ctx.fillText(copy.dosesKicker, pad, 630);

  const cardY = 648;
  const cardH = 192;
  const cardGap = 18;
  const cardW = (innerW - cardGap * 2) / 3;

  copy.doses.forEach((dose, idx) => {
    const cx = pad + idx * (cardW + cardGap);
    const accent =
      dose.accentKey === 'emerald'
        ? palette.emerald
        : dose.accentKey === 'ochre'
          ? palette.ochre
          : palette.purple;

    ctx.fillStyle = palette.cardBg;
    ctx.fillRect(cx, cardY, cardW, cardH);

    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx, cardY, cardW, cardH);

    // Top bar inside card
    ctx.fillStyle = accent;
    ctx.fillRect(cx, cardY, cardW, 9);

    const innerPad = 16;
    ctx.fillStyle = accent;
    ctx.font = `800 20px ${FONT_DISPLAY}`;
    ctx.fillText(dose.title, cx + innerPad, cardY + 38);

    ctx.fillStyle = palette.ink;
    const amountFontPx = dose.amount.length > 4 ? 36 : 42;
    ctx.font = `800 ${amountFontPx}px ${FONT_DISPLAY}`;
    ctx.fillText(dose.amount, cx + innerPad, cardY + 88);
    const amountW = ctx.measureText(dose.amount).width;

    ctx.fillStyle = palette.muted;
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillText(`· ${dose.measure}`, cx + innerPad + amountW + 8, cardY + 86);

    ctx.fillStyle = palette.purple;
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillText(dose.liquid, cx + innerPad, cardY + 132);

    ctx.fillStyle = palette.ink;
    ctx.font = `500 20px ${FONT_BODY}`;
    const [effectFit] = wrapTextLines(ctx, dose.effect, cardW - innerPad * 2, 1);
    if (effectFit) {
      ctx.fillText(effectFit, cx + innerPad, cardY + 168);
    }
  });

  // Band 5: Storage Note
  const storageY = 858;
  const storageH = 84;
  ctx.fillStyle = palette.cardBg;
  ctx.fillRect(pad, storageY, innerW, storageH);

  ctx.strokeStyle = palette.borderSoft;
  ctx.lineWidth = isThermal ? 2.5 : 2;
  ctx.strokeRect(pad, storageY, innerW, storageH);

  ctx.fillStyle = palette.purple;
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.fillText(copy.storageLabel, pad + 16, storageY + 33);
  const labelW = ctx.measureText(`${copy.storageLabel} `).width;

  ctx.fillStyle = palette.ink;
  ctx.font = `500 21px ${FONT_BODY}`;
  const { firstLine, rest } = splitFirstLineByWords(ctx, copy.storageBody, innerW - 32 - labelW);
  ctx.fillText(firstLine, pad + 16 + labelW, storageY + 33);

  if (rest) {
    const secondLine = wrapTextLines(ctx, rest, innerW - 32, 1)[0] || '';
    if (secondLine) {
      ctx.fillText(secondLine, pad + 16, storageY + 66);
    }
  }

  // Band 6: Footer Divider + Process / Reorder Contact + QR
  const footerY = 960;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad, footerY);
  ctx.lineTo(size - pad, footerY);
  ctx.stroke();

  const qrSize = 152;
  const qrX = size - pad - qrSize;
  const qrY = footerY + 16;

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, copy.qrUrl, {
    width: qrSize,
    margin: 1,
    color: {
      dark: palette.border,
      light: palette.bg,
    },
  });
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = palette.ink;
  ctx.font = `700 19px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(copy.qrCaption, qrX + qrSize / 2, qrY + qrSize + 24);
  ctx.textAlign = 'left';

  const footerTextW = innerW - qrSize - 26;

  ctx.fillStyle = palette.emerald;
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.fillText(copy.processTag, pad, footerY + 38);

  ctx.fillStyle = palette.ink;
  ctx.font = `600 22px ${FONT_BODY}`;
  const promptLines = wrapTextLines(ctx, copy.reorderPrompt, footerTextW, 2);
  let promptY = footerY + 74;
  for (const line of promptLines) {
    ctx.fillText(line, pad, promptY);
    promptY += 27;
  }

  ctx.fillStyle = palette.purple;
  ctx.font = `800 32px ${FONT_MONO}`;
  ctx.fillText(`WA ${copy.whatsappDisplay}`, pad, footerY + 144);

  ctx.fillStyle = palette.muted;
  ctx.font = `600 21px ${FONT_MONO}`;
  ctx.fillText(copy.siteDisplay, pad, footerY + 178);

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
