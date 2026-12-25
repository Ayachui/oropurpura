import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminView } from './components/AdminView';
import { BrandLogo } from './components/BrandLogo';
import { CartDrawer } from './components/CartDrawer';
import { FloatingCartDock } from './components/FloatingCartDock';
import { LiveLotShowcase } from './components/LiveLotShowcase';
import { ScienceCodexView } from './components/ScienceCodexView';
import { TraceabilityView } from './components/TraceabilityView';
import { UsageGuideLabelModal } from './components/UsageGuideLabelModal';
import { WhatsAppAction } from './components/WhatsAppAction';
import { LabStandaloneApp } from './components/lab/LabStandaloneApp';
import { CONTENT } from './data/content';
import rawInventory from './data/inventory.json';
import { LEGACY_RELEASED_LOTS } from './data/legacyBatches';
import { SCIENCE_CODEX_CONTENT } from './data/scienceCodexContent';
import type { InventoryData, Lang } from './types/inventory';
import type { RecipeToLotPayload } from './types/lab';
import {
  CART_STORAGE_KEY,
  addCartRef,
  hasCartRef,
  makeCartBlockKey,
  readStoredCart,
  removeCartRef,
  resolveCartSummary,
  toggleCartRef,
  writeStoredCart,
  type PersistedCartState,
} from './utils/cart';
import {
  fetchCloudInventory,
  saveCloudInventory,
  type CloudInventorySaveResult,
  type CloudSyncState,
} from './utils/inventoryCloud';
import { fetchInventoryOverride } from './utils/inventorySync';
import {
  extractIngredientHighlights,
  resolveLotCategory,
  resolveLotImageUrl,
} from './utils/lotCategories';
import {
  appendAttributionToMessage,
  captureAttributionFromUrl,
  initMarketingPixels,
  readStoredAttribution,
  trackAddToCart,
  trackLotSelect,
  trackPageView,
  trackViewStorefront,
  trackWhatsAppLead,
} from './utils/marketingTracking';
import {
  appendReferralToMessage,
  captureAndTrackReferralFromUrl,
  clearStoredActiveReferral,
  fetchAllOroLotSummaries,
  normalizeLotKey,
  readStoredActiveReferral,
  type ActiveReferral,
  type LotPassportSummary,
} from './utils/passportClient';
import { sortStorefrontLots } from './utils/storefrontSort';
import {
  WHATSAPP_CLUB_URL,
  buildB2BWhatsAppMessage,
  buildCartWhatsAppMessage,
  buildGeneralWhatsAppMessage,
  buildWaitlistWhatsAppMessage,
  buildWhatsAppUrl,
  formatBlockPrice,
  resolveActiveWhatsAppPhone,
  resolveLotPricePerGram,
} from './utils/whatsapp';

const INITIAL_INVENTORY = rawInventory as InventoryData;
const ADMIN_STORAGE_KEY = 'oro_purpura_admin_inventory_v2';
const PENDING_LAB_TRANSFER_KEY = 'oro_purpura_pending_lab_transfer_v3';

type PageView = 'home' | 'storefront' | 'admin' | 'lab' | 'trace' | 'guide' | 'science';

function readPendingLabTransfer(): RecipeToLotPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_LAB_TRANSFER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RecipeToLotPayload;
    return parsed && typeof parsed.sourceRecipeId === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeInventoryData(data: InventoryData): InventoryData {
  const normalizedPhone = resolveActiveWhatsAppPhone(data.config.whatsappPhone);
  if (normalizedPhone === data.config.whatsappPhone) {
    return data;
  }
  return {
    ...data,
    config: {
      ...data.config,
      whatsappPhone: normalizedPhone,
    },
  };
}

function loadInitialInventory(): InventoryData {
  if (typeof window === 'undefined') return normalizeInventoryData(INITIAL_INVENTORY);
  try {
    const saved = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as InventoryData;
      if (parsed && Array.isArray(parsed.lots) && parsed.config) {
        return normalizeInventoryData(parsed);
      }
    }
  } catch {
    // Ignore malformed localStorage
  }
  return normalizeInventoryData(INITIAL_INVENTORY);
}

