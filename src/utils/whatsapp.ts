import type { InventoryConfig, InventoryLot, Lang, WhatsAppTemplates } from '../types/inventory';

export const DEFAULT_WHATSAPP_PHONE = '593989857135';
export const WHATSAPP_CLUB_URL =
  'https://chat.whatsapp.com/DotHCYOsdUX4hDSUWJ0SEh?s=cl&p=a&iam=2';

const LEGACY_WHATSAPP_PHONES = new Set(['593982873007']);

export function resolveActiveWhatsAppPhone(phone?: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  if (!digits || LEGACY_WHATSAPP_PHONES.has(digits)) {
    return DEFAULT_WHATSAPP_PHONE;
  }
  return digits;
}

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplates = {
  blockEs:
    '¡Hola ORO PÚRPURA! Quiero reservar el Bloque {blockId} ({weight_g} g - {price}) del {lotId} ({lotTitle}). Mi ciudad para calcular el envío Servientrega es: ',
  blockEn:
    'Hello ORO PÚRPURA! I would like to reserve Block {blockId} ({weight_g} g - {price}) from {lotId} ({lotTitle}). My city for Servientrega shipping calculation is: ',
  b2bEs:
    '¡Hola Eugenio / ORO PÚRPURA! Me interesa el programa B2B ({b2bDiscount}% de descuento desde {b2bMin} kg/mes) para mi cafetería, tienda o centro de retiro en: ',
  b2bEn:
    'Hello Eugenio / ORO PÚRPURA! I am interested in the B2B program ({b2bDiscount}% discount starting at {b2bMin} kg/month) for my café, store, or retreat center in: ',
  generalEs:
    '¡Hola ORO PÚRPURA! Quiero consultar los bloques disponibles de cacao púrpura vivo y coordinar envío Servientrega a mi ciudad: ',
  generalEn:
    'Hello ORO PÚRPURA! I would like to check available living purple cacao blocks and coordinate Servientrega shipping to my city: ',
};

export function resolveLotPricePerKg(
  lot: Pick<InventoryLot, 'pricePerKgUsd'>,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
): number {
  if (typeof lot.pricePerKgUsd === 'number' && Number.isFinite(lot.pricePerKgUsd) && lot.pricePerKgUsd > 0) {
    return lot.pricePerKgUsd;
  }
  return Math.round(config.pricePerGramUsd * 1000 * 100) / 100;
}

export function resolveLotPricePerGram(
  lot: Pick<InventoryLot, 'pricePerKgUsd'>,
  config: Pick<InventoryConfig, 'pricePerGramUsd'>,
): number {
  return resolveLotPricePerKg(lot, config) / 1000;
}

export function formatUsdPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe * 100) / 100;
  return `$${rounded.toFixed(2)}`;
}

