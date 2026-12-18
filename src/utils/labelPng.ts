import QRCode from 'qrcode';
import type {
  InventoryBlock,
  InventoryConfig,
  InventoryLot,
  Lang,
} from '../types/inventory';
import {
  STICKER_FONT_BODY,
  STICKER_FONT_DISPLAY,
  STICKER_FONT_MONO,
  getCategoryPrintAccent,
  getStickerPalette,
  loadStickerCrestImage,
  type StickerPrintTheme,
} from './labelInkPalette';
import { resolveLotCategory, type LotCategoryMeta } from './lotCategories';
import { formatBlockPrice, resolveLotPricePerGram } from './whatsapp';

export interface BlockLabelOptions {
  lang?: Lang;
  theme?: StickerPrintTheme;
  showPrice?: boolean;
}

export interface BlockLabelData {
  lang: Lang;
  theme: StickerPrintTheme;
  showPrice: boolean;
  brand: string;
  subbrand: string;
  lotId: string;
  blockId: string;
  blockSequence: string;
  editionLabel: string;
  category: LotCategoryMeta;
  categoryAccent: string;
  categoryPillText: string;
  title: string;
  altitude: string;
  weightGrams: number;
  servingsCount: number;
  servingsLabel: string;
  priceFormatted: string;
  weightKicker: string;
  processLine1: string;
  processLine2: string;
  qrTitle: string;
  qrSub: string;
  ingredientsKicker: string;
  formula: string;
  notesLabel: string;
  tastingNotes: string;
  originLabel: string;
  originValue: string;
  prepLabel: string;
  prepValue: string;
  storageLabel: string;
  storageValue: string;
  traceUrl: string;
}

function cleanStickerText(raw: string | undefined): string {
  return (raw || '').replace(/\u2014/g, '-').replace(/\u00AD/g, '').trim();
}

export function buildBlockTraceUrl(lotId: string, blockId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? window.location.origin
      : 'https://oropurpura.incatrailfoods.com';
  const params = new URLSearchParams({
    lote: lotId,
    bloque: blockId,
  });
  return `${origin}/trace?${params.toString()}`;
}

