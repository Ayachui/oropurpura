import QRCode from 'qrcode';
import type { LabDraftInput, LabEvaluation } from '../types/lab';
import {
  STICKER_FONT_BODY,
  STICKER_FONT_DISPLAY,
  STICKER_FONT_MONO,
  getStickerPalette,
  loadStickerCrestImage,
  type StickerPrintTheme,
} from './labelInkPalette';

export type LabLabelFormat = 'block_250' | 'powder_pouch' | 'rd_sample';
export type LabLabelLang = 'es' | 'en' | 'ru';

export interface LabLabelOptions {
  format: LabLabelFormat;
  lang: LabLabelLang;
  theme: StickerPrintTheme;
  batchCode?: string;
  netWeightG?: number;
  qrUrl?: string;
}

export const LAB_LABEL_SPECS: Record<
  LabLabelFormat,
  { widthPx: number; heightPx: number; mmLabel: string; titleRu: string }
> = {
  block_250: {
    widthPx: 1200,
    heightPx: 1200,
    mmLabel: '100 × 100 мм @ 300 DPI',
    titleRu: 'Блок пасты 250 г',
  },
  powder_pouch: {
    widthPx: 1181,
    heightPx: 827,
    mmLabel: '100 × 70 мм @ 300 DPI',
    titleRu: 'Банка / дой-пак порошка',
  },
  rd_sample: {
    widthPx: 827,
    heightPx: 591,
    mmLabel: '70 × 50 мм @ 300 DPI',
    titleRu: 'R&D Пробник / тест-лот',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.replace(/\u2014/g, '-').trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    } else {
      cur = next;
    }
  }
  if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (usedWords < words.length && lines.length > 0) {
    const last = lines[lines.length - 1]!;
    lines[lines.length - 1] = last.replace(/[.,;:\s]*$/, '') + '…';
  }
  return lines;
}