export function formatBlockPrice(weightGrams: number, pricePerGram = 0.1): string {
  return formatUsdPrice(weightGrams * pricePerGram);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = resolveActiveWhatsAppPhone(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export interface BlockWhatsAppParams {
  phone: string;
  lang: Lang;
  lotId: string;
  lotTitle: string;
  blockId: string;
  weight_g: number;
  priceFormatted: string;
  templates?: Partial<WhatsAppTemplates>;
}

export interface CartWhatsAppItem {
  lotId: string;
  lotTitle: string;
  blockId: string;
  weight_g: number;
  priceUsd: number;
  priceFormatted: string;
}

export interface CartWhatsAppParams {
  lang: Lang;
  items: CartWhatsAppItem[];
  city?: string;
}

export function buildBlockWhatsAppMessage(params: Omit<BlockWhatsAppParams, 'phone'>): string {
  const tpl =
    params.lang === 'es'
      ? params.templates?.blockEs?.trim() || DEFAULT_WHATSAPP_TEMPLATES.blockEs
      : params.templates?.blockEn?.trim() || DEFAULT_WHATSAPP_TEMPLATES.blockEn;

  return tpl
    .replace(/\{blockId\}/g, params.blockId)
    .replace(/\{weight_g\}/g, String(params.weight_g))
    .replace(/\{price\}/g, params.priceFormatted)
    .replace(/\{lotId\}/g, params.lotId)
    .replace(/\{lotTitle\}/g, params.lotTitle);
}

export function buildB2BWhatsAppMessage(
  lang: Lang,
  discountPercent = 40,
  minKg = 3,
  templates?: Partial<WhatsAppTemplates>,
): string {
  const tpl =
    lang === 'es'
      ? templates?.b2bEs?.trim() || DEFAULT_WHATSAPP_TEMPLATES.b2bEs
      : templates?.b2bEn?.trim() || DEFAULT_WHATSAPP_TEMPLATES.b2bEn;

  return tpl
    .replace(/\{b2bDiscount\}/g, String(discountPercent))
    .replace(/\{b2bMin\}/g, String(minKg));
}

export function buildGeneralWhatsAppMessage(
  lang: Lang,
  templates?: Partial<WhatsAppTemplates>,
): string {
  return lang === 'es'
    ? templates?.generalEs?.trim() || DEFAULT_WHATSAPP_TEMPLATES.generalEs
    : templates?.generalEn?.trim() || DEFAULT_WHATSAPP_TEMPLATES.generalEn;
}

export function buildCartWhatsAppMessage(params: CartWhatsAppParams): string {
  const { lang, items, city } = params;
  if (items.length === 0) {
    return buildGeneralWhatsAppMessage(lang);
  }

  const lotGroups = new Map<string, { lotId: string; lotTitle: string; rows: CartWhatsAppItem[] }>();
  for (const item of items) {
    const existing = lotGroups.get(item.lotId);
    if (existing) {
      existing.rows.push(item);
    } else {
      lotGroups.set(item.lotId, {
        lotId: item.lotId,
        lotTitle: item.lotTitle,
        rows: [item],
      });
    }
  }

  const totalWeightGrams = items.reduce((sum, item) => sum + item.weight_g, 0);
  const totalUsd = items.reduce((sum, item) => sum + item.priceUsd, 0);
  const totalFormatted = formatUsdPrice(totalUsd);
  const weightFormatted = totalWeightGrams.toLocaleString('en-US');
  const lotIds = Array.from(lotGroups.keys());
  const blockWord = lang === 'es' ? 'Bloque' : 'Block';
  const countWord =
    lang === 'es'
      ? items.length === 1
        ? '1 bloque'
        : `${items.length} bloques`
      : items.length === 1
        ? '1 block'
        : `${items.length} blocks`;

  const lines: string[] = [
    lang === 'es'
      ? '¡Hola ORO PÚRPURA! Quiero confirmar mi pedido de cacao púrpura vivo:'
      : 'Hello ORO PÚRPURA! I would like to confirm my living purple cacao order:',
    '',
  ];

  for (const group of lotGroups.values()) {
    lines.push(`• ${group.lotId} (${group.lotTitle})`);
    for (const item of group.rows) {
      lines.push(`  - ${blockWord} ${item.blockId} · ${item.weight_g} g · ${item.priceFormatted}`);
    }
  }

  lines.push('');
  lines.push(
    lang === 'es'
      ? `${lotIds.length === 1 ? 'Lote' : 'Lotes'}: ${lotIds.join(', ')}`
      : `${lotIds.length === 1 ? 'Lot' : 'Lots'}: ${lotIds.join(', ')}`,
  );
  lines.push(
    lang === 'es'
      ? `Resumen: ${countWord} · ${weightFormatted} g total`
      : `Summary: ${countWord} · ${weightFormatted} g total`,
  );
  lines.push(
    lang === 'es'
      ? `Total del pedido: *${totalFormatted} USD* (+ envío Servientrega)`
      : `Order total: *${totalFormatted} USD* (+ Servientrega shipping)`,
  );

  const trimmedCity = city?.trim();
  if (trimmedCity) {
    lines.push(
      lang === 'es'
        ? `Ciudad para envío Servientrega: ${trimmedCity}`
        : `Shipping city (Servientrega): ${trimmedCity}`,
    );
  } else {
    lines.push(
      lang === 'es'
        ? 'Mi ciudad para calcular el envío Servientrega es: '
        : 'My city for Servientrega shipping calculation is: ',
    );
  }

  return lines.join('\n');
}

export function buildWaitlistWhatsAppMessage(params: {
  lang: Lang;
  lotId?: string;
  lotTitle?: string;
}): string {
  const { lang, lotId, lotTitle } = params;
  if (lotId) {
    const titlePart = lotTitle ? ` (${lotTitle})` : '';
    return lang === 'es'
      ? `¡Hola ORO PÚRPURA! Vi que ${lotId}${titlePart} está agotado. Quiero anotarme en la lista prioritaria para el próximo micro-lote similar. Mi ciudad en Ecuador es: `
      : `Hello ORO PÚRPURA! I saw ${lotId}${titlePart} is sold out. Please add me to the priority waitlist for the next similar micro-lot. My city / shipping destination is: `;
  }
  return lang === 'es'
    ? '¡Hola ORO PÚRPURA! Quiero recibir aviso prioritario por WhatsApp antes de liberar los próximos bloques de cosecha viva en Zamora. Mi ciudad es: '
    : 'Hello ORO PÚRPURA! I would like priority WhatsApp early access when the next living purple cacao blocks are released from Zamora. My city is: ';
}

export async function copyOrderText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