export function buildBlockLabelData(
  lot: InventoryLot,
  block: InventoryBlock,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  options?: BlockLabelOptions,
): BlockLabelData {
  const lang: Lang = options?.lang ?? 'es';
  const theme: StickerPrintTheme = options?.theme ?? 'brand';
  const showPrice: boolean = options?.showPrice ?? true;

  const category = resolveLotCategory(lot, config);
  const categoryAccent = getCategoryPrintAccent(category.id, theme);
  const categoryPillText = cleanStickerText(
    `${category.stars} ${(category.name[lang] || category.name.es).toUpperCase()}`,
  );

  const totalBlocks = Math.max(1, lot.blocks.length);
  const foundIdx = lot.blocks.findIndex((b) => b.blockId === block.blockId);
  const seqNum = foundIdx >= 0 ? foundIdx + 1 : 1;
  const blockSequence = `${seqNum}/${totalBlocks}`;

  const lotPricePerGram = resolveLotPricePerGram(lot, config);
  const priceFormatted = formatBlockPrice(block.weight_g, lotPricePerGram);
  const servingsCount = Math.max(1, Math.round(block.weight_g / 20));

  const harvestRaw =
    typeof lot.harvestDate === 'string'
      ? lot.harvestDate
      : lot.harvestDate[lang] || lot.harvestDate.es;
  const harvestLabel = cleanStickerText(harvestRaw);
  const originName = cleanStickerText(
    lot.incaTrailLot?.community || lot.origin[lang] || lot.origin.es,
  );
  const rawBatchCode = cleanStickerText(lot.incaTrailLot?.sourceBatchId);
  const distinctBatch =
    rawBatchCode && rawBatchCode.toUpperCase() !== lot.lotId.trim().toUpperCase();

  const title = cleanStickerText(lot.title[lang] || lot.title.es);
  const altitude = cleanStickerText(lot.altitude) || '700–1,400 m s.n.m.';
  const formula = cleanStickerText(lot.formula[lang] || lot.formula.es);
  const tastingNotes = cleanStickerText(
    lot.tastingNotes?.[lang] || lot.tastingNotes?.es || '',
  );

  const isEn = lang === 'en';

  return {
    lang,
    theme,
    showPrice,
    brand: 'ORO PÚRPURA',
    subbrand: isEn
      ? 'LIVING PURPLE CACAO · ZAMORA-CHINCHIPE'
      : 'CACAO PÚRPURA VIVO · ZAMORA-CHINCHIPE',
    lotId: cleanStickerText(lot.lotId),
    blockId: cleanStickerText(block.blockId),
    blockSequence,
    editionLabel: isEn
      ? `EDITION OF ${totalBlocks} ${totalBlocks === 1 ? 'BLOCK' : 'BLOCKS'}`
      : `EDICIÓN ${totalBlocks} ${totalBlocks === 1 ? 'BLOQUE' : 'BLOQUES'}`,
    category,
    categoryAccent,
    categoryPillText,
    title,
    altitude,
    weightGrams: block.weight_g,
    servingsCount,
    servingsLabel: isEn
      ? `≈ ${servingsCount} ${servingsCount === 1 ? 'cup' : 'cups'} (20 g)`
      : `≈ ${servingsCount} ${servingsCount === 1 ? 'taza' : 'tazas'} (20 g)`,
    priceFormatted,
    weightKicker: isEn ? 'ACTUAL NET WEIGHT' : 'PESO NETO REAL',
    processLine1: isEn
      ? '0% FERMENTATION · 0% ROASTING · PEELED NIBS'
      : '0% FERMENTACIÓN · 0% TUESTE · GRANO PELADO',
    processLine2: isEn
      ? 'Vacuum-stabilized · Amazonian synergy'
      : 'Estabilizado al vacío · Sinergia amazónica',
    qrTitle: isEn ? 'SCAN LOT PASSPORT' : 'ESCANEA TU LOTE',
    qrSub: isEn ? 'LIVE TRACEABILITY' : 'TRAZABILIDAD REAL',
    ingredientsKicker: isEn ? 'INGREDIENTS / FORMULA' : 'INGREDIENTES / FÓRMULA',
    formula,
    notesLabel: isEn ? 'NOTES:' : 'NOTAS:',
    tastingNotes,
    originLabel: isEn ? 'ORIGIN:' : 'ORIGEN:',
    originValue: `${originName} · ${harvestLabel}${distinctBatch ? ` · ${rawBatchCode}` : ''}`,
    prepLabel: isEn ? 'BREW:' : 'PREPARACIÓN:',
    prepValue: isEn
      ? 'Break chunks · 2 tbsp (20 g) in 180 ml water 72–75 °C (do not boil)'
      : 'Parte trozos · 2 cdas. (20 g) en 180 ml agua 72–75 °C (no hervir)',
    storageLabel: isEn ? 'STORAGE:' : 'CONSERVACIÓN:',
    storageValue: isEn
      ? 'Cool & dry (< 24 °C), away from sun · oropurpura.incatrailfoods.com'
      : 'Fresco y seco (< 24 °C), lejos del sol · oropurpura.incatrailfoods.com',
    traceUrl: buildBlockTraceUrl(lot.lotId, block.blockId),
  };
}

async function ensureLabelFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 126px "Montserrat"'),
      document.fonts.load('800 46px "Montserrat"'),
      document.fonts.load('700 28px "Montserrat"'),
      document.fonts.load('600 26px "IBM Plex Sans"'),
      document.fonts.load('500 24px "IBM Plex Sans"'),
      document.fonts.load('700 25px "IBM Plex Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Proceed with available fonts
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
  return {
    fontSize: minPx,
    lines: wrapTextLines(ctx, normalized, maxWidth, maxLines),
  };
}