export async function renderLabLabelCanvas(
  draft: LabDraftInput,
  evaluation: LabEvaluation,
  opts: LabLabelOptions,
): Promise<HTMLCanvasElement> {
  const spec = LAB_LABEL_SPECS[opts.format];
  const canvas = document.createElement('canvas');
  canvas.width = spec.widthPx;
  canvas.height = spec.heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_2D_UNAVAILABLE');

  const p = getStickerPalette(opts.theme);
  const W = spec.widthPx;
  const H = spec.heightPx;
  const isRu = opts.lang === 'ru';
  const isEn = opts.lang === 'en';
  const isConsumer = opts.format !== 'rd_sample';
  const netG = opts.netWeightG ?? (opts.format === 'block_250' ? 250 : opts.format === 'powder_pouch' ? 150 : 50);
  const servings = Math.max(1, Math.round(netG / evaluation.servingSizeG));
  const code = opts.batchCode?.trim() || draft.almacenBatchId || `LAB-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`;
  const qrUrl = opts.qrUrl || `https://oropurpura.incatrailfoods.com/trace?lote=${encodeURIComponent(code)}`;

  // Pure white economical background
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // Outer fine frame + 3-color brand stripe
  const pad = opts.format === 'rd_sample' ? 24 : 38;
  ctx.strokeStyle = p.borderOuter;
  ctx.lineWidth = opts.format === 'rd_sample' ? 3 : 4;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

  const stripeH = opts.format === 'rd_sample' ? 8 : 12;
  const innerW = W - pad * 2 - 4;
  const segW = innerW / 3;
  p.stripe.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(pad + 2 + i * segW, pad + 2, segW + 1, stripeH);
  });

  // Load crest & QR in parallel
  const [crestImg, qrDataUrl] = await Promise.all([
    loadStickerCrestImage(p.purple).catch(() => null),
    QRCode.toDataURL(qrUrl, {
      width: opts.format === 'rd_sample' ? 150 : 210,
      margin: 1,
      color: { dark: p.qrInk, light: '#FFFFFF' },
    }).catch(() => ''),
  ]);

  let qrImg: HTMLImageElement | null = null;
  if (qrDataUrl) {
    qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = qrDataUrl;
    });
  }

  const contentX = pad + (opts.format === 'rd_sample' ? 22 : 34);
  const contentW = W - contentX * 2;
  let y = pad + stripeH + (opts.format === 'rd_sample' ? 26 : 36);

  // Header brand + crest
  if (crestImg) {
    const cs = opts.format === 'rd_sample' ? 48 : 66;
    ctx.drawImage(crestImg, contentX, y - 4, cs, cs);
  }
  const brandX = crestImg ? contentX + (opts.format === 'rd_sample' ? 60 : 82) : contentX;
  ctx.fillStyle = p.purple;
  ctx.font = `800 ${opts.format === 'rd_sample' ? 26 : 34}px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText('ORO PÚRPURA', brandX, y + (opts.format === 'rd_sample' ? 22 : 28));

  ctx.fillStyle = p.muted;
  ctx.font = `600 ${opts.format === 'rd_sample' ? 12 : 15}px ${STICKER_FONT_MONO}`;
  ctx.fillText(
    opts.format === 'rd_sample'
      ? `FLAVOR LAB OS 3.0 · R&D SAMPLE · ${code}`
      : isRu
        ? 'ЖИВОЕ ФИОЛЕТОВОЕ КАКАО · САМОРА-ЧИНЧИПЕ'
        : isEn
          ? 'LIVING PURPLE CACAO · ZAMORA-CHINCHIPE'
          : 'CACAO PÚRPURA VIVO · ZAMORA-CHINCHIPE',
    brandX,
    y + (opts.format === 'rd_sample' ? 42 : 52),
  );

  // Weight pill top right
  const badgeText = `${netG} g`;
  ctx.font = `700 ${opts.format === 'rd_sample' ? 26 : 34}px ${STICKER_FONT_MONO}`;
  const bw = ctx.measureText(badgeText).width + 28;
  const bh = opts.format === 'rd_sample' ? 44 : 56;
  ctx.strokeStyle = p.purple;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(contentX + contentW - bw, y - 2, bw, bh);
  ctx.fillStyle = p.ink;
  ctx.fillText(badgeText, contentX + contentW - bw + 14, y + (opts.format === 'rd_sample' ? 30 : 39));

  y += opts.format === 'rd_sample' ? 66 : 92;

  // Divider
  ctx.strokeStyle = p.dividerGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();
  y += opts.format === 'rd_sample' ? 24 : 38;

  // Product title
  ctx.fillStyle = p.ink;
  ctx.font = `800 ${opts.format === 'rd_sample' ? 28 : 42}px ${STICKER_FONT_DISPLAY}`;
  const titleLines = wrapCanvasText(ctx, draft.name || 'Oro Púrpura Micro-Lote', contentW, 2);
  for (const line of titleLines) {
    ctx.fillText(line, contentX, y);
    y += opts.format === 'rd_sample' ? 34 : 48;
  }

  // Format / Fraction / Actives bar
  const formatLine =
    opts.format === 'powder_pouch'
      ? isRu
        ? `ПОРОШОК FMAD · ${evaluation.cacaoPct.toFixed(0)}% КАКАО · ~${evaluation.bioavailability.epicatechinNominalMg} мг эпикатехина / ${evaluation.servingSizeG} г`
        : isEn
          ? `FMAD POWDER · ${evaluation.cacaoPct.toFixed(0)}% CACAO · ~${evaluation.bioavailability.epicatechinNominalMg} mg epicatechin / ${evaluation.servingSizeG} g`
          : `POLVO FMAD · ${evaluation.cacaoPct.toFixed(0)}% CACAO · ~${evaluation.bioavailability.epicatechinNominalMg} mg epicatequina / ${evaluation.servingSizeG} g`
      : opts.format === 'rd_sample'
        ? `${evaluation.productFormat.toUpperCase()} · ${evaluation.cacaoPct.toFixed(1)}% · SYNERGY ${evaluation.synergyIndex}/100 · COGS $${evaluation.economics.cogsPerKgUsd.toFixed(2)}/kg`
        : isRu
          ? `${evaluation.cacaoPct.toFixed(0)}% КАКАО · 0% ФЕРМЕНТАЦИИ · ≈ ${servings} ПОРЦИЙ (${evaluation.servingSizeG} г)`
          : isEn
            ? `${evaluation.cacaoPct.toFixed(0)}% CACAO · 0% FERMENTATION · ≈ ${servings} SERVINGS (${evaluation.servingSizeG} g)`
            : `${evaluation.cacaoPct.toFixed(0)}% CACAO · 0% FERMENTACIÓN · ≈ ${servings} TAZAS (${evaluation.servingSizeG} g)`;

  ctx.fillStyle = p.emerald;
  ctx.font = `700 ${opts.format === 'rd_sample' ? 14 : 18}px ${STICKER_FONT_MONO}`;
  ctx.fillText(formatLine, contentX, y + 6);
  y += opts.format === 'rd_sample' ? 28 : 42;

  // Clean Label Ingredients
  const ingredientsText = isRu
    ? evaluation.texts.ingredientsRu
    : isEn
      ? evaluation.texts.ingredientsEn
      : evaluation.texts.ingredientsEs;

  const ingHeading = isRu
    ? isConsumer && evaluation.hasPrivateLabOnly
      ? 'СОСТАВ (ПРИВАТНЫЕ R&D СКРЫТЫ):'
      : 'СОСТАВ:'
    : isEn
      ? 'INGREDIENTS:'
      : 'INGREDIENTES:';

  ctx.fillStyle = p.purple;
  ctx.font = `700 ${opts.format === 'rd_sample' ? 13 : 16}px ${STICKER_FONT_MONO}`;
  ctx.fillText(ingHeading, contentX, y);
  y += opts.format === 'rd_sample' ? 20 : 26;

  ctx.fillStyle = p.ink;
  ctx.font = `500 ${opts.format === 'rd_sample' ? 16 : 21}px ${STICKER_FONT_BODY}`;
  const ingLines = wrapCanvasText(
    ctx,
    ingredientsText,
    contentW - (qrImg ? (opts.format === 'rd_sample' ? 150 : 220) : 0),
    opts.format === 'block_250' ? 5 : 4,
  );
  for (const line of ingLines) {
    ctx.fillText(line, contentX, y);
    y += opts.format === 'rd_sample' ? 21 : 28;
  }

  // Right-side QR
  if (qrImg) {
    const qSize = opts.format === 'rd_sample' ? 130 : 185;
    const qx = contentX + contentW - qSize;
    const qy = H - pad - qSize - (opts.format === 'rd_sample' ? 40 : 54);
    ctx.strokeStyle = p.dividerEmerald;
    ctx.lineWidth = 2;
    ctx.strokeRect(qx - 6, qy - 6, qSize + 12, qSize + 12);
    ctx.drawImage(qrImg, qx, qy, qSize, qSize);
    ctx.fillStyle = p.muted;
    ctx.font = `600 ${opts.format === 'rd_sample' ? 11 : 13}px ${STICKER_FONT_MONO}`;
    ctx.fillText(
      opts.format === 'rd_sample' ? `QR · ${code}` : 'PASAPORTE / QR',
      qx,
      qy + qSize + 20,
    );
  }

  // Nutrition summary box
  const nut = evaluation.nutritionPer100g;
  const nutY = Math.max(y + 18, H - pad - (opts.format === 'rd_sample' ? 175 : opts.format === 'powder_pouch' ? 235 : 310));
  const nutW = contentW - (qrImg ? (opts.format === 'rd_sample' ? 165 : 225) : 0);

  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.6;
  const nutH = opts.format === 'rd_sample' ? 68 : 96;
  ctx.strokeRect(contentX, nutY, nutW, nutH);

  ctx.fillStyle = p.purple;
  ctx.font = `700 ${opts.format === 'rd_sample' ? 11 : 14}px ${STICKER_FONT_MONO}`;
  ctx.fillText(
    isRu ? `КБЖУ НА 100 г (порция ${evaluation.servingSizeG} г)` : `NUTRICIÓN / 100 g (porción ${evaluation.servingSizeG} g)`,
    contentX + 12,
    nutY + (opts.format === 'rd_sample' ? 18 : 24),
  );
  ctx.fillStyle = p.ink;
  ctx.font = `600 ${opts.format === 'rd_sample' ? 13 : 17}px ${STICKER_FONT_MONO}`;
  ctx.fillText(
    `${nut.kcal} kcal · ${isRu ? 'Ж' : 'G'} ${nut.fat}g · ${isRu ? 'Б' : 'P'} ${nut.protein}g · ${isRu ? 'У' : 'C'} ${nut.carbs}g`,
    contentX + 12,
    nutY + (opts.format === 'rd_sample' ? 40 : 52),
  );
  ctx.fillStyle = p.muted;
  ctx.font = `500 ${opts.format === 'rd_sample' ? 12 : 15}px ${STICKER_FONT_MONO}`;
  ctx.fillText(
    `${isRu ? 'Сахар' : 'Azúcar'} ${nut.sugars}g · ${isRu ? 'Клетч.' : 'Fibra'} ${nut.fiber}g · Na ${nut.sodiumMg}mg`,
    contentX + 12,
    nutY + (opts.format === 'rd_sample' ? 58 : 78),
  );

  // Bottom preparation & storage line
  const botY = nutY + nutH + (opts.format === 'rd_sample' ? 24 : 34);
  const prepText =
    opts.format === 'powder_pouch'
      ? isRu
        ? `Приготовление: ${evaluation.servingSizeG} г в 180 мл воды (72–75 °C) или раст. молока. Беречь от влаги!`
        : isEn
          ? `Prep: whisk ${evaluation.servingSizeG} g in 180 ml hot water (72–75 °C) or plant milk. Keep tightly sealed & dry.`
          : `Uso: batir ${evaluation.servingSizeG} g en 180 ml de agua (72–75 °C) o bebida vegetal. Mantener seco y sellado.`
      : opts.format === 'rd_sample'
        ? `Дата: ${new Date().toISOString().slice(0, 10)} · Фракция: ${evaluation.baseFractionId} · Жир ${evaluation.totalFatPct}% · Вкус G${draft.nibsSensory.bitterness}/T${draft.nibsSensory.astringency}/A${draft.nibsSensory.acidity}`
        : isRu
          ? `Приготовление: ${evaluation.servingSizeG} г в 180 мл воды (72–75 °C), взбить 30 с. Хранить в прохладе и сухости.`
          : isEn
            ? `Prep: shave ${evaluation.servingSizeG} g into 180 ml hot water (72–75 °C), whisk 30 s. Store cool & dry.`
            : `Uso: trocear ${evaluation.servingSizeG} g en 180 ml de agua (72–75 °C), batir 30 s. Conservar fresco y seco.`;

  ctx.fillStyle = p.ink;
  ctx.font = `500 ${opts.format === 'rd_sample' ? 12 : 16}px ${STICKER_FONT_BODY}`;
  const prepLines = wrapCanvasText(ctx, prepText, nutW, 3);
  prepLines.forEach((line, idx) => {
    ctx.fillText(line, contentX, botY + idx * (opts.format === 'rd_sample' ? 16 : 22));
  });

  // Footer micro-bar
  ctx.fillStyle = p.muted;
  ctx.font = `600 ${opts.format === 'rd_sample' ? 10 : 13}px ${STICKER_FONT_MONO}`;
  ctx.fillText(
    `LOTE: ${code}  ·  ${isRu ? 'САМОРА-ЧИНЧИПЕ, ЭКВАДОР' : 'ZAMORA-CHINCHIPE, ECUADOR'}`,
    contentX,
    H - pad - 18,
  );

  return canvas;
}

export async function downloadLabLabelPng(
  draft: LabDraftInput,
  evaluation: LabEvaluation,
  opts: LabLabelOptions,
): Promise<void> {
  const canvas = await renderLabLabelCanvas(draft, evaluation, opts);
  const dataUrl = canvas.toDataURL('image/png');
  const slug = (draft.name || 'lab-label')
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `oro-purpura-${opts.format}-${opts.lang}-${slug || 'label'}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
