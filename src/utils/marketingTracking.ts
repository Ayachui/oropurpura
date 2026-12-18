import type { MarketingTrackingConfig } from '../types/inventory';

export const ATTRIBUTION_STORAGE_KEY = 'oro_purpura_utm_attribution_v1';
const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface StoredAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  fbclid?: string;
  ttclid?: string;
  gclid?: string;
  landingPath?: string;
  referrerHost?: string;
  capturedAt: string;
}

export interface ResolvedMarketingConfig {
  ga4MeasurementId: string;
  metaPixelId: string;
  tiktokPixelId: string;
  appendUtmToWhatsApp: boolean;
}

export type WhatsAppLeadKind = 'block' | 'cart' | 'b2b' | 'general' | 'waitlist' | 'club';

export interface WhatsAppLeadTrackingParams {
  kind: WhatsAppLeadKind;
  source: string;
  lotId?: string;
  blockId?: string;
  valueUsd?: number;
  copied?: boolean;
}

interface MarketingWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & {
    callMethod?: (...args: unknown[]) => void;
    queue?: unknown[][];
    push?: (...args: unknown[]) => void;
    loaded?: boolean;
    version?: string;
  };
  _fbq?: unknown;
  ttq?: {
    methods?: string[];
    setAndDefer?: (target: Record<string, unknown>, method: string) => void;
    instance?: (id: string) => Record<string, unknown>;
    load?: (id: string) => void;
    page?: () => void;
    track?: (event: string, data?: Record<string, unknown>) => void;
    [key: string]: unknown;
  };
  TiktokAnalyticsObject?: string;
}

const loadedGa4Ids = new Set<string>();
const loadedMetaIds = new Set<string>();
const loadedTikTokIds = new Set<string>();

let activeMarketingConfig: ResolvedMarketingConfig = {
  ga4MeasurementId: '',
  metaPixelId: '',
  tiktokPixelId: '',
  appendUtmToWhatsApp: true,
};

