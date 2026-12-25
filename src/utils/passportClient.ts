import type { InventoryLot, Lang } from '../types/inventory';
import { formatBlockPrice, resolveLotPricePerGram } from './whatsapp';

export type PassportBrand = 'oropurpura' | 'incatrail';
export type ConsumptionPace = 'daily' | 'regular' | 'ceremonial';
export type PassportReorderStatus = 'active' | 'reminded' | 'reordered' | 'dismissed';
export type PassportReviewStatus = 'published' | 'hidden';
export type PassportHarvestAlertStatus = 'waiting' | 'notified' | 'converted';

export interface OwnPassportClaim {
  id: string;
  brand: PassportBrand;
  lotId: string;
  lotKey: string;
  blockId?: string;
  lotTitle?: string;
  weightGrams?: number;
  estimatedCups: number;
  cupsLogged: number;
  pace: ConsumptionPace;
  locale: 'es' | 'en' | 'ru';
  buyerName: string;
  city?: string;
  country?: string;
  email?: string;
  whatsapp?: string;
  openedAt: number;
  reorderDueAt: number;
  reorderStatus: PassportReorderStatus;
  emailReminderOptIn: boolean;
  emailReminderSentAt?: number;
  whatsappFollowUpAt?: number;
  reorderedAt?: number;
  referralCode: string;
  referredByCode?: string;
  referralVisits: number;
  referralOrdersConfirmed: number;
  referralRewardsClaimed: number;
  harvestAlertOptIn: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StoredPassportEntry {
  claimId: string;
  claimSecret: string;
  claim: OwnPassportClaim;
}

export interface ActiveReferral {
  code: string;
  referrerFirstName: string;
  brand: PassportBrand;
  rewardType: 'five_bean_30g';
  capturedAt: string;
}

export interface PassportReview {
  id: string;
  brand: PassportBrand;
  lotId: string;
  lotKey: string;
  blockId?: string;
  verifiedPurchase: boolean;
  authorName: string;
  city?: string;
  rating: number;
  tastingTags: string[];
  comment: string;
  locale: 'es' | 'en' | 'ru';
  status: PassportReviewStatus;
  featured?: boolean;
  createdAt: number;
}

export interface LotPassportStats {
  claimsCount: number;
  reviewCount: number;
  avgRating: number;
  topTags: Array<{ tag: string; count: number }>;
}

export interface LotPassportSummary {
  claimsCount: number;
  reviewCount: number;
  avgRating: number;
}

export interface PassportAdminClaim extends OwnPassportClaim {
  isDueForReorder: boolean;
  availableReferralRewards: number;
}

export interface PassportHarvestAlert {
  id: string;
  brand: PassportBrand;
  lotId: string;
  lotKey: string;
  lotTitle?: string;
  name: string;
  company?: string;
  email?: string;
  whatsapp?: string;
  requestedKg?: number;
  locale: 'es' | 'en' | 'ru';
  status: PassportHarvestAlertStatus;
  createdAt: number;
}

export interface PassportAdminSummary {
  totalClaims: number;
  activeClaims: number;
  dueForReorder: number;
  emailRemindersPending: number;
  totalReviews: number;
  publishedReviews: number;
  avgRating: number;
  totalReferralsVisits: number;
  totalReferralOrders: number;
  totalRewardsPending: number;
  totalHarvestAlerts: number;
  waitingHarvestAlerts: number;
}

export interface PassportAdminDashboard {
  summary: PassportAdminSummary;
  claims: PassportAdminClaim[];
  reviews: PassportReview[];
  alerts: PassportHarvestAlert[];
}

export const MY_PASSPORTS_STORAGE_KEY = 'oro_purpura_my_passports_v1';
export const ACTIVE_REFERRAL_STORAGE_KEY = 'oro_purpura_active_referral_v1';
export const VISITED_REFERRAL_SESSION_KEY = 'oro_purpura_ref_visited_v1';
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const API_BASES = ['/api/ecosystem/passport', 'https://www.tzunki.com/api/ecosystem/passport'];

export function normalizeLotKey(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .slice(0, 80);
}

export function makePassportStorageKey(lotId: string, blockId?: string): string {
  const lot = normalizeLotKey(lotId);
  const block = (blockId || 'ALL').trim().toUpperCase();
  return `${lot}::${block}`;
}

export function readStoredPassports(): Record<string, StoredPassportEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MY_PASSPORTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredPassportEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStoredPassport(
  lotId: string,
  blockId: string | undefined,
  entry: StoredPassportEntry,
): void {
  if (typeof window === 'undefined') return;
  try {
    const all = readStoredPassports();
    all[makePassportStorageKey(lotId, blockId)] = entry;
    window.localStorage.setItem(MY_PASSPORTS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

export function getStoredPassport(
  lotId: string,
  blockId?: string,
): StoredPassportEntry | null {
  const all = readStoredPassports();
  return (
    all[makePassportStorageKey(lotId, blockId)] ||
    all[makePassportStorageKey(lotId, undefined)] ||
    null
  );
}

export function extractReferralCodeFromSearch(search: string): string | null {
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const raw = params.get('ref') || params.get('codigo') || '';
  const clean = raw.trim().toUpperCase();
  return /^(ORO|ITF)-[A-Z0-9]{4,8}$/.test(clean) ? clean : null;
}

export function readStoredActiveReferral(nowMs = Date.now()): ActiveReferral | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_REFERRAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveReferral;
    if (!parsed || !parsed.code || !parsed.capturedAt) return null;
    const ts = Date.parse(parsed.capturedAt);
    if (!Number.isFinite(ts) || nowMs - ts > REFERRAL_TTL_MS) {
      window.localStorage.removeItem(ACTIVE_REFERRAL_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredActiveReferral(ref: ActiveReferral): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_REFERRAL_STORAGE_KEY, JSON.stringify(ref));
  } catch {
    // ignore
  }
}

export function clearStoredActiveReferral(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACTIVE_REFERRAL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function appendReferralToMessage(
  message: string,
  referral: ActiveReferral | null,
  lang: Lang,
): string {
  if (!referral || !referral.code) return message;
  if (message.includes(referral.code) || /5 Bean Challenge.*(?:ORO|ITF)-/i.test(message)) {
    return message;
  }
  const tag =
    lang === 'en'
      ? `[Invited by ${referral.referrerFirstName} · Code ${referral.code} · Free +30 g 5 Bean Challenge gift]`
      : `[Invitado por ${referral.referrerFirstName} · Código ${referral.code} · Obsequio +30 g 5 Bean Challenge]`;
  return `${message.trimEnd()}\n${tag}`;
}

export function buildReferralShareUrl(code: string): string {
  return `https://oropurpura.incatrailfoods.com/bloques?ref=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function buildReferralInviteWhatsAppUrl(params: {
  code: string;
  buyerName?: string;
  lotTitle?: string;
  lang: Lang;
}): string {
  const url = buildReferralShareUrl(params.code);
  const msg =
    params.lang === 'en'
      ? `I have been drinking living purple cacao from ORO PÚRPURA (Zamora-Chinchipe, 0% fermentation). If you order your first block with my link, you get +30 g of free living purple cacao beans (5 Bean Challenge): ${url} (Code: ${params.code})`
      : `Estoy tomando cacao púrpura vivo de ORO PÚRPURA (Zamora-Chinchipe, 0% fermentación). Si pides tu primer bloque con mi enlace, te regalan +30 g de granos púrpura vivos (5 Bean Challenge): ${url} (Código: ${params.code})`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function buildReorderWhatsAppMessage(params: {
  lang: Lang;
  lotId: string;
  lotTitle: string;
  referralCode?: string;
  availableRewards?: number;
  recommendedBlock?: { lotId: string; blockId: string; weight_g: number; priceFormatted: string };
}): string {
  const rewards = Math.max(0, params.availableRewards || 0);
  const rewardLineEs =
    rewards > 0
      ? ` Además quiero reclamar mis +${rewards * 30} g de granos púrpura vivos ganados por referidos (${params.referralCode || ''}).`
      : '';
  const rewardLineEn =
    rewards > 0
      ? ` I also want to claim my unlocked +${rewards * 30} g living purple cacao beans reward (${params.referralCode || ''}).`
      : '';

  if (params.recommendedBlock) {
    const b = params.recommendedBlock;
    return params.lang === 'en'
      ? `Hello ORO PÚRPURA! I am restocking after ${params.lotId} (${params.lotTitle}). Please reserve Block ${b.blockId} (${b.weight_g} g - ${b.priceFormatted}) from ${b.lotId}.${rewardLineEn} My city for Servientrega shipping is: `
      : `¡Hola ORO PÚRPURA! Quiero reponer después de ${params.lotId} (${params.lotTitle}). Me gustaría reservar el Bloque ${b.blockId} (${b.weight_g} g - ${b.priceFormatted}) del ${b.lotId}.${rewardLineEs} Mi ciudad para envío Servientrega es: `;
  }

  return params.lang === 'en'
    ? `Hello ORO PÚRPURA! I am running low on ${params.lotId} (${params.lotTitle}) and would like to reorder a fresh block.${rewardLineEn} My city for Servientrega shipping is: `
    : `¡Hola ORO PÚRPURA! Ya me quedan pocas tazas de ${params.lotId} (${params.lotTitle}) y quiero pedir un bloque fresco.${rewardLineEs} Mi ciudad para envío Servientrega es: `;
}

function formatIcsDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T150000Z`;
}

export function buildReorderCalendarIcs(params: {
  lotId: string;
  blockId?: string;
  lotTitle: string;
  reorderDueAt: number;
  lang: Lang;
}): string {
  const start = formatIcsDate(params.reorderDueAt);
  const end = formatIcsDate(params.reorderDueAt + 30 * 60 * 1000);
  const label = params.blockId ? `${params.lotId} · ${params.blockId}` : params.lotId;
  const summary =
    params.lang === 'en'
      ? `ORO PÚRPURA: Restock living cacao (${label})`
      : `ORO PÚRPURA: Reponer cacao vivo (${label})`;
  const description =
    params.lang === 'en'
      ? `You have ~3 cups left of ${params.lotTitle}. Browse live numbered blocks at https://oropurpura.incatrailfoods.com/bloques`
      : `Te quedan ~3 tazas de ${params.lotTitle}. Explora bloques disponibles en https://oropurpura.incatrailfoods.com/bloques`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ORO PURPURA//Pasaporte Vivo//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:oro-reorder-${normalizeLotKey(label).replace(/[^A-Z0-9]/g, '-')}-${Math.floor(params.reorderDueAt / 1000)}@oropurpura.incatrailfoods.com`,
    `DTSTAMP:${formatIcsDate(Date.now())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'URL:https://oropurpura.incatrailfoods.com/bloques',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadReorderCalendarIcs(params: {
  lotId: string;
  blockId?: string;
  lotTitle: string;
  reorderDueAt: number;
  lang: Lang;
}): void {
  const ics = buildReorderCalendarIcs(params);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `oro-purpura-recordatorio-${normalizeLotKey(params.lotId).replace(/[^A-Z0-9]/g, '-').toLowerCase()}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildAdminFollowUpWhatsAppUrl(params: {
  claim: PassportAdminClaim;
  availableLotsSummary?: string;
}): string | null {
  const digits = (params.claim.whatsapp || '').replace(/[^\d]/g, '');
  if (!digits) return null;
  const remaining = Math.max(0, params.claim.estimatedCups - params.claim.cupsLogged);
  const rewardPart =
    params.claim.availableReferralRewards > 0
      ? ` Además tienes +${params.claim.availableReferralRewards * 30} g de granos púrpura vivos ganados listos para enviar contigo.`
      : '';
  const stockPart = params.availableLotsSummary ? ` Ahora tenemos: ${params.availableLotsSummary}.` : '';
  const msg = `¡Hola ${params.claim.buyerName}! Soy Eugenio de ORO PÚRPURA. Vi en tu Pasaporte Vivo (${params.claim.lotId}) que ya te quedan aproximadamente ${remaining} tazas.${rewardPart}${stockPart} ¿Te reservo un bloque fresco sellado al vacío?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function pickAlternativeInStockBlocks(params: {
  lots: InventoryLot[];
  currentLotId: string;
  currentBlockId?: string;
  pricePerGramUsd: number;
  limit?: number;
}): Array<{
  lotId: string;
  lotTitle: string;
  blockId: string;
  weight_g: number;
  cups: number;
  priceFormatted: string;
  sameLot: boolean;
}> {
  const limit = params.limit ?? 3;
  const currentKey = normalizeLotKey(params.currentLotId);
  const currentBlockKey = (params.currentBlockId || '').trim().toUpperCase();
  const candidates: Array<{
    lotId: string;
    lotTitle: string;
    blockId: string;
    weight_g: number;
    cups: number;
    priceFormatted: string;
    sameLot: boolean;
  }> = [];

  for (const lot of params.lots) {
    if (!lot.active) continue;
    const sameLot = normalizeLotKey(lot.lotId) === currentKey;
    const ppg = resolveLotPricePerGram(lot, { pricePerGramUsd: params.pricePerGramUsd });
    for (const block of lot.blocks) {
      if (block.status !== 'disponible') continue;
      if (sameLot && block.blockId.trim().toUpperCase() === currentBlockKey) continue;
      candidates.push({
        lotId: lot.lotId,
        lotTitle: lot.title.es,
        blockId: block.blockId,
        weight_g: block.weight_g,
        cups: Math.max(1, Math.round(block.weight_g / 20)),
        priceFormatted: formatBlockPrice(block.weight_g, ppg),
        sameLot,
      });
    }
  }

  return candidates
    .sort((a, b) => Number(b.sameLot) - Number(a.sameLot) || a.weight_g - b.weight_g)
    .slice(0, limit);
}

async function fetchPassportJson<T>(
  pathAndQuery: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T }> {
  let lastStatus = 500;
  let lastData = {} as T;
  for (const base of API_BASES) {
    try {
      const res = await fetch(`${base}${pathAndQuery}`, {
        ...init,
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          ...(init?.headers || {}),
        },
      });
      const data = (await res.json().catch(() => ({}))) as T;
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 404)) {
        return { ok: res.ok, status: res.status, data };
      }
      lastStatus = res.status;
      lastData = data;
    } catch {
      // try fallback origin
    }
  }
  return { ok: false, status: lastStatus, data: lastData };
}

export async function captureAndTrackReferralFromUrl(): Promise<ActiveReferral | null> {
  if (typeof window === 'undefined') return null;
  const code = extractReferralCodeFromSearch(window.location.search);
  if (!code) return readStoredActiveReferral();

  const alreadyVisitedCode = window.sessionStorage.getItem(VISITED_REFERRAL_SESSION_KEY);
  const shouldIncrement = alreadyVisitedCode !== code;

  const res = await fetchPassportJson<{
    ok?: boolean;
    referral?: Omit<ActiveReferral, 'capturedAt'>;
  }>(
    shouldIncrement ? '/referral' : `/referral?code=${encodeURIComponent(code)}`,
    shouldIncrement ? { method: 'POST', body: JSON.stringify({ code }) } : { method: 'GET' },
  );

  if (res.ok && res.data.ok && res.data.referral) {
    if (shouldIncrement) {
      try {
        window.sessionStorage.setItem(VISITED_REFERRAL_SESSION_KEY, code);
      } catch {
        // ignore
      }
    }
    const stored: ActiveReferral = {
      ...res.data.referral,
      capturedAt: new Date().toISOString(),
    };
    writeStoredActiveReferral(stored);
    return stored;
  }

  return readStoredActiveReferral();
}

export async function fetchLotPassport(lotId: string): Promise<{
  ok: boolean;
  stats: LotPassportStats;
  reviews: PassportReview[];
}> {
  const res = await fetchPassportJson<{
    ok?: boolean;
    stats?: LotPassportStats;
    reviews?: PassportReview[];
  }>(`/lot?brand=oropurpura&lotId=${encodeURIComponent(lotId)}`, { method: 'GET' });
  if (res.ok && res.data.ok && res.data.stats) {
    return {
      ok: true,
      stats: res.data.stats,
      reviews: Array.isArray(res.data.reviews) ? res.data.reviews : [],
    };
  }
  return {
    ok: false,
    stats: { claimsCount: 0, reviewCount: 0, avgRating: 0, topTags: [] },
    reviews: [],
  };
}

export async function fetchAllOroLotSummaries(): Promise<Record<string, LotPassportSummary>> {
  const res = await fetchPassportJson<{
    ok?: boolean;
    summaries?: Record<string, LotPassportSummary>;
  }>('/lot?brand=oropurpura&summary=all', { method: 'GET' });
  if (res.ok && res.data.ok && res.data.summaries) {
    return res.data.summaries;
  }
  return {};
}

export async function createOroPassportClaim(payload: {
  lotId: string;
  blockId?: string;
  lotTitle?: string;
  weightGrams?: number;
  pace: ConsumptionPace;
  locale: Lang;
  buyerName: string;
  city?: string;
  email?: string;
  whatsapp?: string;
  emailReminderOptIn: boolean;
  referredByCode?: string;
}): Promise<{ ok: boolean; claim?: OwnPassportClaim; claimSecret?: string; error?: string }> {
  const res = await fetchPassportJson<{
    ok?: boolean;
    claim?: OwnPassportClaim;
    claimSecret?: string;
    error?: string;
  }>('/claim', {
    method: 'POST',
    body: JSON.stringify({ brand: 'oropurpura', ...payload }),
  });
  if (res.ok && res.data.ok && res.data.claim && res.data.claimSecret) {
    return { ok: true, claim: res.data.claim, claimSecret: res.data.claimSecret };
  }
  return { ok: false, error: res.data.error || 'No se pudo activar el pasaporte' };
}

export async function refreshOroPassportClaim(
  claimId: string,
  claimSecret: string,
): Promise<OwnPassportClaim | null> {
  const res = await fetchPassportJson<{ ok?: boolean; claim?: OwnPassportClaim }>(
    `/claim?claimId=${encodeURIComponent(claimId)}&secret=${encodeURIComponent(claimSecret)}`,
    { method: 'GET' },
  );
  return res.ok && res.data.ok && res.data.claim ? res.data.claim : null;
}

export async function updateOroPassportProgress(payload: {
  claimId: string;
  claimSecret: string;
  cupsLogged?: number;
  pace?: ConsumptionPace;
  emailReminderOptIn?: boolean;
  reorderStatus?: 'active' | 'reordered' | 'dismissed';
}): Promise<{ ok: boolean; claim?: OwnPassportClaim; error?: string }> {
  const res = await fetchPassportJson<{ ok?: boolean; claim?: OwnPassportClaim; error?: string }>(
    '/claim',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  if (res.ok && res.data.ok && res.data.claim) {
    return { ok: true, claim: res.data.claim };
  }
  return { ok: false, error: res.data.error || 'Error al actualizar' };
}

export async function submitOroTastingReview(payload: {
  lotId: string;
  blockId?: string;
  claimId?: string;
  claimSecret?: string;
  authorName: string;
  city?: string;
  rating: number;
  tastingTags: string[];
  comment: string;
  locale: Lang;
}): Promise<{
  ok: boolean;
  review?: PassportReview;
  stats?: LotPassportStats;
  error?: string;
}> {
  const res = await fetchPassportJson<{
    ok?: boolean;
    review?: PassportReview;
    stats?: LotPassportStats;
    error?: string;
  }>('/review', {
    method: 'POST',
    body: JSON.stringify({ brand: 'oropurpura', ...payload }),
  });
  if (res.ok && res.data.ok && res.data.review && res.data.stats) {
    return { ok: true, review: res.data.review, stats: res.data.stats };
  }
  return { ok: false, error: res.data.error || 'No se pudo publicar tu nota' };
}

export async function fetchPassportAdminDashboard(
  token: string,
): Promise<{ ok: boolean; dashboard?: PassportAdminDashboard; error?: string }> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetchPassportJson<{
    ok?: boolean;
    error?: string;
    summary?: PassportAdminSummary;
    claims?: PassportAdminClaim[];
    reviews?: PassportReview[];
    alerts?: PassportHarvestAlert[];
  }>('/admin?brand=oropurpura', {
    method: 'GET',
    credentials: 'include',
    headers,
  });
  if (res.ok && res.data.ok && res.data.summary) {
    return {
      ok: true,
      dashboard: {
        summary: res.data.summary,
        claims: res.data.claims || [],
        reviews: res.data.reviews || [],
        alerts: res.data.alerts || [],
      },
    };
  }
  return { ok: false, error: res.data.error || 'No se pudo cargar el panel de retención' };
}

export async function runPassportAdminAction(
  token: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; rewardEmailSent?: boolean; error?: string }> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetchPassportJson<{ ok?: boolean; rewardEmailSent?: boolean; error?: string }>(
    '/admin',
    {
      method: 'PATCH',
      credentials: 'include',
      headers,
      body: JSON.stringify(payload),
    },
  );
  if (res.ok && res.data.ok) {
    return { ok: true, rewardEmailSent: res.data.rewardEmailSent };
  }
  return { ok: false, error: res.data.error || 'Acción fallida' };
}

export async function dispatchDueEmailReminders(
  token: string,
): Promise<{ ok: boolean; checked?: number; sent?: number; skipped?: number; error?: string }> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetchPassportJson<{
    ok?: boolean;
    checked?: number;
    sent?: number;
    skipped?: number;
    error?: string;
  }>('/reminders/dispatch', {
    method: 'POST',
    credentials: 'include',
    headers,
  });
  if (res.ok && res.data.ok) {
    return {
      ok: true,
      checked: res.data.checked ?? 0,
      sent: res.data.sent ?? 0,
      skipped: res.data.skipped ?? 0,
    };
  }
  return { ok: false, error: res.data.error || 'No se pudieron enviar los recordatorios' };
}