function writeLocalInventoryCache(next: InventoryData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function extractTraceParams(): { lote: string | null; bloque: string | null } {
  if (typeof window === 'undefined') return { lote: null, bloque: null };
  const params = new URLSearchParams(window.location.search);
  const pathMatch = window.location.pathname.match(/\/trace\/([^/]+)/i);
  const pathLot = pathMatch?.[1] ? decodeURIComponent(pathMatch[1]).trim() : null;
  const lote = params.get('lote')?.trim() || params.get('batch')?.trim() || pathLot || null;
  const bloque = params.get('bloque')?.trim() || null;
  return { lote, bloque };
}

function detectInitialPage(): PageView {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (path.startsWith('/lab') || path.startsWith('/admin/lab')) return 'lab';
  if (path.startsWith('/admin') || params.get('admin') === '1') return 'admin';
  if (
    path.startsWith('/instruccion') ||
    path.startsWith('/instrucciones') ||
    path.startsWith('/guia-10x10') ||
    path.startsWith('/usage-label')
  ) {
    return 'guide';
  }
  if (path.startsWith('/trace') || params.has('lote') || params.has('batch')) return 'trace';
  if (
    path.startsWith('/ciencia') ||
    path.startsWith('/biohacker') ||
    path.startsWith('/codex') ||
    path.startsWith('/bio')
  ) {
    return 'science';
  }
  if (path.startsWith('/bloques') || path.startsWith('/tienda') || path.startsWith('/shop')) {
    return 'storefront';
  }
  return 'home';
}

export function App() {
  const [lang, setLang] = useState<Lang>('es');
  const [page, setPage] = useState<PageView>(detectInitialPage);
  const [pendingLabTransfer, setPendingLabTransfer] = useState<RecipeToLotPayload | null>(
    readPendingLabTransfer,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showFloatingCta, setShowFloatingCta] = useState(false);
  const [inventory, setInventory] = useState<InventoryData>(loadInitialInventory);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('loading');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudUpdatedAt, setCloudUpdatedAt] = useState<string | null>(null);
  const inventoryRef = useRef<InventoryData>(inventory);
  useEffect(() => {
    inventoryRef.current = inventory;
  }, [inventory]);
  const mutationVersionRef = useRef(0);
  const inFlightSavesRef = useRef(0);
  const saveQueueRef = useRef<Promise<CloudInventorySaveResult>>(
    Promise.resolve({ ok: true }),
  );
  const [storefrontInitialLotId, setStorefrontInitialLotId] = useState<string | null>(null);
  const [storefrontSelectNonce, setStorefrontSelectNonce] = useState(0);
  const [traceParams, setTraceParams] = useState<{ lote: string | null; bloque: string | null }>(
    extractTraceParams,
  );
  const [cartState, setCartState] = useState<PersistedCartState>(readStoredCart);
  const cartStateRef = useRef<PersistedCartState>(cartState);
  useEffect(() => {
    cartStateRef.current = cartState;
  }, [cartState]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [cartToast, setCartToast] = useState<string | null>(null);
  const [reconciledRemovedCount, setReconciledRemovedCount] = useState(0);
  const [activeReferral, setActiveReferral] = useState<ActiveReferral | null>(
    readStoredActiveReferral,
  );
  const [referralBannerDismissed, setReferralBannerDismissed] = useState(false);
  const [lotRatingSummaries, setLotRatingSummaries] = useState<
    Record<string, LotPassportSummary>
  >({});
  const toastTimerRef = useRef<number | null>(null);

  const showCartToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(toastTimerRef.current);
    }
    setCartToast(message);
    if (typeof window !== 'undefined') {
      toastTimerRef.current = window.setTimeout(() => {
        setCartToast(null);
        toastTimerRef.current = null;
      }, 2400);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void captureAndTrackReferralFromUrl().then((ref) => {
      if (!cancelled && ref) {
        setActiveReferral(ref);
      }
    });
    void fetchAllOroLotSummaries().then((summaries) => {
      if (!cancelled) {
        setLotRatingSummaries(summaries);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const t = CONTENT[lang];

  useEffect(() => {
    const onScroll = () => {
      setShowFloatingCta(window.scrollY > 380);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const pullFromCloud = useCallback(async (signal?: AbortSignal) => {
    if (inFlightSavesRef.current > 0) return;
    const startVersion = mutationVersionRef.current;
    const cloudRes = await fetchCloudInventory(signal);
    if (
      signal?.aborted ||
      inFlightSavesRef.current > 0 ||
      mutationVersionRef.current !== startVersion
    ) {
      return;
    }

    if (cloudRes.ok && cloudRes.inventory) {
      let resolved = normalizeInventoryData(cloudRes.inventory);
      const sheetRes = await fetchInventoryOverride(resolved, signal);
      if (
        signal?.aborted ||
        inFlightSavesRef.current > 0 ||
        mutationVersionRef.current !== startVersion
      ) {
        return;
      }
      if (sheetRes.syncedFromSheets) {
        resolved = normalizeInventoryData(sheetRes.data);
      }
      inventoryRef.current = resolved;
      setInventory(resolved);
      writeLocalInventoryCache(resolved);
      setCloudSyncState('synced');
      setCloudSyncError(null);
      setCloudUpdatedAt(cloudRes.updatedAt ?? null);
      return;
    }

    if (cloudRes.ok && cloudRes.inventory === null) {
      setCloudSyncState('empty');
      setCloudSyncError(null);
      const sheetRes = await fetchInventoryOverride(loadInitialInventory(), signal);
      if (
        !signal?.aborted &&
        inFlightSavesRef.current === 0 &&
        mutationVersionRef.current === startVersion &&
        sheetRes.syncedFromSheets
      ) {
        const normalized = normalizeInventoryData(sheetRes.data);
        inventoryRef.current = normalized;
        setInventory(normalized);
      }
      return;
    }

    setCloudSyncState('error');
    setCloudSyncError(cloudRes.error ?? 'Error de conexión con la nube');
    const sheetRes = await fetchInventoryOverride(loadInitialInventory(), signal);
    if (
      !signal?.aborted &&
      inFlightSavesRef.current === 0 &&
      mutationVersionRef.current === startVersion &&
      sheetRes.syncedFromSheets
    ) {
      const normalized = normalizeInventoryData(sheetRes.data);
      inventoryRef.current = normalized;
      setInventory(normalized);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => pullFromCloud(controller.signal));

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void pullFromCloud();
      }
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        void pullFromCloud();
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) {
        const nextCart = readStoredCart();
        cartStateRef.current = nextCart;
        setCartState(nextCart);
        return;
      }
      if (e.key !== ADMIN_STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as InventoryData;
        if (parsed && Array.isArray(parsed.lots) && parsed.config) {
          const normalized = normalizeInventoryData(parsed);
          mutationVersionRef.current += 1;
          inventoryRef.current = normalized;
          setInventory(normalized);
        }
      } catch {
        // ignore malformed storage updates
      }
    };
    window.addEventListener('focus', onVisibilityOrFocus);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    return () => {
      controller.abort();
      window.removeEventListener('focus', onVisibilityOrFocus);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [pullFromCloud]);

  useEffect(() => {
    const onPopState = () => {
      const nextPage = detectInitialPage();
      setPage(nextPage);
      setTraceParams(extractTraceParams());
      if (nextPage === 'home' || nextPage === 'storefront') {
        void pullFromCloud();
      }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [pullFromCloud]);

  useEffect(() => {
    document.documentElement.lang = lang;
    if (page === 'storefront') {
      document.title = `${t.showcase.title} - ORO PÚRPURA`;
    } else if (page === 'science') {
      document.title = SCIENCE_CODEX_CONTENT[lang].meta.title;
    } else if (page === 'lab') {
      document.title = 'Flavor Lab OS 3.0 — ORO PÚRPURA';
    } else if (page === 'admin') {
      document.title = 'Admin Producción - ORO PÚRPURA';
    } else if (page === 'guide') {
      document.title = 'Instrucción de Uso 10×10 cm - ORO PÚRPURA';
    } else if (page === 'trace') {
      document.title = 'Trazabilidad - ORO PÚRPURA';
    } else {
      document.title = t.meta.title;
    }
  }, [lang, page, t.meta.title, t.showcase.title]);

  const enqueueCloudSave = useCallback(
    (next: InventoryData): Promise<CloudInventorySaveResult> => {
      const queuedSave = saveQueueRef.current
        .catch(() => ({ ok: false }) as CloudInventorySaveResult)
        .then(async () => {
          inFlightSavesRef.current += 1;
          setCloudSyncState('saving');
          setCloudSyncError(null);
          try {
            const res = await saveCloudInventory(next);
            if (res.ok) {
              setCloudSyncState('synced');
              setCloudSyncError(null);
              setCloudUpdatedAt(res.updatedAt ?? new Date().toISOString());
            } else {
              setCloudSyncState('error');
              setCloudSyncError(res.error ?? 'No se pudo guardar en la nube');
            }
            return res;
          } finally {
            inFlightSavesRef.current = Math.max(0, inFlightSavesRef.current - 1);
          }
        });
      saveQueueRef.current = queuedSave;
      return queuedSave;
    },
    [],
  );

  const pushToCloud = useCallback(
    (next?: InventoryData) => enqueueCloudSave(next ?? inventoryRef.current),
    [enqueueCloudSave],
  );

  const handleSaveInventory = useCallback(
    (nextOrUpdater: InventoryData | ((prev: InventoryData) => InventoryData)) => {
      const next =
        typeof nextOrUpdater === 'function'
          ? nextOrUpdater(inventoryRef.current)
          : nextOrUpdater;
      mutationVersionRef.current += 1;
      inventoryRef.current = next;
      setInventory(next);
      writeLocalInventoryCache(next);
      return enqueueCloudSave(next);
    },
    [enqueueCloudSave],
  );

  const handleResetInventory = useCallback(() => {
    try {
      window.localStorage.removeItem(ADMIN_STORAGE_KEY);
    } catch {
      // ignore
    }
    mutationVersionRef.current += 1;
    inventoryRef.current = INITIAL_INVENTORY;
    setInventory(INITIAL_INVENTORY);
    return enqueueCloudSave(INITIAL_INVENTORY);
  }, [enqueueCloudSave]);

  const navigateTo = (nextPage: PageView, anchorId?: string) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    setCartDrawerOpen(false);
    const targetPath =
      nextPage === 'storefront'
        ? '/bloques'
        : nextPage === 'science'
          ? '/ciencia'
          : nextPage === 'lab'
            ? '/lab'
            : nextPage === 'admin'
              ? '/admin'
              : nextPage === 'guide'
                ? '/instruccion'
                : nextPage === 'trace'
                  ? '/trace'
                  : '/';
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    if (nextPage === 'home' || nextPage === 'storefront') {
      void pullFromCloud();
    }
    if (anchorId && nextPage === 'home') {
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', `/#${anchorId}`);
      }
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLabStandaloneTransfer = useCallback((payload: RecipeToLotPayload) => {
    setPendingLabTransfer(payload);
    try {
      window.sessionStorage.setItem(PENDING_LAB_TRANSFER_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    setPage('admin');
    setMobileMenuOpen(false);
    setCartDrawerOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleConsumePendingLabTransfer = useCallback(() => {
    setPendingLabTransfer(null);
    try {
      window.sessionStorage.removeItem(PENDING_LAB_TRANSFER_KEY);
    } catch {
      // ignore
    }
  }, []);

  const activeLots = sortStorefrontLots(
    inventory.lots.filter((lot) => lot.active),
    inventory.config,
    'price-asc',
  );
  const totalAvailableBlocks = activeLots.reduce(
    (sum, lot) => sum + lot.blocks.filter((block) => block.status === 'disponible').length,
    0,
  );

  useEffect(() => {
    captureAttributionFromUrl();
    if (page === 'home' && typeof window !== 'undefined' && window.location.hash) {
      const hashId = window.location.hash.replace(/^#/, '').trim();
      if (hashId) {
        window.setTimeout(() => {
          document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      }
    }
  }, [page]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    const isAdminRoute = page === 'admin' || page === 'lab';
    const isNoIndexRoute = isAdminRoute || page === 'guide';
    const canonicalUrl =
      page === 'storefront'
        ? 'https://oropurpura.incatrailfoods.com/bloques'
        : page === 'science'
          ? 'https://oropurpura.incatrailfoods.com/ciencia'
          : page === 'trace'
            ? `https://oropurpura.incatrailfoods.com${window.location.pathname}`
            : page === 'lab'
              ? 'https://oropurpura.incatrailfoods.com/lab'
              : page === 'admin'
                ? 'https://oropurpura.incatrailfoods.com/admin'
                : page === 'guide'
                  ? 'https://oropurpura.incatrailfoods.com/instruccion'
                  : 'https://oropurpura.incatrailfoods.com/';

    const pageTitle =
      page === 'storefront'
        ? `${t.showcase.title} - ORO PÚRPURA`
        : page === 'science'
          ? SCIENCE_CODEX_CONTENT[lang].meta.title
          : page === 'lab'
            ? 'Flavor Lab OS 3.0 — ORO PÚRPURA'
            : page === 'admin'
              ? 'Admin Producción - ORO PÚRPURA'
              : page === 'guide'
                ? 'Instrucción de Uso 10×10 cm - ORO PÚRPURA'
                : page === 'trace'
                  ? 'Trazabilidad de Lotes - ORO PÚRPURA'
                  : t.meta.title;

    const pageDescription =
      page === 'storefront'
        ? lang === 'es'
          ? 'Explora y reserva bloques únicos numerados de pasta viva de cacao púrpura de Zamora-Chinchipe (700–1,400 m) con sinergia de especias amazónicas para máxima absorción, 0% fermentación y Trato Directo. Envíos en 24–48 h por Servientrega a todo el Ecuador.'
          : 'Browse and reserve numbered blocks of intact-forest living purple cacao paste from Zamora-Chinchipe (700–1,400 m) crafted with Amazonian spices for maximum absorption.'
        : page === 'science'
          ? SCIENCE_CODEX_CONTENT[lang].meta.description
          : page === 'trace'
            ? lang === 'es'
              ? 'Pasaporte público de origen en Zamora-Chinchipe, familias productoras y chakras, fecha de cosecha, estabilización suave al vacío con tecnología propia y trazabilidad verificable en Base L2.'
              : 'Public origin passport from Zamora-Chinchipe, chakra harvest provenance, proprietary gentle vacuum stabilization, and Base L2 blockchain traceability.'
            : page === 'guide'
              ? 'Etiqueta imprimible 10×10 cm de instrucciones de preparación y conservación para envases de cacao púrpura vivo ORO PÚRPURA.'
              : page === 'lab'
                ? 'Estudio privado de I+D, formulación de cacao púrpura FMAD, biblioteca científica y evaluación sensorial.'
                : page === 'admin'
                  ? 'Oficina privada de gestión de inventario, lotes y etiquetas ORO PÚRPURA.'
                  : lang === 'es'
                    ? 'Pasta viva de cacao púrpura de Zamora-Chinchipe (700–1,400 m) con sinergia de especias amazónicas para máxima absorción, 0% fermentación y 0% tueste. Sellado al vacío en origen y Trato Directo. Envíos Servientrega a todo el Ecuador.'
                    : 'Unfermented, unroasted intact-forest heirloom purple cacao paste from Zamora-Chinchipe (700–1,400 m) paired with Amazonian spices for maximum absorption. Vacuum-sealed at origin with Servientrega shipping.';

    document.title = pageTitle;

    const setMetaContent = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };

    setMetaContent('meta[name="robots"]', isNoIndexRoute ? 'noindex, nofollow' : 'index, follow');
    setMetaContent('meta[name="description"]', pageDescription);
    setMetaContent('meta[property="og:title"]', pageTitle);
    setMetaContent('meta[property="og:description"]', pageDescription);
    setMetaContent('meta[property="og:url"]', canonicalUrl);
    setMetaContent('meta[name="twitter:title"]', pageTitle);
    setMetaContent('meta[name="twitter:description"]', pageDescription);

    const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.href = canonicalUrl;
    }
    if (!isNoIndexRoute) {
      document.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]').forEach((link) => {
        link.href = canonicalUrl;
      });
    }

    initMarketingPixels(inventory.config.marketing, isNoIndexRoute);
    trackPageView(window.location.pathname, pageTitle, isNoIndexRoute);
    if (page === 'storefront') {
      trackViewStorefront(activeLots.length, totalAvailableBlocks);
    }
  }, [page, lang, t.meta.title, t.showcase.title, inventory.config.marketing, activeLots.length, totalAvailableBlocks]);

  const cartSummary = resolveCartSummary(cartState.items, inventory, lang);

  useEffect(() => {
    if (cloudSyncState === 'loading' || cartSummary.removedRefs.length === 0) return;
    const removedKeys = new Set(
      cartSummary.removedRefs.map((ref) => makeCartBlockKey(ref.lotId, ref.blockId)),
    );
    const prev = cartStateRef.current;
    const filtered = prev.items.filter(
      (item) => !removedKeys.has(makeCartBlockKey(item.lotId, item.blockId)),
    );
    if (filtered.length === prev.items.length) return;
    const next = { ...prev, items: filtered };
    cartStateRef.current = next;
    setCartState(next);
    writeStoredCart(next);
    setReconciledRemovedCount((count) => count + (prev.items.length - filtered.length));
  }, [cloudSyncState, cartSummary.removedRefs]);

  const handleToggleCartBlock = useCallback(
    (lotId: string, blockId: string) => {
      const prev = cartStateRef.current;
      const { next, added } = toggleCartRef(prev.items, lotId, blockId);
      const nextState: PersistedCartState = { ...prev, items: next };
      cartStateRef.current = nextState;
      setCartState(nextState);
      writeStoredCart(nextState);

      const nextSummary = resolveCartSummary(next, inventoryRef.current, lang);
      if (added) {
        const addedKey = makeCartBlockKey(lotId, blockId);
        const addedItem = nextSummary.items.find((item) => item.key === addedKey);
        if (addedItem) {
          trackAddToCart(addedItem.lotId, addedItem.blockId, addedItem.lotTitle, addedItem.priceUsd);
        }
        showCartToast(t.cart.toastAdded(blockId, nextSummary.totalFormatted));
      } else {
        showCartToast(t.cart.toastRemoved(blockId));
      }
    },
    [lang, showCartToast, t.cart],
  );

  const handleAddCartBlock = useCallback(
    (lotId: string, blockId: string) => {
      const prev = cartStateRef.current;
      if (hasCartRef(prev.items, lotId, blockId)) return;
      const next = addCartRef(prev.items, lotId, blockId);
      const nextState: PersistedCartState = { ...prev, items: next };
      cartStateRef.current = nextState;
      setCartState(nextState);
      writeStoredCart(nextState);

      const nextSummary = resolveCartSummary(next, inventoryRef.current, lang);
      const addedKey = makeCartBlockKey(lotId, blockId);
      const addedItem = nextSummary.items.find((item) => item.key === addedKey);
      if (addedItem) {
        trackAddToCart(addedItem.lotId, addedItem.blockId, addedItem.lotTitle, addedItem.priceUsd);
      }
      showCartToast(t.cart.toastAdded(blockId, nextSummary.totalFormatted));
    },
    [lang, showCartToast, t.cart],
  );

  const handleRemoveCartBlock = useCallback(
    (lotId: string, blockId: string) => {
      const prev = cartStateRef.current;
      const next = removeCartRef(prev.items, lotId, blockId);
      if (next === prev.items) return;
      const nextState: PersistedCartState = { ...prev, items: next };
      cartStateRef.current = nextState;
      setCartState(nextState);
      writeStoredCart(nextState);
      showCartToast(t.cart.toastRemoved(blockId));
    },
    [showCartToast, t.cart],
  );

  const handleClearCart = useCallback(() => {
    const prev = cartStateRef.current;
    if (prev.items.length === 0) return;
    const nextState: PersistedCartState = { ...prev, items: [] };
    cartStateRef.current = nextState;
    setCartState(nextState);
    writeStoredCart(nextState);
  }, []);

  const handleCartCityChange = useCallback((city: string) => {
    const prev = cartStateRef.current;
    const sanitized = city.slice(0, 80);
    if (prev.city === sanitized) return;
    const nextState: PersistedCartState = { ...prev, city: sanitized };
    cartStateRef.current = nextState;
    setCartState(nextState);
    writeStoredCart(nextState);
  }, []);

  const b2bDiscount = inventory.config.b2bDiscountPercent ?? 40;
  const generalWaMessage = buildGeneralWhatsAppMessage(
    lang,
    inventory.config.whatsappTemplates,
  );
  const b2bWaMessage = buildB2BWhatsAppMessage(
    lang,
    b2bDiscount,
    inventory.config.b2bMinKgPerMonth,
    inventory.config.whatsappTemplates,
  );
  const appendUtmEnabled = inventory.config.marketing?.appendUtmToWhatsApp !== false;
  const hasCartOrder = cartSummary.itemCount > 0;
  const cartWaMessage = hasCartOrder
    ? buildCartWhatsAppMessage({
        lang,
        items: cartSummary.items,
        city: cartState.city,
      })
    : null;
  const effectiveWaMessage = cartWaMessage ?? generalWaMessage;
  const referralEffectiveWaMessage = appendReferralToMessage(
    effectiveWaMessage,
    activeReferral,
    lang,
  );
  const trackedEffectiveWaMessage = appendAttributionToMessage(
    referralEffectiveWaMessage,
    readStoredAttribution(),
    appendUtmEnabled,
  );
  const effectiveWaHref = buildWhatsAppUrl(
    inventory.config.whatsappPhone,
    trackedEffectiveWaMessage,
  );
  const buildWaTracking = (source: string) =>
    hasCartOrder
      ? {
          kind: 'cart' as const,
          source,
          lotId: cartSummary.lotIds.join(', '),
          blockId: cartSummary.blockIds.join(', '),
          valueUsd: cartSummary.totalUsd,
        }
      : {
          kind: 'general' as const,
          source,
        };
  const waitlistGeneralMessage = buildWaitlistWhatsAppMessage({ lang });
  const trackedWaitlistGeneralMessage = appendAttributionToMessage(
    waitlistGeneralMessage,
    readStoredAttribution(),
    appendUtmEnabled,
  );

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    anchorId: string,
  ) => {
    e.preventDefault();
    if (page !== 'home') {
      navigateTo('home', anchorId);
    } else {
      setMobileMenuOpen(false);
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', `/#${anchorId}`);
      }
      document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openStorefront = (e?: React.MouseEvent, lotId?: string) => {
    if (e) e.preventDefault();
    setStorefrontInitialLotId(lotId ?? null);
    if (lotId) {
      setStorefrontSelectNonce((prev) => prev + 1);
    }
    navigateTo('storefront');
  };

  const openScience = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    navigateTo('science');
  };

  const isBuyerPage = page !== 'admin' && page !== 'guide';
  const rootClasses = [
    `page-${page}`,
    page === 'home' && !hasCartOrder ? 'has-floating-cta' : '',
    isBuyerPage && hasCartOrder ? 'has-cart-dock' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (page === 'lab') {
    return (
      <LabStandaloneApp
        onExitToAdmin={() => navigateTo('admin')}
        onTransferToSection01={handleLabStandaloneTransfer}
      />
    );
  }

  return (
    <div id="top" className={rootClasses}>
      {/* Sticky Header */}
      <header className="site-header">
        <div className="container header-inner">
          <BrandLogo
            showParentLink
            parentPrefix={t.common.parentPrefix}
            onNavigateHome={page !== 'home' ? () => navigateTo('home') : undefined}
          />

          <nav className="header-nav" aria-label="Primary">
            <a href="/#diferencia" onClick={(e) => handleAnchorClick(e, 'diferencia')}>
              {t.nav.difference}
            </a>
            <a href="/#sinergia" onClick={(e) => handleAnchorClick(e, 'sinergia')}>
              {t.nav.synergy}
            </a>
            <a href="/#cosechas" onClick={(e) => handleAnchorClick(e, 'cosechas')}>
              {t.nav.blocks}
            </a>
            <a href="/#beneficios" onClick={(e) => handleAnchorClick(e, 'beneficios')}>
              {t.nav.benefits}
            </a>
            <a href="/#como-usar" onClick={(e) => handleAnchorClick(e, 'como-usar')}>
              {t.nav.howToUse}
            </a>
            <a href="/#origen" onClick={(e) => handleAnchorClick(e, 'origen')}>
              {t.nav.origin}
            </a>
            <a href="/#faq" onClick={(e) => handleAnchorClick(e, 'faq')}>
              {t.nav.faq}
            </a>
            <a
              href="/#b2b"
              className="nav-b2b-pill"
              onClick={(e) => handleAnchorClick(e, 'b2b')}
            >
              {t.nav.b2b}
            </a>
            <a
              href="/ciencia"
              className={`nav-codex-pill ${page === 'science' ? 'is-active' : ''}`}
              onClick={(e) => openScience(e)}
            >
              <span className="nav-codex-spark" aria-hidden="true">
                ◈
              </span>
              <span>{t.codexPortal.navLabel}</span>
            </a>
          </nav>

          <div className={`header-controls ${hasCartOrder ? 'has-cart-items' : ''}`}>
            <div className="lang-switch" role="group" aria-label="Language">
              <button
                type="button"
                className={`lang-btn ${lang === 'es' ? 'active' : ''}`}
                onClick={() => setLang('es')}
                aria-pressed={lang === 'es'}
              >
                ES
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="lang-compact-btn mono"
              onClick={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
              aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
              title={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
            >
              {lang === 'es' ? 'EN' : 'ES'}
            </button>

            {page !== 'storefront' && (
              <a
                href="/bloques"
                className={`header-buy-cta ${hasCartOrder ? 'hide-on-xs-with-cart' : ''}`}
                onClick={(e) => openStorefront(e)}
              >
                <span className="header-buy-dot" aria-hidden="true" />
                <span>{t.nav.buyCta}</span>
                {totalAvailableBlocks > 0 && (
                  <span className="header-buy-badge mono">{totalAvailableBlocks}</span>
                )}
              </a>
            )}

            {isBuyerPage && (
              <button
                type="button"
                className={`header-cart-btn ${hasCartOrder ? 'has-items' : ''}`}
                onClick={() => setCartDrawerOpen(true)}
                aria-label={t.cart.headerAriaLabel(
                  cartSummary.itemCount,
                  cartSummary.totalFormatted,
                )}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 8h12l-1 12H7L6 8z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9 8V6a3 3 0 0 1 6 0v2"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>
                {hasCartOrder ? (
                  <>
                    <span className="header-cart-count mono">{cartSummary.itemCount}</span>
                    <span className="header-cart-total mono">{cartSummary.totalFormatted}</span>
                  </>
                ) : (
                  <span className="header-cart-label">{t.cart.headerLabel}</span>
                )}
              </button>
            )}

            <a
              href={effectiveWaHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`header-wa-outline ${hasCartOrder ? 'has-cart-order' : ''}`}
              onClick={() => trackWhatsAppLead(buildWaTracking('header_wa_btn'))}
            >
              <span className="wa-dot" aria-hidden="true" />
              <span>
                {hasCartOrder
                  ? t.cart.headerWhatsappOrderLabel(cartSummary.totalFormatted)
                  : t.nav.whatsappDirect}
              </span>
            </a>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <span aria-hidden="true">✕</span>
              ) : (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path
                    d="M2 5h14M2 9h14M2 13h14"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="square"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="mobile-drawer">
            <a href="/bloques" className="mobile-shop-link" onClick={(e) => openStorefront(e)}>
              {t.nav.buyCta} - {t.nav.blocks} ({totalAvailableBlocks}) →
            </a>
            {isBuyerPage && hasCartOrder && (
              <button
                type="button"
                className="mobile-cart-link"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCartDrawerOpen(true);
                }}
              >
                <span>
                  {t.cart.drawerTitle} ({t.cart.itemCountBadge(cartSummary.itemCount)} ·{' '}
                  {cartSummary.totalFormatted})
                </span>
                <span aria-hidden="true">→</span>
              </button>
            )}
            <a href="/#diferencia" onClick={(e) => handleAnchorClick(e, 'diferencia')}>
              {t.nav.difference}
            </a>
            <a href="/#sinergia" onClick={(e) => handleAnchorClick(e, 'sinergia')}>
              {t.nav.synergy}
            </a>
            <a href="/#cosechas" onClick={(e) => handleAnchorClick(e, 'cosechas')}>
              {t.nav.blocks}
            </a>
            <a href="/#beneficios" onClick={(e) => handleAnchorClick(e, 'beneficios')}>
              {t.nav.benefits}
            </a>
            <a href="/#como-usar" onClick={(e) => handleAnchorClick(e, 'como-usar')}>
              {t.nav.howToUse}
            </a>
            <a href="/#origen" onClick={(e) => handleAnchorClick(e, 'origen')}>
              {t.nav.origin}
            </a>
            <a href="/#faq" onClick={(e) => handleAnchorClick(e, 'faq')}>
              {t.nav.faq}
            </a>
            <a
              href="/#b2b"
              className="mobile-b2b-link"
              onClick={(e) => handleAnchorClick(e, 'b2b')}
            >
              {t.nav.b2b} →
            </a>
            <a
              href="/ciencia"
              className="mobile-codex-link"
              onClick={(e) => openScience(e)}
            >
              ◈ {t.codexPortal.footerLink} →
            </a>
            <a
              href={WHATSAPP_CLUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mobile-club-link"
              onClick={() => {
                setMobileMenuOpen(false);
                trackWhatsAppLead({ kind: 'club', source: 'mobile_drawer_club' });
              }}
            >
              <span className="wa-dot" aria-hidden="true" />
              <span>{t.club.mobileLinkLabel}</span>
            </a>
            <div className="mobile-drawer-cta">
              <WhatsAppAction
                phone={inventory.config.whatsappPhone}
                label={
                  hasCartOrder
                    ? t.cart.whatsappWithCartLabel(cartSummary.totalFormatted)
                    : t.nav.whatsappDirect
                }
                message={effectiveWaMessage}
                copyLabel={t.common.copyText}
                copiedLabel={t.common.copied}
                appendUtm={appendUtmEnabled}
                tracking={buildWaTracking('mobile_drawer')}
                fullWidth
              />
            </div>
          </div>
        )}
      </header>

      <main>
        {isBuyerPage && activeReferral && !referralBannerDismissed && (
          <div className="referral-invite-bar" role="status">
            <div className="container referral-invite-bar-inner">
              <div className="referral-invite-copy">
                <span className="referral-invite-badge mono">5 BEAN CHALLENGE</span>
                <span>
                  {lang === 'es'
                    ? `${activeReferral.referrerFirstName} te invitó: recibe +30 g de granos púrpura vivos gratis en tu primer bloque (${activeReferral.code}).`
                    : `${activeReferral.referrerFirstName} invited you: get +30 g of free living purple cacao beans on your first block (${activeReferral.code}).`}
                </span>
              </div>
              <div className="referral-invite-actions">
                {page !== 'storefront' && (
                  <a
                    href="/bloques"
                    className="referral-invite-cta mono"
                    onClick={(e) => openStorefront(e)}
                  >
                    {lang === 'es' ? 'Ver bloques →' : 'View blocks →'}
                  </a>
                )}
                <button
                  type="button"
                  className="referral-invite-dismiss"
                  aria-label={lang === 'es' ? 'Cerrar aviso' : 'Dismiss banner'}
                  onClick={() => {
                    setReferralBannerDismissed(true);
                  }}
                  onDoubleClick={() => {
                    clearStoredActiveReferral();
                    setActiveReferral(null);
                  }}
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        )}
        {page === 'admin' ? (
          <AdminView
            inventory={inventory}
            initialTab={
              typeof window !== 'undefined' &&
              window.location.pathname.toLowerCase().startsWith('/admin/lab')
                ? 'lab'
                : undefined
            }
            cloudSyncState={cloudSyncState}
            cloudSyncError={cloudSyncError}
            cloudUpdatedAt={cloudUpdatedAt}
            onPushToCloud={() => void pushToCloud()}
            onPullFromCloud={() => void pullFromCloud()}
            onSaveInventory={handleSaveInventory}
            onResetToDefault={handleResetInventory}
            onBackToHome={() => navigateTo('home')}
            onGoToShop={() => navigateTo('storefront')}
            onOpenStandaloneLab={() => navigateTo('lab')}
            pendingLabTransfer={pendingLabTransfer}
            onConsumePendingLabTransfer={handleConsumePendingLabTransfer}
          />
        ) : page === 'trace' ? (
          <TraceabilityView
            lots={[...inventory.lots, ...LEGACY_RELEASED_LOTS]}
            pricePerGramUsd={inventory.config.pricePerGramUsd}
            lotParam={traceParams.lote}
            blockParam={traceParams.bloque}
            onBackToShop={() => navigateTo('storefront')}
            lang={lang}
            whatsappPhone={inventory.config.whatsappPhone}
            activeReferral={activeReferral}
            isBlockInCart={(lotId, blockId) => hasCartRef(cartSummary.items, lotId, blockId)}
            onToggleCartBlock={handleToggleCartBlock}
            cartCount={cartSummary.itemCount}
            cartTotalFormatted={cartSummary.totalFormatted}
            cartWhatsAppHref={hasCartOrder ? effectiveWaHref : undefined}
            cartLotIds={cartSummary.lotIds}
            cartBlockIds={cartSummary.blockIds}
            cartTotalUsd={cartSummary.totalUsd}
          />
        ) : page === 'guide' ? (
          <UsageGuideLabelModal
            standalone
            initialLang={lang}
            whatsappPhone={inventory.config.whatsappPhone}
            onClose={() => navigateTo('home')}
          />
        ) : page === 'science' ? (
          <ScienceCodexView
            lang={lang}
            availableBlocksCount={totalAvailableBlocks}
            whatsappPhone={inventory.config.whatsappPhone}
            onBackToHome={() => navigateTo('home')}
            onOpenStorefront={() => openStorefront()}
            cartCount={cartSummary.itemCount}
            cartTotalFormatted={cartSummary.totalFormatted}
            cartWaMessage={cartWaMessage}
            cartLotIds={cartSummary.lotIds}
            cartBlockIds={cartSummary.blockIds}
            cartTotalUsd={cartSummary.totalUsd}
            appendUtm={appendUtmEnabled}
          />
        ) : page === 'storefront' ? (
          <LiveLotShowcase
            key={`${storefrontInitialLotId ?? 'default'}-${storefrontSelectNonce}`}
            lang={lang}
            t={t}
            config={inventory.config}
            lots={inventory.lots}
            initialLotId={storefrontInitialLotId}
            onBackToHome={() => navigateTo('home')}
            onOpenScience={(e) => openScience(e)}
            cart={cartSummary}
            cartCity={cartState.city}
            onCartCityChange={handleCartCityChange}
            cartWaMessage={cartWaMessage}
            generalWaMessage={generalWaMessage}
            reconciledRemovedCount={reconciledRemovedCount}
            onDismissReconciled={() => setReconciledRemovedCount(0)}
            onToggleCartBlock={handleToggleCartBlock}
            onAddCartBlock={handleAddCartBlock}
            onRemoveCartBlock={handleRemoveCartBlock}
            onClearCart={handleClearCart}
            onOpenCartDrawer={() => setCartDrawerOpen(true)}
            lotRatingSummaries={lotRatingSummaries}
            activeReferral={activeReferral}
          />
        ) : (
          <>
            {/* SCREEN 1: Luminous Editorial Hero - Unobstructed Hero Photography */}
            <section className="hero-stage">
              <div className="container hero-stage-grid">
                <figure className="hero-stage-media">
                  <img
                    src="/images/helio-v2/hero-oro-purpura-full.jpg"
                    alt={t.hero.visualAlt}
                    className="hero-stage-img"
                    width={900}
                    height={1200}
                    fetchPriority="high"
                    decoding="async"
                  />
                  <figcaption className="hero-stage-caption mono">
                    {t.hero.visualBadge}
                  </figcaption>
                </figure>

                <div className="hero-stage-copy">
                  <p className="eyebrow">{t.hero.eyebrow}</p>
                  <h1 className="hero-stage-title">{t.hero.h1}</h1>
                  <p className="hero-stage-subtitle">{t.hero.subtitle}</p>

                  <ul className="hero-spec-list">
                    {t.hero.chips.map((chip) => (
                      <li key={chip} className="hero-spec-item">
                        <span className="hero-spec-mark" aria-hidden="true" />
                        <span>{chip}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="hero-cta-row">
                    {totalAvailableBlocks > 0 ? (
                      <a
                        href="/bloques"
                        className="btn btn-primary btn-lg"
                        onClick={(e) => openStorefront(e)}
                      >
                        {t.hero.ctaPrimary}
                      </a>
                    ) : (
                      <a
                        href={buildWhatsAppUrl(
                          inventory.config.whatsappPhone,
                          trackedWaitlistGeneralMessage,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-lg"
                        onClick={() =>
                          trackWhatsAppLead({ kind: 'waitlist', source: 'hero_waitlist' })
                        }
                      >
                        <span className="wa-dot" aria-hidden="true" />
                        <span>{t.waitlist.ctaLabel}</span>
                      </a>
                    )}
                    <a
                      href="/#diferencia"
                      className="btn btn-secondary btn-lg"
                      onClick={(e) => handleAnchorClick(e, 'diferencia')}
                    >
                      {t.hero.ctaSecondary}
                    </a>
                  </div>

                  <p className="hero-stock-note mono">
                    <span className="status-dot-emerald" aria-hidden="true" />
                    <span>{t.hero.stockNote(totalAvailableBlocks)}</span>
                  </p>
                </div>
              </div>
            </section>

            {/* SCREEN 2: Visual Proof - Purple Living Bean vs Roasted Brown Bean */}
            <section id="diferencia" className="section section-alabaster">
              <div className="container">
                <div className="section-header">
                  <p className="eyebrow">{t.difference.eyebrow}</p>
                  <h2 className="editorial-h2">{t.difference.title}</h2>
                  <p className="section-subtitle">{t.difference.subtitle}</p>
                </div>

                <div className="diff-editorial-grid">
                  <figure className="editorial-figure diff-media-sticky">
                    <div className="editorial-photo-wrap">
                      <img
                        src="/images/helio-v2/glassy-fracture.jpg"
                        alt={t.difference.photoAlt}
                        className="editorial-photo"
                        width={1200}
                        height={896}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="photo-legend-bar mono" aria-hidden="true">
                      <span className="legend-item">
                        <span className="legend-dot legend-dot-purple" />
                        {t.difference.photoLegendLeft}
                      </span>
                      <span className="legend-item">
                        <span className="legend-dot legend-dot-brown" />
                        {t.difference.photoLegendMid}
                      </span>
                      <span className="legend-item">
                        <span className="legend-dot legend-dot-deep" />
                        {t.difference.photoLegendRight}
                      </span>
                    </div>
                    <figcaption className="editorial-caption">
                      {t.difference.photoCaption}
                    </figcaption>
                  </figure>

                  <div className="diff-list-col">
                    <div className="diff-columns-head mono">
                      <span>{t.difference.colConventional}</span>
                      <span className="diff-head-oro">{t.difference.colOro}</span>
                    </div>

                    <div className="diff-rows">
                      {t.difference.rows.map((row, index) => (
                        <article key={row.metric} className="diff-row">
                          <div className="diff-row-header">
                            <span className="diff-row-num mono">0{index + 1}</span>
                            <h3 className="diff-row-metric">{row.metric}</h3>
                            {row.highlight && (
                              <span className="delta-tag mono">{row.highlight}</span>
                            )}
                          </div>
                          <div className="diff-row-pair">
                            <div className="diff-cell diff-cell-conv">
                              <span className="diff-cell-label mono">
                                {t.difference.colConventional}
                              </span>
                              <p>{row.conventional}</p>
                            </div>
                            <div className="diff-cell diff-cell-oro">
                              <span className="diff-cell-label mono">{t.difference.colOro}</span>
                              <p>{row.oro}</p>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>

                    <aside className="diff-craft-note" aria-label={t.difference.craftBoundary.tag}>
                      <span className="diff-craft-tag mono">{t.difference.craftBoundary.tag}</span>
                      <h3 className="diff-craft-title">{t.difference.craftBoundary.title}</h3>
                      <p className="diff-craft-body">{t.difference.craftBoundary.body}</p>
                    </aside>

                    <div className="inline-quiet-cta">
                      <span className="inline-quiet-copy">{t.difference.ctaPrompt}</span>
                      <a
                        href="/bloques"
                        className="btn btn-primary"
                        onClick={(e) => openStorefront(e)}
                      >
                        {t.difference.ctaBtn}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SCREEN 2B: Formula Architecture - Raw Material, Terroir, Tech & Spice Synergy */}
            <section id="sinergia" className="section section-porcelain">
              <div className="container">
                <div className="section-header">
                  <p className="eyebrow">{t.synergy.eyebrow}</p>
                  <h2 className="editorial-h2">{t.synergy.title}</h2>
                  <p className="section-subtitle">{t.synergy.subtitle}</p>
                </div>

                <div className="synergy-pillars-grid">
                  {t.synergy.pillars.map((pillar, idx) => (
                    <article
                      key={pillar.num}
                      className={`synergy-pillar-card ${
                        idx === t.synergy.pillars.length - 1
                          ? 'synergy-pillar-card-accent'
                          : ''
                      }`}
                    >
                      <div className="synergy-card-top mono">
                        <span className="synergy-card-num">{pillar.num}</span>
                        <span className="synergy-card-tag">{pillar.tag}</span>
                      </div>
                      <h3 className="synergy-card-title">{pillar.title}</h3>
                      <p className="synergy-card-desc">{pillar.description}</p>
                    </article>
                  ))}
                </div>

                <div className="synergy-worlds-band">
                  <div className="synergy-worlds-head">
                    <p className="eyebrow">{t.synergy.worldsEyebrow}</p>
                    <h3 className="synergy-worlds-title">{t.synergy.worldsTitle}</h3>
                  </div>

                  <div className="synergy-worlds-grid">
                    {t.synergy.worlds.map((world) => (
                      <article key={world.tag} className="synergy-world-card">
                        <span className="synergy-world-tag mono">{world.tag}</span>
                        <h4 className="synergy-world-title">{world.title}</h4>
                        <p className="synergy-world-desc">{world.description}</p>
                      </article>
                    ))}
                  </div>
                </div>

                <div className="inline-quiet-cta">
                  <span className="inline-quiet-copy">{t.synergy.ctaPrompt}</span>
                  <a
                    href={activeLots.length > 0 ? '/#cosechas' : '/bloques'}
                    className="btn btn-secondary"
                    onClick={(e) =>
                      activeLots.length > 0
                        ? handleAnchorClick(e, 'cosechas')
                        : openStorefront(e)
                    }
                  >
                    {t.synergy.ctaBtn}
                  </a>
                </div>
              </div>
            </section>

            {/* SCREEN 3: Live Harvests Photo Showcase (Direct Buy Entry on Home) */}
            {activeLots.length > 0 && (
              <section id="cosechas" className="section section-alabaster">
                <div className="container">
                  <div className="section-header-row">
                    <div className="section-header" style={{ marginBottom: 0 }}>
                      <p className="eyebrow">{t.homeLots.eyebrow}</p>
                      <h2 className="editorial-h2">{t.homeLots.title}</h2>
                      <p className="section-subtitle">{t.homeLots.subtitle}</p>
                    </div>

                    <a
                      href="/bloques"
                      className="btn btn-secondary section-header-cta"
                      onClick={(e) => openStorefront(e)}
                    >
                      {t.homeLots.viewAllBtn(totalAvailableBlocks)}
                    </a>
                  </div>

                  <div className="home-lots-grid">
                    {activeLots.map((lot) => {
                      const category = resolveLotCategory(lot, inventory.config);
                      const lotPricePerGram = resolveLotPricePerGram(lot, inventory.config);
                      const imageUrl = resolveLotImageUrl(lot, inventory.config);
                      const harvestStr =
                        typeof lot.harvestDate === 'string'
                          ? lot.harvestDate
                          : lot.harvestDate[lang];
                      const availBlocks = lot.blocks
                        .filter((b) => b.status === 'disponible')
                        .sort((a, b) => a.weight_g - b.weight_g);
                      const minWeight = availBlocks[0]?.weight_g ?? null;
                      const fromPrice =
                        minWeight !== null
                          ? formatBlockPrice(minWeight, lotPricePerGram)
                          : null;
                      const entryPriceUsd =
                        minWeight !== null
                          ? Math.round(minWeight * lotPricePerGram * 100) / 100
                          : Math.round(100 * lotPricePerGram * 100) / 100;
                      const cupPrice = formatBlockPrice(20, lotPricePerGram);
                      const highlights = extractIngredientHighlights(lot.formula[lang], lang, 3);
                      const quickBlocks = availBlocks.slice(0, 4);
                      const extraBlocksCount = Math.max(0, availBlocks.length - quickBlocks.length);
                      const selectedInLotCount = availBlocks.filter((b) =>
                        hasCartRef(cartSummary.items, lot.lotId, b.blockId),
                      ).length;

                      return (
                        <article key={lot.lotId} className="home-lot-card">
                          <a
                            href="/bloques"
                            className="home-lot-media"
                            onClick={(e) => {
                              trackLotSelect(lot.lotId, lot.title[lang], entryPriceUsd);
                              openStorefront(e, lot.lotId);
                            }}
                            aria-label={`${lot.title[lang]} - ${t.homeLots.chooseLotBtn}`}
                          >
                            <img
                              key={`${lot.lotId}-${imageUrl}`}
                              src={imageUrl}
                              alt={lot.title[lang]}
                              className="home-lot-img"
                              loading="lazy"
                            />
                            <span className="home-lot-badge mono">
                              {lot.lotId} · {harvestStr}
                            </span>
                            {selectedInLotCount > 0 && (
                              <span className="home-lot-cart-badge mono">
                                {t.cart.lotInCartBadge(selectedInLotCount)}
                              </span>
                            )}
                          </a>

                          <div className="home-lot-body">
                            <div className="home-lot-meta mono">
                              <span>
                                {category.stars} {category.name[lang]}
                              </span>
                                <span>·</span>
                                <span>{lot.altitude}</span>
                                <span>·</span>
                                <span>{t.homeLots.editionSize(lot.blocks.length)}</span>
                                {(() => {
                                  const rating = lotRatingSummaries?.[normalizeLotKey(lot.lotId)];
                                  if (!rating || rating.reviewCount === 0) return null;
                                  return (
                                    <>
                                      <span>·</span>
                                      <span className="lot-rating-pill mono">
                                        ★ {rating.avgRating.toFixed(1)} ({rating.reviewCount})
                                      </span>
                                    </>
                                  );
                                })()}
                              </div>

                            <h3 className="home-lot-title">{lot.title[lang]}</h3>
                            <p className="home-lot-origin">{lot.origin[lang]}</p>
                            <p className="home-lot-notes">{lot.tastingNotes[lang]}</p>

                            {highlights.length > 0 && (
                              <div className="home-lot-tags">
                                {highlights.map((tag) => (
                                  <span key={tag} className="home-lot-tag">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            {quickBlocks.length > 0 && (
                              <div className="home-lot-blocks-picker">
                                <div className="home-lot-picker-head">
                                  <span className="home-lot-picker-title">
                                    {t.cart.homeQuickPickTitle}
                                  </span>
                                  <span
                                    className={`home-lot-picker-hint mono ${
                                      selectedInLotCount > 0 ? 'has-selected' : ''
                                    }`}
                                  >
                                    {selectedInLotCount > 0
                                      ? t.cart.homeSelectedFromLot(selectedInLotCount)
                                      : t.cart.homeQuickPickHint}
                                  </span>
                                </div>

                                <div className="home-lot-block-chips">
                                  {quickBlocks.map((block) => {
                                    const inCart = hasCartRef(
                                      cartSummary.items,
                                      lot.lotId,
                                      block.blockId,
                                    );
                                    const blockPriceFormatted = formatBlockPrice(
                                      block.weight_g,
                                      lotPricePerGram,
                                    );
                                    return (
                                      <button
                                        key={block.blockId}
                                        type="button"
                                        className={`home-block-chip ${inCart ? 'is-in-cart' : ''}`}
                                        aria-pressed={inCart}
                                        onClick={() =>
                                          handleToggleCartBlock(lot.lotId, block.blockId)
                                        }
                                      >
                                        <span className="home-block-chip-top mono">
                                          <span>{block.blockId}</span>
                                          <span aria-hidden="true">{inCart ? '✓' : '+'}</span>
                                        </span>
                                        <span className="home-block-chip-bottom mono">
                                          {block.weight_g} g · {blockPriceFormatted}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>

                                {extraBlocksCount > 0 && (
                                  <a
                                    href="/bloques"
                                    className="home-more-blocks-link mono"
                                    onClick={(e) => {
                                      trackLotSelect(lot.lotId, lot.title[lang], entryPriceUsd);
                                      openStorefront(e, lot.lotId);
                                    }}
                                  >
                                    {t.cart.homeMoreBlocksLink(extraBlocksCount)}
                                  </a>
                                )}
                              </div>
                            )}

                            <div className="home-lot-footer">
                              <div className="home-lot-pricing">
                                {fromPrice && (
                                  <span className="home-lot-from">
                                    {t.homeLots.fromPrice(fromPrice)}
                                  </span>
                                )}
                                <span className="home-lot-cup-ref">
                                  {t.homeLots.perCupHint(cupPrice)}
                                </span>
                                <span className="home-lot-stock mono">
                                  <span
                                    className={
                                      availBlocks.length > 0
                                        ? 'status-dot-emerald'
                                        : 'status-dot-muted'
                                    }
                                    aria-hidden="true"
                                  />
                                  {availBlocks.length > 0
                                    ? t.homeLots.availableOfTotal(
                                        availBlocks.length,
                                        lot.blocks.length,
                                      )
                                    : t.ticker.soldOutLabel}
                                </span>
                              </div>

                              {availBlocks.length > 0 ? (
                                <a
                                  href="/bloques"
                                  className="btn btn-primary home-lot-cta"
                                  onClick={(e) => {
                                    trackLotSelect(lot.lotId, lot.title[lang], entryPriceUsd);
                                    openStorefront(e, lot.lotId);
                                  }}
                                >
                                  {t.homeLots.chooseLotBtn}
                                </a>
                              ) : (
                                <a
                                  href={buildWhatsAppUrl(
                                    inventory.config.whatsappPhone,
                                    appendAttributionToMessage(
                                      buildWaitlistWhatsAppMessage({
                                        lang,
                                        lotId: lot.lotId,
                                        lotTitle: lot.title[lang],
                                      }),
                                      readStoredAttribution(),
                                      appendUtmEnabled,
                                    ),
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-secondary home-lot-cta"
                                  onClick={() =>
                                    trackWhatsAppLead({
                                      kind: 'waitlist',
                                      source: 'home_lot_soldout',
                                      lotId: lot.lotId,
                                    })
                                  }
                                >
                                  <span className="wa-dot" aria-hidden="true" />
                                  <span>{t.waitlist.shortCardBtn}</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* SCREEN 4: Medicinal Properties - Photo-Anchored Editorial Layout */}
            <section id="beneficios" className="section section-porcelain">
              <div className="container">
                <div className="benefits-editorial-grid">
                  <div className="benefits-intro-col">
                    <p className="eyebrow">{t.benefits.eyebrow}</p>
                    <h2 className="editorial-h2">{t.benefits.title}</h2>
                    <p className="section-subtitle">{t.benefits.lead}</p>

                    <figure className="editorial-figure benefits-photo-figure">
                      <div className="editorial-photo-wrap editorial-photo-landscape">
                        <img
                          src="/images/helio-v2/bg-diferencia.jpg"
                          alt={t.benefits.photoAlt}
                          className="editorial-photo"
                          width={1376}
                          height={768}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <figcaption className="editorial-caption">
                        <span className="editorial-caption-tag mono">{t.benefits.photoTag}</span>
                        <span>{t.benefits.photoCaption}</span>
                      </figcaption>
                    </figure>

                    <p className="benefits-disclaimer mono">{t.benefits.disclaimer}</p>
                  </div>

                  <div className="benefits-editorial-list">
                    {t.benefits.cards.map((card) => (
                      <article key={card.num} className="benefit-row">
                        <div className="benefit-row-top">
                          <span className="benefit-num mono">{card.num}</span>
                          <span className="benefit-tag mono">{card.tag}</span>
                        </div>
                        <h3 className="benefit-title">{card.title}</h3>
                        <p className="benefit-desc">{card.description}</p>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Optional Strip to Biohacker & Biochemistry Codex */}
                <div className="biohacker-portal-strip">
                  <div className="biohacker-portal-strip-left">
                    <span className="biohacker-portal-tag">
                      <span aria-hidden="true">◈</span> {t.codexPortal.benefitsTag}
                    </span>
                    <p className="biohacker-portal-strip-text">{t.codexPortal.benefitsText}</p>
                  </div>
                  <a
                    href="/ciencia"
                    className="btn biohacker-portal-btn-sm"
                    onClick={(e) => openScience(e)}
                  >
                    {t.codexPortal.benefitsCta}
                  </a>
                </div>
              </div>
            </section>

            {/* SCREEN 5: 30-Second Ritual - Natural-Daylight Photography + Clear Doses */}
            <section id="como-usar" className="section section-alabaster">
              <div className="container">
                <div className="ritual-feature-grid">
                  <figure className="editorial-figure ritual-photo-figure">
                    <div className="editorial-photo-wrap">
                      <img
                        src="/images/helio-v2/ritual-chunks-cup.jpg"
                        alt={t.howToUse.photoAlt}
                        className="editorial-photo"
                        width={1200}
                        height={896}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <figcaption className="editorial-caption">
                      <span className="editorial-caption-tag mono">{t.howToUse.photoTag}</span>
                      <span>{t.howToUse.photoCaption}</span>
                    </figcaption>
                  </figure>

                  <div className="ritual-copy-col">
                    <p className="eyebrow">{t.howToUse.eyebrow}</p>
                    <h2 className="editorial-h2">{t.howToUse.title}</h2>
                    <p className="section-subtitle">{t.howToUse.subtitle}</p>

                    <ol className="ritual-steps-list">
                      {t.howToUse.quickSteps.map((item) => (
                        <li key={item.step} className="ritual-step-item">
                          <span className="ritual-step-num mono">{item.step}</span>
                          <span className="ritual-step-text">{item.label}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="doses-grid doses-editorial">
                  {t.howToUse.doses.map((dose, idx) => (
                    <article key={dose.amount} className="dose-card dose-card-refined">
                      <div className="dose-card-top">
                        <span className="dose-step mono">0{idx + 1}</span>
                        <span className="dose-temp mono">{dose.tempBadge}</span>
                      </div>
                      <div className="dose-amount-row">
                        <span className="dose-amount-clean">{dose.amount}</span>
                        <span className="dose-measure mono">{dose.measure}</span>
                      </div>
                      <h3 className="dose-title">{dose.title}</h3>
                      <p className="dose-desc">{dose.description}</p>
                    </article>
                  ))}
                </div>

                {/* Inline Storefront CTA after Ritual */}
                <div className="inline-buy-banner">
                  <div className="inline-buy-copy">
                    <div className="inline-buy-eyebrow mono">{t.homeCtas.afterRitualEyebrow}</div>
                    <h3 className="inline-buy-title">{t.homeCtas.afterRitualTitle}</h3>
                    <p className="inline-buy-sub">{t.homeCtas.afterRitualSub}</p>
                  </div>
                  <a
                    href="/bloques"
                    className="btn btn-primary inline-buy-btn"
                    onClick={(e) => openStorefront(e)}
                  >
                    {t.homeCtas.afterRitualBtn}
                  </a>
                </div>
              </div>
            </section>

            {/* SCREEN 6: Origin Diptych (Zamora Forest + Real Vacuum Pouch) + Trust */}
            <section id="origen" className="section section-porcelain">
              <div className="container">
                <div className="section-header">
                  <p className="eyebrow">{t.origin.eyebrow}</p>
                  <h2 className="editorial-h2">{t.origin.title}</h2>
                  <p className="section-subtitle">{t.origin.subtitle}</p>
                </div>

                {/* Editorial Photo Diptych: Terroir + Packaging */}
                <div className="origin-photo-diptych">
                  <figure className="editorial-figure">
                    <div className="editorial-photo-wrap editorial-photo-diptych-wide">
                      <img
                        src="/images/helio-v2/zamora-pollinator-wide.jpg"
                        alt={t.origin.terroirCaption}
                        className="editorial-photo"
                        width={1080}
                        height={720}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <figcaption className="editorial-caption editorial-caption-split">
                      <span className="editorial-caption-tag mono">
                        {t.origin.terroirTag} · {t.origin.terroirMeta}
                      </span>
                      <span>{t.origin.terroirCaption}</span>
                    </figcaption>
                  </figure>

                  <figure className="editorial-figure">
                    <div className="editorial-photo-wrap editorial-photo-diptych-side">
                      <img
                        src="/images/helio-v2/apothecary-packaging.jpg"
                        alt={t.origin.packagingCaption}
                        className="editorial-photo"
                        width={1200}
                        height={896}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <figcaption className="editorial-caption editorial-caption-split">
                      <span className="editorial-caption-tag mono">
                        {t.origin.packagingTag} · {t.origin.packagingMeta}
                      </span>
                      <span>{t.origin.packagingCaption}</span>
                    </figcaption>
                  </figure>
                </div>

                {/* 3-Pillar Living-Biosphere Terroir Story */}
                <div className="terroir-value-grid">
                  {t.origin.pillars.map((pillar) => (
                    <article key={pillar.num} className="terroir-value-card">
                      <div className="terroir-card-top">
                        <span className="terroir-card-num mono">{pillar.num}</span>
                        <span className="terroir-card-tag">{pillar.tag}</span>
                      </div>
                      <h3 className="terroir-card-title">{pillar.title}</h3>
                      <p className="terroir-card-body">{pillar.body}</p>
                    </article>
                  ))}
                </div>

                {/* Optional Portal to Dedicated Biohacker & Terroir Science Codex */}
                <aside className="biohacker-portal-card" aria-label={t.codexPortal.originEyebrow}>
                  <div className="biohacker-portal-top">
                    <div className="biohacker-portal-copy">
                      <p className="biohacker-portal-eyebrow">
                        <span className="biohacker-portal-spark" aria-hidden="true">
                          ◈
                        </span>
                        <span>{t.codexPortal.originEyebrow}</span>
                      </p>
                      <h3 className="biohacker-portal-title">{t.codexPortal.originTitle}</h3>
                      <p className="biohacker-portal-body">{t.codexPortal.originBody}</p>
                    </div>

                    <div className="biohacker-portal-cta-col">
                      <a
                        href="/ciencia"
                        className="btn biohacker-portal-btn"
                        onClick={(e) => openScience(e)}
                      >
                        {t.codexPortal.originCta}
                      </a>
                    </div>
                  </div>

                  <div className="biohacker-portal-pills">
                    {t.codexPortal.originPills.map((pill) => (
                      <span key={pill} className="biohacker-portal-pill">
                        {pill}
                      </span>
                    ))}
                  </div>
                </aside>

                {/* 2-Column Trust Block */}
                <div className="trust-two-col trust-two-col-refined">
                  <article className="origin-card">
                    <h3>{t.origin.zamoraTitle}</h3>
                    <p className="origin-body">{t.origin.zamoraBody}</p>
                    <div className="tznk-box">
                      <span className="tznk-box-badge mono">{t.origin.tznkBadge}</span>
                      <a
                        href="https://incatrailfoods.com/products"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tznk-link mono"
                      >
                        {t.origin.tznkLinkLabel}
                      </a>
                    </div>
                  </article>

                  <article className="founder-card">
                    <div className="founder-role mono">{t.origin.founderRole}</div>
                    <h3 className="founder-name">{t.origin.founderName}</h3>
                    <p className="founder-bio">{t.origin.founderBio}</p>
                    <div className="founder-links">
                      <a
                        href={WHATSAPP_CLUB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip social-chip-wa"
                        onClick={() => trackWhatsAppLead({ kind: 'club', source: 'origin_founder_chip' })}
                      >
                        <span className="wa-dot" aria-hidden="true" />
                        <span>{t.club.chipLabel}</span>
                      </a>

                      <a
                        href="https://facebook.com/eugenio.ec"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.1 14.5l-3.7-3.7 1.4-1.4 2.3 2.3 5.1-5.1 1.4 1.4-6.5 6.5z"
                            fill="#1877F2"
                          />
                        </svg>
                        <span>Facebook @eugenio.ec ↗</span>
                      </a>

                      <a
                        href="https://tiktok.com/@ayachui.ec"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3z" />
                        </svg>
                        <span>TikTok @ayachui.ec ↗</span>
                      </a>

                      <a
                        href="https://incatrailfoods.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip"
                      >
                        <span>incatrailfoods.com ↗</span>
                      </a>
                    </div>
                  </article>
                </div>
              </div>
            </section>

            {/* SCREEN 7: Compact B2B Partnership Block (Obsidian Contrast Band) */}
            <section id="b2b" className="section section-dark b2b-section section-bg section-bg-b2b">
              <div className="container">
                <div className="b2b-grid">
                  <div className="b2b-copy">
                    <p className="eyebrow eyebrow-light">{t.b2b.eyebrow}</p>
                    <h2 className="editorial-h2 b2b-title">{t.b2b.title}</h2>
                    <p className="b2b-desc">{t.b2b.description}</p>
                  </div>

                  <div className="b2b-offer-panel">
                    <div className="b2b-kpi-grid">
                      <div className="b2b-kpi-cell">
                        <div className="b2b-kpi-value-clean">
                          {lang === 'es' ? `${b2bDiscount}% DCTO` : `${b2bDiscount}% OFF`}
                        </div>
                        <div className="b2b-kpi-label">{t.b2b.priceLabel}</div>
                      </div>
                      <div className="b2b-kpi-cell">
                        <div className="b2b-kpi-value-clean">
                          {lang === 'es'
                            ? `Desde ${inventory.config.b2bMinKgPerMonth} kg / mes`
                            : `From ${inventory.config.b2bMinKgPerMonth} kg / mo`}
                        </div>
                        <div className="b2b-kpi-label">{t.b2b.minLabel}</div>
                      </div>
                    </div>

                    <div className="b2b-cta-wrap">
                      <WhatsAppAction
                        phone={inventory.config.whatsappPhone}
                        label={t.b2b.ctaLabel}
                        message={b2bWaMessage}
                        copyLabel={t.common.copyText}
                        copiedLabel={t.common.copied}
                        variant="dark"
                        appendUtm={appendUtmEnabled}
                        tracking={{ kind: 'b2b', source: 'b2b_section' }}
                        fullWidth
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SCREEN 8: Frequently Asked Questions */}
            <section id="faq" className="section section-alabaster">
              <div className="container">
                <div className="section-header">
                  <p className="eyebrow">{t.faq.eyebrow}</p>
                  <h2 className="editorial-h2">{t.faq.title}</h2>
                  <p className="section-subtitle">{t.faq.subtitle}</p>
                </div>

                <div className="faq-list">
                  {t.faq.items.map((item, idx) => (
                    <details key={item.id} className="faq-item" open={idx === 0}>
                      <summary className="faq-question">
                        <span>{item.q}</span>
                        <span className="faq-toggle-icon mono" aria-hidden="true">
                          +
                        </span>
                      </summary>
                      <div className="faq-answer">{item.a}</div>
                    </details>
                  ))}
                </div>
              </div>
            </section>

            {/* SCREEN 9: Logistics, Payments & Final Closing Buy Invitation */}
            <section className="section section-porcelain section-closing">
              <div className="container">
                <div className="logistics-grid">
                  <article className="logistics-card">
                    <div className="logistics-tag mono">SERVIENTREGA • 24 PROVINCIAS</div>
                    <h3>
                      {(lang === 'es'
                        ? inventory.config.logistics?.shippingTitleEs
                        : inventory.config.logistics?.shippingTitleEn) ||
                        t.logistics.shippingTitle}
                    </h3>
                    <p className="logistics-body">
                      {(lang === 'es'
                        ? inventory.config.logistics?.shippingBodyEs
                        : inventory.config.logistics?.shippingBodyEn) ||
                        t.logistics.shippingBody}
                    </p>
                  </article>

                  <article className="logistics-card">
                    <div className="logistics-tag mono">ECUADOR • PAGOS DIRECTOS</div>
                    <h3>
                      {(lang === 'es'
                        ? inventory.config.logistics?.paymentsTitleEs
                        : inventory.config.logistics?.paymentsTitleEn) ||
                        t.logistics.paymentsTitle}
                    </h3>
                    <p className="logistics-body">
                      {(lang === 'es'
                        ? inventory.config.logistics?.paymentsSummaryEs
                        : inventory.config.logistics?.paymentsSummaryEn) ||
                        t.logistics.paymentsSummary}
                    </p>
                  </article>
                </div>

                <div className="closing-buy-band">
                  <div className="closing-buy-copy">
                    <p className="eyebrow">
                      {totalAvailableBlocks > 0 ? t.homeCtas.closingEyebrow : t.waitlist.eyebrow}
                    </p>
                    <h2 className="editorial-h2 closing-buy-title">
                      {totalAvailableBlocks > 0
                        ? t.homeCtas.closingTitle
                        : t.waitlist.soldOutTitle}
                    </h2>
                    <p className="closing-buy-sub">
                      {totalAvailableBlocks > 0
                        ? t.homeCtas.closingSub(totalAvailableBlocks)
                        : t.waitlist.soldOutBody}
                    </p>
                  </div>
                  <div className="closing-buy-actions">
                    {totalAvailableBlocks > 0 ? (
                      <a
                        href="/bloques"
                        className="btn btn-primary btn-lg"
                        onClick={(e) => openStorefront(e)}
                      >
                        {t.homeCtas.closingBtn}
                      </a>
                    ) : (
                      <a
                        href={buildWhatsAppUrl(
                          inventory.config.whatsappPhone,
                          trackedWaitlistGeneralMessage,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-lg"
                        onClick={() =>
                          trackWhatsAppLead({ kind: 'waitlist', source: 'closing_waitlist' })
                        }
                      >
                        <span className="wa-dot" aria-hidden="true" />
                        <span>{t.waitlist.ctaLabel}</span>
                      </a>
                    )}
                    <a
                      href={effectiveWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-lg"
                      onClick={() => trackWhatsAppLead(buildWaTracking('closing_band'))}
                    >
                      <span className="wa-dot" aria-hidden="true" />
                      <span>
                        {hasCartOrder
                          ? t.cart.whatsappWithCartLabel(cartSummary.totalFormatted)
                          : t.homeCtas.closingWaBtn}
                      </span>
                    </a>
                  </div>
                </div>

                <aside className="club-wa-band" aria-label={t.club.eyebrow}>
                  <div className="club-wa-band-copy">
                    <p className="eyebrow">{t.club.eyebrow}</p>
                    <h3 className="club-wa-band-title">{t.club.title}</h3>
                    <p className="club-wa-band-body">{t.club.body}</p>
                  </div>
                  <div className="club-wa-band-actions">
                    <a
                      href={WHATSAPP_CLUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      onClick={() => trackWhatsAppLead({ kind: 'club', source: 'home_club_band' })}
                    >
                      <span className="wa-dot" aria-hidden="true" />
                      <span>{t.club.ctaLabel}</span>
                    </a>
                  </div>
                </aside>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Floating Buy CTA Button (Home page only when cart is empty, revealed after scrolling past hero) */}
      {page === 'home' && !hasCartOrder && (
        <a
          href="/bloques"
          className={`floating-buy-cta ${showFloatingCta ? 'is-visible' : 'is-hidden'}`}
          onClick={(e) => openStorefront(e)}
          aria-hidden={!showFloatingCta}
          tabIndex={showFloatingCta ? 0 : -1}
          aria-label={`${t.common.floatingBuyLabel} - ${t.common.floatingBlocksCount(totalAvailableBlocks)}`}
        >
          <span className="floating-buy-dot" aria-hidden="true" />
          <span className="floating-buy-text">{t.common.floatingBuyLabel}</span>
          <span className="floating-buy-count mono">
            {t.common.floatingBlocksCount(totalAvailableBlocks)}
          </span>
          <span className="floating-buy-arrow" aria-hidden="true">
            →
          </span>
        </a>
      )}

      {isBuyerPage && (
        <FloatingCartDock
          t={t}
          cart={cartSummary}
          whatsappPhone={inventory.config.whatsappPhone}
          whatsappMessage={effectiveWaMessage}
          appendUtm={appendUtmEnabled}
          toastMessage={cartToast}
          onOpenDrawer={() => setCartDrawerOpen(true)}
        />
      )}

      {isBuyerPage && (
        <CartDrawer
          isOpen={cartDrawerOpen}
          onClose={() => setCartDrawerOpen(false)}
          lang={lang}
          t={t}
          cart={cartSummary}
          city={cartState.city}
          onCityChange={handleCartCityChange}
          whatsappPhone={inventory.config.whatsappPhone}
          appendUtm={appendUtmEnabled}
          whatsappMessage={effectiveWaMessage}
          generalWaMessage={generalWaMessage}
          reconciledRemovedCount={reconciledRemovedCount}
          onDismissReconciled={() => setReconciledRemovedCount(0)}
          onRemoveBlock={handleRemoveCartBlock}
          onClearCart={handleClearCart}
          onGoToShop={page !== 'storefront' ? () => openStorefront() : undefined}
          onSelectLot={(lotId) => openStorefront(undefined, lotId)}
          activeReferral={activeReferral}
        />
      )}

      {/* Footer */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <BrandLogo
              inverted
              showParentLink
              parentPrefix={t.common.parentPrefix}
              onNavigateHome={page !== 'home' ? () => navigateTo('home') : undefined}
            />
            <p className="footer-address">{t.footer.address}</p>
          </div>

          <div className="footer-meta">
            <div className="footer-ecosystem">{t.footer.ecosystem}</div>
            <div className="footer-links">
              <a href="/bloques" onClick={(e) => openStorefront(e)}>
                {t.nav.buyCta} ({totalAvailableBlocks})
              </a>
              <a href="/ciencia" onClick={(e) => openScience(e)}>
                {t.codexPortal.footerLink}
              </a>
              <a href="/#faq" onClick={(e) => handleAnchorClick(e, 'faq')}>
                {t.nav.faq}
              </a>
              <a
                href={effectiveWaHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppLead(buildWaTracking('footer'))}
              >
                {hasCartOrder
                  ? `WhatsApp Business (${cartSummary.totalFormatted})`
                  : 'WhatsApp Business'}
              </a>
              <a
                href={WHATSAPP_CLUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppLead({ kind: 'club', source: 'footer_club' })}
              >
                {t.club.footerLabel}
              </a>
              <a href="https://facebook.com/eugenio.ec" target="_blank" rel="noopener noreferrer">
                Facebook (@eugenio.ec)
              </a>
              <a href="https://tiktok.com/@ayachui.ec" target="_blank" rel="noopener noreferrer">
                TikTok (@ayachui.ec)
              </a>
              <a href="https://incatrailfoods.com/" target="_blank" rel="noopener noreferrer">
                incatrailfoods.com
              </a>
              <a href="https://incatrailfoods.com/products" target="_blank" rel="noopener noreferrer">
                Trazabilidad Inca Trail
              </a>
              <a href="https://www.tzunki.com/" target="_blank" rel="noopener noreferrer">
                Familia Tzunki
              </a>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('admin');
                }}
              >
                Admin
              </a>
            </div>
            <div className="footer-rights mono">{t.footer.rights}</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