export async function renderBlockLabelCanvas(
  lot: InventoryLot,
  block: InventoryBlock,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  options?: BlockLabelOptions,
): Promise<HTMLCanvasElement> {
  await ensureLabelFontsLoaded();

  const data = buildBlockLabelData(lot, block, config, options);
  const palette = getStickerPalette(data.theme);

  const size = 1200; // 10x10 cm @ 300 DPI
  const inset = 22;
  const pad = 52;
  const innerW = size - pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D para generar la etiqueta.');
  }

  // Pure #FFFFFF background (0% ink spray) + thin gold outer hairline frame
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = palette.borderOuter;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  // Subtle corner L-accent ticks (balances C, M, Y around safe perimeter)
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

  // Top 3-part CMYK-balanced tri-stripe inside inset frame
  const stripeW = (size - (inset + 2) * 2) / 3;
  const stripeY = inset + 2;
  const stripeH = 7;
  palette.stripe.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.fillRect(inset + 2 + idx * stripeW, stripeY, Math.ceil(stripeW), stripeH);
  });

  // Band 1: Masthead (Brand Crest + ORO PÚRPURA + Outlined Registry Box)
  const crestImg = await loadStickerCrestImage(palette.purple);
  if (crestImg) {
    ctx.drawImage(crestImg, pad, 56, 56, 56);
  }

  const brandX = pad + 70;
  ctx.fillStyle = palette.purple;
  ctx.font = `800 46px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText(data.brand, brandX, 94);

  const regW = 276;
  const regH = 84;
  const regX = size - pad - regW;
  const regY = 52;

  ctx.fillStyle = palette.emerald;
  const subFontPx = fitTextFontSize(
    ctx,
    data.subbrand,
    regX - brandX - 18,
    '700',
    18.5,
    14,
    STICKER_FONT_BODY,
  );
  ctx.font = `700 ${subFontPx}px ${STICKER_FONT_BODY}`;
  ctx.fillText(data.subbrand, brandX, 124);

  // Right Outlined Registry Box (#FFFFFF interior = 0% solid box fill)
  ctx.fillStyle = palette.surface;
  ctx.fillRect(regX, regY, regW, regH);
  ctx.strokeStyle = palette.goldStroke;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(regX, regY, regW, regH);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.ink;
  ctx.font = `700 25px ${STICKER_FONT_MONO}`;
  ctx.fillText(data.lotId, regX + regW - 16, regY + 34);

  ctx.fillStyle = palette.purple;
  const seqText = `${data.blockId} · ${data.blockSequence}`;
  const seqPx = fitTextFontSize(ctx, seqText, regW - 32, '700', 23, 17, STICKER_FONT_MONO);
  ctx.font = `700 ${seqPx}px ${STICKER_FONT_MONO}`;
  ctx.fillText(seqText, regX + regW - 16, regY + 68);
  ctx.textAlign = 'left';

  // Band 1 divider
  ctx.strokeStyle = palette.dividerGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, 158);
  ctx.lineTo(size - pad, 158);
  ctx.stroke();

  // Band 2: Outlined Category Pill, Altitude + Edition & Harvest Title
  const pillY = 176;
  const pillH = 38;
  ctx.font = `700 20px ${STICKER_FONT_DISPLAY}`;
  const pillTextW = ctx.measureText(data.categoryPillText).width;
  const pillW = Math.min(innerW * 0.56, pillTextW + 34);

  ctx.fillStyle = palette.surface;
  ctx.fillRect(pad, pillY, pillW, pillH);
  ctx.strokeStyle = data.categoryAccent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad, pillY, pillW, pillH);

  ctx.fillStyle = data.categoryAccent;
  const pillFitPx = fitTextFontSize(
    ctx,
    data.categoryPillText,
    pillW - 24,
    '700',
    20,
    15,
    STICKER_FONT_DISPLAY,
  );
  ctx.font = `700 ${pillFitPx}px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText(data.categoryPillText, pad + 17, pillY + 26);

  const altEdText = `${data.altitude} · ${data.editionLabel}`;
  const altMaxW = innerW - pillW - 20;
  const altPx = fitTextFontSize(ctx, altEdText, altMaxW, '600', 19.5, 14, STICKER_FONT_MONO);
  ctx.fillStyle = palette.emerald;
  ctx.font = `600 ${altPx}px ${STICKER_FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(altEdText, size - pad, pillY + 26);
  ctx.textAlign = 'left';

  // Harvest Title (max 2 lines above y=298)
  const titleFit = fitWrappedTitle(ctx, data.title, innerW, 2, 30, 22, STICKER_FONT_DISPLAY);
  ctx.fillStyle = palette.ink;
  ctx.font = `800 ${titleFit.fontSize}px ${STICKER_FONT_DISPLAY}`;
  const titleStartY = titleFit.lines.length === 1 ? 260 : 247;
  titleFit.lines.forEach((line, idx) => {
    ctx.fillText(line, pad, titleStartY + idx * 32);
  });

  // Band 2 divider
  ctx.strokeStyle = palette.dividerEmerald;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, 298);
  ctx.lineTo(size - pad, 298);
  ctx.stroke();

  // Band 3: Hero Telemetry (left) + Deep-Forest QR (right)
  const qrSize = 266;
  const qrX = size - pad - qrSize;
  const qrY = 324;
  const leftColW = qrX - pad - 28;

  ctx.fillStyle = palette.gold;
  ctx.font = `700 20px ${STICKER_FONT_MONO}`;
  ctx.fillText(data.weightKicker, pad, 338);

  const weightStr = String(data.weightGrams);
  ctx.fillStyle = palette.ink;
  ctx.font = `800 126px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText(weightStr, pad, 462);
  const weightW = ctx.measureText(weightStr).width;

  ctx.fillStyle = palette.goldStroke;
  ctx.font = `800 66px ${STICKER_FONT_DISPLAY}`;
  ctx.fillText('g', pad + weightW + 12, 462);

  // Price & Servings line
  if (data.showPrice) {
    const priceStr = `${data.priceFormatted} USD`;
    ctx.fillStyle = palette.purple;
    ctx.font = `800 42px ${STICKER_FONT_DISPLAY}`;
    ctx.fillText(priceStr, pad, 524);
    const priceW = ctx.measureText(priceStr).width;

    const servText = ` · ${data.servingsLabel}`;
    const servPx = fitTextFontSize(
      ctx,
      servText,
      Math.max(120, leftColW - priceW - 6),
      '700',
      23,
      16,
      STICKER_FONT_BODY,
    );
    ctx.fillStyle = palette.emerald;
    ctx.font = `700 ${servPx}px ${STICKER_FONT_BODY}`;
    ctx.fillText(servText, pad + priceW + 6, 522);
  } else {
    const servTextMain = data.servingsLabel;
    ctx.fillStyle = palette.purple;
    const servMainPx = fitTextFontSize(
      ctx,
      servTextMain,
      leftColW * 0.65,
      '800',
      32,
      22,
      STICKER_FONT_DISPLAY,
    );
    ctx.font = `800 ${servMainPx}px ${STICKER_FONT_DISPLAY}`;
    ctx.fillText(servTextMain, pad, 522);
    const servMainW = ctx.measureText(servTextMain).width;

    const edSuffix = ` · ${data.editionLabel}`;
    const edPx = fitTextFontSize(
      ctx,
      edSuffix,
      Math.max(100, leftColW - servMainW - 6),
      '600',
      21,
      14,
      STICKER_FONT_BODY,
    );
    ctx.fillStyle = palette.gold;
    ctx.font = `600 ${edPx}px ${STICKER_FONT_BODY}`;
    ctx.fillText(edSuffix, pad + servMainW + 6, 522);
  }

  // Process Guarantee with emerald left bar on pure white
  const procY = 562;
  const procH = 74;
  ctx.fillStyle = palette.emerald;
  ctx.fillRect(pad, procY, 5, procH);

  const proc1Px = fitTextFontSize(
    ctx,
    data.processLine1,
    leftColW - 20,
    '700',
    21,
    16,
    STICKER_FONT_BODY,
  );
  ctx.fillStyle = palette.emerald;
  ctx.font = `700 ${proc1Px}px ${STICKER_FONT_BODY}`;
  ctx.fillText(data.processLine1, pad + 18, procY + 28);

  const proc2Px = fitTextFontSize(
    ctx,
    data.processLine2,
    leftColW - 20,
    '500',
    20.5,
    16,
    STICKER_FONT_BODY,
  );
  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${proc2Px}px ${STICKER_FONT_BODY}`;
  ctx.fillText(data.processLine2, pad + 18, procY + 60);

  // QR Code (Deep Forest Ink #0E634C on #FFFFFF)
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, data.traceUrl, {
    width: qrSize,
    margin: 1,
    color: {
      dark: palette.qrInk,
      light: '#FFFFFF',
    },
  });
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
  ctx.strokeStyle = palette.qrInk;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(qrX, qrY, qrSize, qrSize);

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.purple;
  ctx.font = `700 19.5px ${STICKER_FONT_MONO}`;
  ctx.fillText(data.qrTitle, qrX + qrSize / 2, qrY + qrSize + 30);

  ctx.fillStyle = palette.gold;
  ctx.font = `600 17px ${STICKER_FONT_MONO}`;
  ctx.fillText(data.qrSub, qrX + qrSize / 2, qrY + qrSize + 56);
  ctx.textAlign = 'left';

  // Band 3 divider
  ctx.strokeStyle = palette.dividerGold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, 668);
  ctx.lineTo(size - pad, 668);
  ctx.stroke();

  // Band 4: Clean Label Ingredients & Tasting Notes
  ctx.fillStyle = palette.purple;
  ctx.font = `700 20px ${STICKER_FONT_MONO}`;
  ctx.fillText(data.ingredientsKicker, pad, 706);

  const isLongFormula = data.formula.length > 125;
  const formulaPx = isLongFormula ? 23 : 26;
  const formulaLineH = isLongFormula ? 30 : 34;
  ctx.fillStyle = palette.ink;
  ctx.font = `500 ${formulaPx}px ${STICKER_FONT_BODY}`;
  const formulaLines = wrapTextLines(ctx, data.formula, innerW, 4);
  let curY = 744;
  for (const line of formulaLines) {
    ctx.fillText(line, pad, curY);
    curY += formulaLineH;
  }

  if (data.tastingNotes) {
    const notesY = curY + 20;
    if (notesY <= 926) {
      ctx.font = `700 19px ${STICKER_FONT_MONO}`;
      ctx.fillStyle = palette.gold;
      ctx.fillText(data.notesLabel, pad, notesY);
      const notesLabelW = ctx.measureText(`${data.notesLabel} `).width;

      ctx.font = `500 21px ${STICKER_FONT_BODY}`;
      ctx.fillStyle = palette.muted;
      const { firstLine, rest } = splitFirstLineByWords(
        ctx,
        data.tastingNotes,
        innerW - notesLabelW,
      );
      ctx.fillText(firstLine, pad + notesLabelW, notesY);
      if (rest && notesY + 28 <= 936) {
        const secondLine = wrapTextLines(ctx, rest, innerW, 1)[0];
        if (secondLine) {
          ctx.fillText(secondLine, pad, notesY + 28);
        }
      }
    }
  }

  // Band 4 divider
  ctx.strokeStyle = palette.dividerEmerald;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, 954);
  ctx.lineTo(size - pad, 954);
  ctx.stroke();

  // Band 5: Archival Provenance, Brew & Storage Footer (3 cleanly spaced lines)
  const drawFooterRow = (
    keyText: string,
    keyColor: string,
    valText: string,
    valColor: string,
    lineY: number,
  ) => {
    ctx.font = `700 19px ${STICKER_FONT_MONO}`;
    ctx.fillStyle = keyColor;
    ctx.fillText(keyText, pad, lineY);
    const keyW = ctx.measureText(`${keyText} `).width;

    const valPx = fitTextFontSize(
      ctx,
      valText,
      innerW - keyW,
      '500',
      20.5,
      15.5,
      STICKER_FONT_BODY,
    );
    ctx.font = `500 ${valPx}px ${STICKER_FONT_BODY}`;
    ctx.fillStyle = valColor;
    ctx.fillText(valText, pad + keyW, lineY);
  };

  drawFooterRow(data.originLabel, palette.emerald, data.originValue, palette.ink, 998);
  drawFooterRow(data.prepLabel, palette.gold, data.prepValue, palette.ink, 1052);
  drawFooterRow(data.storageLabel, palette.purple, data.storageValue, palette.muted, 1106);

  return canvas;
}

export async function downloadBlockLabelPng(
  lot: InventoryLot,
  block: InventoryBlock,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
  options?: BlockLabelOptions,
): Promise<void> {
  const lang: Lang = options?.lang ?? 'es';
  const theme: StickerPrintTheme = options?.theme ?? 'brand';
  const canvas = await renderBlockLabelCanvas(lot, block, config, {
    lang,
    theme,
    showPrice: options?.showPrice ?? true,
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png'),
  );
  if (!blob) {
    throw new Error('No se pudo generar el archivo PNG.');
  }

  const safeLot = lot.lotId.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  const safeBlock = block.blockId.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  const filename = `oro-purpura-${safeLot}-${safeBlock}-${block.weight_g}g-${lang}-${theme}.png`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