function readViteEnv(key: string): string | undefined {
  try {
    const metaEnv = (import.meta as { env?: Record<string, unknown> }).env;
    const val = metaEnv?.[key];
    return typeof val === 'string' ? val : undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeGa4Id(raw?: string): string {
  const cleaned = (raw ?? '').trim().toUpperCase();
  return /^G-[A-Z0-9]{6,16}$/.test(cleaned) ? cleaned : '';
}

export function sanitizeMetaPixelId(raw?: string): string {
  const cleaned = (raw ?? '').trim();
  return /^\d{8,20}$/.test(cleaned) ? cleaned : '';
}

export function sanitizeTikTokPixelId(raw?: string): string {
  const cleaned = (raw ?? '').trim().toUpperCase();
  return /^[A-Z0-9]{10,32}$/.test(cleaned) ? cleaned : '';
}

export function resolveMarketingConfig(
  config?: Partial<MarketingTrackingConfig>,
): ResolvedMarketingConfig {
  const ga4FromConfig = sanitizeGa4Id(config?.ga4MeasurementId);
  const metaFromConfig = sanitizeMetaPixelId(config?.metaPixelId);
  const ttFromConfig = sanitizeTikTokPixelId(config?.tiktokPixelId);

  return {
    ga4MeasurementId: ga4FromConfig || sanitizeGa4Id(readViteEnv('VITE_GA4_ID')),
    metaPixelId: metaFromConfig || sanitizeMetaPixelId(readViteEnv('VITE_META_PIXEL_ID')),
    tiktokPixelId: ttFromConfig || sanitizeTikTokPixelId(readViteEnv('VITE_TIKTOK_PIXEL_ID')),
    appendUtmToWhatsApp: config?.appendUtmToWhatsApp !== false,
  };
}

function sanitizeParamValue(raw: string | null, maxLen = 64): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replace(/[\r\n[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return undefined;
  return clean.slice(0, maxLen);
}

export function extractAttributionFromSearch(
  search: string,
  pathname?: string,
  referrer?: string,
  nowMs = Date.now(),
): StoredAttribution | null {
  const normalizedSearch = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalizedSearch);

  const utmSource = sanitizeParamValue(params.get('utm_source'), 40);
  const utmMedium = sanitizeParamValue(params.get('utm_medium'), 40);
  const utmCampaign = sanitizeParamValue(params.get('utm_campaign'), 56);
  const utmContent = sanitizeParamValue(params.get('utm_content'), 48);
  const utmTerm = sanitizeParamValue(params.get('utm_term'), 48);
  const fbclid = sanitizeParamValue(params.get('fbclid'), 48);
  const ttclid = sanitizeParamValue(params.get('ttclid'), 48);
  const gclid = sanitizeParamValue(params.get('gclid'), 48);

  if (!utmSource && !utmMedium && !utmCampaign && !utmContent && !utmTerm && !fbclid && !ttclid && !gclid) {
    return null;
  }

  let referrerHost: string | undefined;
  if (referrer) {
    try {
      referrerHost = new URL(referrer).hostname.replace(/^www\./, '') || undefined;
    } catch {
      referrerHost = undefined;
    }
  }

  return {
    utmSource,
    utmMedium,
    utmCampaign,
    utmContent,
    utmTerm,
    fbclid,
    ttclid,
    gclid,
    landingPath: pathname ? pathname.slice(0, 80) : undefined,
    referrerHost,
    capturedAt: new Date(nowMs).toISOString(),
  };
}

function isAttributionValid(attr: StoredAttribution, nowMs = Date.now()): boolean {
  const ts = Date.parse(attr.capturedAt);
  if (!Number.isFinite(ts)) return false;
  return nowMs - ts <= ATTRIBUTION_TTL_MS && ts <= nowMs + 60_000;
}

export function readStoredAttribution(nowMs = Date.now()): StoredAttribution | null {
  if (typeof window === 'undefined') return null;

  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const raw = storage?.getItem(ATTRIBUTION_STORAGE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as StoredAttribution;
      if (parsed && typeof parsed === 'object' && isAttributionValid(parsed, nowMs)) {
        return parsed;
      }
      storage.removeItem(ATTRIBUTION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

export function captureAttributionFromUrl(): StoredAttribution | null {
  if (typeof window === 'undefined') return null;

  const captured = extractAttributionFromSearch(
    window.location.search,
    window.location.pathname,
    typeof document !== 'undefined' ? document.referrer : undefined,
  );

  if (!captured) {
    return readStoredAttribution();
  }

  const serialized = JSON.stringify(captured);
  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
  } catch {
    try {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
    } catch {
      // ignore storage errors
    }
  }
  return captured;
}

export function formatAttributionTag(attr: StoredAttribution | null): string {
  if (!attr) return '';
  const sourceRaw =
    attr.utmSource ||
    (attr.fbclid ? 'meta-ads' : attr.ttclid ? 'tiktok-ads' : attr.gclid ? 'google-ads' : attr.utmMedium || '');
  const campaignRaw = attr.utmCampaign || (attr.utmSource && attr.utmMedium ? attr.utmMedium : attr.utmContent || '');

  const source = sanitizeParamValue(sourceRaw ?? null, 36);
  const campaign = sanitizeParamValue(campaignRaw ?? null, 42);

  if (!source && !campaign) return '';
  if (source && campaign && campaign !== source) {
    return `[Ref: ${source} · ${campaign}]`;
  }
  return `[Ref: ${source || campaign}]`;
}

export function appendAttributionToMessage(
  message: string,
  attr: StoredAttribution | null,
  enabled = true,
): string {
  if (!enabled || !attr) return message;
  const tag = formatAttributionTag(attr);
  if (!tag) return message;
  if (message.includes(tag) || /\[Ref:\s*[^\]]+\]/.test(message)) {
    return message;
  }
  return `${message.trimEnd()}\n${tag}`;
}

function appendScriptOnce(id: string, src: string): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function initGa4(measurementId: string): void {
  if (!measurementId || loadedGa4Ids.has(measurementId) || typeof window === 'undefined') return;
  const w = window as MarketingWindow;
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    w.gtag = (...args: unknown[]) => {
      w.dataLayer?.push(args);
    };
    w.gtag('js', new Date());
  }
  w.gtag('config', measurementId, { send_page_view: false });
  appendScriptOnce(
    `oro-ga4-${measurementId}`,
    `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`,
  );
  loadedGa4Ids.add(measurementId);
}

function initMetaPixel(pixelId: string): void {
  if (!pixelId || loadedMetaIds.has(pixelId) || typeof window === 'undefined') return;
  const w = window as MarketingWindow;
  if (!w.fbq) {
    const queue: unknown[][] = [];
    const fbqStub: NonNullable<MarketingWindow['fbq']> = (...args: unknown[]) => {
      if (fbqStub.callMethod) {
        fbqStub.callMethod(...args);
      } else {
        queue.push(args);
      }
    };
    fbqStub.push = (...args: unknown[]) => {
      queue.push(args);
    };
    fbqStub.loaded = true;
    fbqStub.version = '2.0';
    fbqStub.queue = queue;
    w.fbq = fbqStub;
    if (!w._fbq) w._fbq = fbqStub;
    appendScriptOnce('oro-meta-pixel', 'https://connect.facebook.net/en_US/fbevents.js');
  }
  w.fbq('init', pixelId);
  loadedMetaIds.add(pixelId);
}

function initTikTokPixel(pixelId: string): void {
  if (!pixelId || loadedTikTokIds.has(pixelId) || typeof window === 'undefined') return;
  const w = window as MarketingWindow;
  w.TiktokAnalyticsObject = 'ttq';
  if (!w.ttq) {
    const queue: unknown[] = [];
    const methods = [
      'page',
      'track',
      'identify',
      'instances',
      'debug',
      'on',
      'off',
      'once',
      'ready',
      'alias',
      'group',
      'enableCookie',
      'disableCookie',
      'holdConsent',
      'revokeConsent',
      'grantConsent',
    ];
    const setAndDefer = (target: Record<string, unknown>, method: string) => {
      target[method] = (...args: unknown[]) => {
        const q = (target._q as unknown[] | undefined) || queue;
        q.push([method, ...args]);
      };
    };
    const ttq: Record<string, unknown> = {
      queue,
      methods,
      setAndDefer,
    };
    for (const method of methods) {
      setAndDefer(ttq, method);
    }
    ttq.instance = (id: string) => {
      const inst: Record<string, unknown> = { _q: [] };
      for (const method of methods) {
        setAndDefer(inst, method);
      }
      inst._i = id;
      return inst;
    };
    ttq.load = (id: string) => {
      appendScriptOnce(
        `oro-tiktok-pixel-${id}`,
        `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`,
      );
      queue.push(['load', id]);
    };
    w.ttq = ttq as MarketingWindow['ttq'];
  }
  w.ttq?.load?.(pixelId);
  loadedTikTokIds.add(pixelId);
}

export function initMarketingPixels(
  config?: Partial<MarketingTrackingConfig>,
  isAdminRoute = false,
): ResolvedMarketingConfig {
  activeMarketingConfig = resolveMarketingConfig(config);
  if (isAdminRoute || typeof window === 'undefined' || typeof document === 'undefined') {
    return activeMarketingConfig;
  }

  if (activeMarketingConfig.ga4MeasurementId) {
    initGa4(activeMarketingConfig.ga4MeasurementId);
  }
  if (activeMarketingConfig.metaPixelId) {
    initMetaPixel(activeMarketingConfig.metaPixelId);
  }
  if (activeMarketingConfig.tiktokPixelId) {
    initTikTokPixel(activeMarketingConfig.tiktokPixelId);
  }
  return activeMarketingConfig;
}

export function trackPageView(
  pagePath: string,
  pageTitle: string,
  isAdminRoute = false,
): void {
  if (isAdminRoute || typeof window === 'undefined') return;
  const w = window as MarketingWindow;

  if (activeMarketingConfig.ga4MeasurementId && w.gtag) {
    w.gtag('event', 'page_view', {
      page_path: pagePath,
      page_title: pageTitle,
    });
  }
  if (activeMarketingConfig.metaPixelId && w.fbq) {
    w.fbq('track', 'PageView');
  }
  if (activeMarketingConfig.tiktokPixelId && w.ttq?.page) {
    w.ttq.page();
  }
}

export function trackViewStorefront(lotCount: number, availableBlocks: number): void {
  if (typeof window === 'undefined') return;
  const w = window as MarketingWindow;

  if (activeMarketingConfig.ga4MeasurementId && w.gtag) {
    w.gtag('event', 'view_item_list', {
      item_list_id: 'bloques_vivos',
      item_list_name: 'Bloques ORO PÚRPURA',
      lot_count: lotCount,
      available_blocks: availableBlocks,
    });
  }
  if (activeMarketingConfig.metaPixelId && w.fbq) {
    w.fbq('track', 'ViewContent', {
      content_name: 'Bloques ORO PÚRPURA',
      content_category: 'Living Cacao Paste',
      num_items: availableBlocks,
    });
  }
  if (activeMarketingConfig.tiktokPixelId && w.ttq?.track) {
    w.ttq.track('ViewContent', {
      content_type: 'product_group',
      content_name: 'Bloques ORO PÚRPURA',
      quantity: availableBlocks,
    });
  }
}

export function trackLotSelect(lotId: string, lotTitle: string, entryPriceUsd: number): void {
  if (typeof window === 'undefined') return;
  const w = window as MarketingWindow;

  if (activeMarketingConfig.ga4MeasurementId && w.gtag) {
    w.gtag('event', 'select_item', {
      item_list_id: 'cosechas',
      items: [
        {
          item_id: lotId,
          item_name: lotTitle,
          price: entryPriceUsd,
        },
      ],
    });
  }
  if (activeMarketingConfig.metaPixelId && w.fbq) {
    w.fbq('track', 'ViewContent', {
      content_ids: [lotId],
      content_name: lotTitle,
      content_type: 'product',
      currency: 'USD',
      value: entryPriceUsd,
    });
  }
  if (activeMarketingConfig.tiktokPixelId && w.ttq?.track) {
    w.ttq.track('ViewContent', {
      content_id: lotId,
      content_name: lotTitle,
      content_type: 'product',
      currency: 'USD',
      value: entryPriceUsd,
    });
  }
}

export function trackAddToCart(
  lotId: string,
  blockId: string,
  lotTitle: string,
  priceUsd: number,
): void {
  if (typeof window === 'undefined') return;
  const w = window as MarketingWindow;
  const itemLabel = `${lotId} · ${blockId} (${lotTitle})`;

  if (activeMarketingConfig.ga4MeasurementId && w.gtag) {
    w.gtag('event', 'add_to_cart', {
      currency: 'USD',
      value: priceUsd,
      items: [
        {
          item_id: `${lotId}:${blockId}`,
          item_name: itemLabel,
          item_category: lotId,
          price: priceUsd,
          quantity: 1,
        },
      ],
    });
  }
  if (activeMarketingConfig.metaPixelId && w.fbq) {
    w.fbq('track', 'AddToCart', {
      content_ids: [`${lotId}:${blockId}`],
      content_name: itemLabel,
      content_type: 'product',
      currency: 'USD',
      value: priceUsd,
    });
  }
  if (activeMarketingConfig.tiktokPixelId && w.ttq?.track) {
    w.ttq.track('AddToCart', {
      content_id: `${lotId}:${blockId}`,
      content_name: itemLabel,
      content_type: 'product',
      currency: 'USD',
      value: priceUsd,
    });
  }
}

export function trackWhatsAppLead(params: WhatsAppLeadTrackingParams): void {
  if (typeof window === 'undefined') return;
  const w = window as MarketingWindow;
  const attr = readStoredAttribution();
  const payload = {
    lead_kind: params.kind,
    lead_source: params.source,
    lot_id: params.lotId,
    block_id: params.blockId,
    currency: 'USD',
    value: typeof params.valueUsd === 'number' && params.valueUsd > 0 ? params.valueUsd : undefined,
    action_type: params.copied ? 'copy_whatsapp_text' : 'open_whatsapp',
    utm_source: attr?.utmSource,
    utm_medium: attr?.utmMedium,
    utm_campaign: attr?.utmCampaign,
  };

  const isOrderLead = params.kind === 'block' || params.kind === 'cart' || params.kind === 'b2b';

  if (activeMarketingConfig.ga4MeasurementId && w.gtag) {
    w.gtag('event', 'generate_lead', payload);
  }
  if (activeMarketingConfig.metaPixelId && w.fbq) {
    w.fbq('track', isOrderLead ? 'Lead' : 'Contact', {
      content_name: params.lotId ? `${params.lotId}${params.blockId ? ` · ${params.blockId}` : ''}` : params.source,
      content_category: params.kind,
      currency: 'USD',
      value: payload.value ?? 0,
    });
  }
  if (activeMarketingConfig.tiktokPixelId && w.ttq?.track) {
    w.ttq.track(isOrderLead ? 'SubmitForm' : 'Contact', {
      content_id: params.blockId || params.lotId || params.source,
      content_type: 'product',
      currency: 'USD',
      value: payload.value ?? 0,
    });
  }
}
