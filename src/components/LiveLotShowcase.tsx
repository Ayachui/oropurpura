import { useRef, useState } from 'react';
import type { SiteContent } from '../data/content';
import type { InventoryConfig, InventoryLot, Lang, LotCategoryId } from '../types/inventory';
import { makeCartBlockKey, type ResolvedCartSummary } from '../utils/cart';
import {
  LOT_CATEGORIES,
  LOT_CATEGORY_ORDER,
  extractIngredientHighlights,
  resolveLotCategory,
  resolveLotImageUrl,
} from '../utils/lotCategories';
import { trackLotSelect, trackWhatsAppLead } from '../utils/marketingTracking';
import {
  normalizeLotKey,
  type ActiveReferral,
  type LotPassportSummary,
} from '../utils/passportClient';
import {
  collectAllAvailableBlocks,
  filterLotsByCategory,
  getAvailableBlocks,
  sortLotAvailableBlocks,
  sortStorefrontLots,
  type AvailableBlockEntry,
  type BlockSortMode,
  type CategoryFilter,
  type LotSortMode,
} from '../utils/storefrontSort';
import {
  WHATSAPP_CLUB_URL,
  buildBlockWhatsAppMessage,
  buildCartWhatsAppMessage,
  buildWaitlistWhatsAppMessage,
  formatBlockPrice,
  formatUsdPrice,
  resolveLotPricePerGram,
} from '../utils/whatsapp';
import { CartOrderContent } from './CartOrderContent';
import { WhatsAppAction } from './WhatsAppAction';

interface LiveLotShowcaseProps {
  lang: Lang;
  t: SiteContent;
  config: InventoryConfig;
  lots: InventoryLot[];
  initialLotId?: string | null;
  onBackToHome: () => void;
  onOpenScience?: (e?: React.MouseEvent) => void;
  cart: ResolvedCartSummary;
  cartCity: string;
  onCartCityChange: (city: string) => void;
  cartWaMessage: string | null;
  generalWaMessage: string;
  reconciledRemovedCount: number;
  onDismissReconciled: () => void;
  onToggleCartBlock: (lotId: string, blockId: string) => void;
  onAddCartBlock: (lotId: string, blockId: string) => void;
  onRemoveCartBlock: (lotId: string, blockId: string) => void;
  onClearCart: () => void;
  onOpenCartDrawer?: () => void;
  lotRatingSummaries?: Record<string, LotPassportSummary>;
  activeReferral?: ActiveReferral | null;
}

function resolveHarvestDate(date: InventoryLot['harvestDate'], lang: Lang): string {
  if (typeof date === 'string') return date;
  return date[lang];
}

export function LiveLotShowcase({
  lang,
  t,
  config,
  lots,
  initialLotId,
  onBackToHome,
  onOpenScience,
  cart,
  cartCity,
  onCartCityChange,
  cartWaMessage,
  generalWaMessage,
  reconciledRemovedCount,
  onDismissReconciled,
  onToggleCartBlock,
  onAddCartBlock,
  onRemoveCartBlock,
  onClearCart,
  onOpenCartDrawer,
  lotRatingSummaries,
  activeReferral,
}: LiveLotShowcaseProps) {
  const activeLots = lots.filter((lot) => lot.active);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [lotSort, setLotSort] = useState<LotSortMode>('price-asc');
  const [selectedLotId, setSelectedLotId] = useState<string | null>(() => initialLotId || null);
  const [singleBlockSort, setSingleBlockSort] = useState<'weight-asc' | 'weight-desc'>('weight-asc');
  const [allBlockSort, setAllBlockSort] = useState<BlockSortMode>('price-asc');
  const [detailsOpen, setDetailsOpen] = useState(false);

  const railRef = useRef<HTMLDivElement | null>(null);

  const cartItemKeys = new Set(cart.items.map((item) => item.key));
  const lotInCartCounts = new Map<string, number>();
  for (const item of cart.items) {
    const key = item.lotId.trim().toUpperCase();
    lotInCartCounts.set(key, (lotInCartCounts.get(key) ?? 0) + 1);
  }

  const totalAvailable = activeLots.reduce(
    (sum, lot) => sum + getAvailableBlocks(lot).length,
    0,
  );

  const categoryCounts = new Map<LotCategoryId, number>();
  for (const lot of activeLots) {
    const catId = resolveLotCategory(lot, config).id;
    categoryCounts.set(catId, (categoryCounts.get(catId) ?? 0) + 1);
  }

  const presentCategories = LOT_CATEGORY_ORDER.filter(
    (catId) => (categoryCounts.get(catId) ?? 0) > 0,
  );

  const effectiveCategoryFilter: CategoryFilter =
    categoryFilter !== 'ALL' && !presentCategories.includes(categoryFilter)
      ? 'ALL'
      : categoryFilter;

  const sortedActiveLots = sortStorefrontLots(activeLots, config, lotSort);
  const filteredLots = filterLotsByCategory(sortedActiveLots, config, effectiveCategoryFilter);

  const filteredAvailableCount = filteredLots.reduce(
    (sum, lot) => sum + getAvailableBlocks(lot).length,
    0,
  );
  const filteredLotsWithStockCount = filteredLots.filter(
    (lot) => getAvailableBlocks(lot).length > 0,
  ).length;

  const showCategoryFilter = presentCategories.length > 1;
  const showLotSort = filteredLots.length > 1;
  const showAllBlocksBtn = filteredLots.length > 1 && filteredAvailableCount > 0;
  const showToolbar = showCategoryFilter || showLotSort || showAllBlocksBtn;
  const showHarvestShelf = activeLots.length > 1;

  const firstAvailableLotId =
    filteredLots.find((lot) => getAvailableBlocks(lot).length > 0)?.lotId ??
    filteredLots[0]?.lotId ??
    'ALL';

  const effectiveSelectedId: string =
    selectedLotId === 'ALL'
      ? 'ALL'
      : selectedLotId && filteredLots.some((lot) => lot.lotId === selectedLotId)
        ? selectedLotId
        : firstAvailableLotId;

  const selectedLot =
    effectiveSelectedId === 'ALL'
      ? null
      : (filteredLots.find((lot) => lot.lotId === effectiveSelectedId) ?? null);

  const handleSelectLot = (lot: InventoryLot, tileEl?: HTMLElement | null) => {
    const availBlocks = sortLotAvailableBlocks(lot, config, 'weight-asc');
    const entryPriceUsd =
      availBlocks[0]?.blockPriceUsd ??
      Math.round(resolveLotPricePerGram(lot, config) * 100 * 100) / 100;
    setSelectedLotId(lot.lotId);
    setDetailsOpen(false);
    trackLotSelect(lot.lotId, lot.title[lang], entryPriceUsd);
    if (tileEl) {
      tileEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  };

  const handleScrollRail = (direction: -1 | 1) => {
    railRef.current?.scrollBy({ left: direction * 260, behavior: 'smooth' });
  };

  const renderBlockCard = (entry: AvailableBlockEntry, showLotHeader: boolean) => {
    const { lot, block, pricePerGramUsd, blockPriceUsd, isStarter } = entry;
    const lotTitle = lot.title[lang];
    const category = resolveLotCategory(lot, config);
    const priceFormatted = formatBlockPrice(block.weight_g, pricePerGramUsd);
    const cupPriceFormatted = formatBlockPrice(20, pricePerGramUsd);
    const cupsEstimate = Math.max(1, Math.round(block.weight_g / 20));
    const inCart = cartItemKeys.has(makeCartBlockKey(lot.lotId, block.blockId));

    const singleWaMessage = buildBlockWhatsAppMessage({
      lang,
      lotId: lot.lotId,
      lotTitle,
      blockId: block.blockId,
      weight_g: block.weight_g,
      priceFormatted,
      templates: config.whatsappTemplates,
    });

    let waLabel = t.cart.quickBuySingleCta;
    let waMessage = singleWaMessage;
    let waVariant: 'primary' | 'secondary' = 'secondary';
    let onBeforeWaOpen: (() => void) | undefined;
    let waTracking: {
      kind: 'block' | 'cart';
      source: string;
      lotId: string;
      blockId: string;
      valueUsd: number;
    } = {
      kind: 'block',
      source: 'storefront_block',
      lotId: lot.lotId,
      blockId: block.blockId,
      valueUsd: blockPriceUsd,
    };

    if (inCart && cart.itemCount > 0) {
      waLabel = t.cart.orderFullCartCta(cart.totalFormatted);
      waMessage = cartWaMessage ?? singleWaMessage;
      waVariant = 'primary';
      waTracking = {
        kind: 'cart',
        source: 'storefront_block_cart',
        lotId: cart.lotIds.join(', '),
        blockId: cart.blockIds.join(', '),
        valueUsd: cart.totalUsd,
      };
    } else if (!inCart && cart.itemCount > 0) {
      const combinedItems = [
        ...cart.items,
        {
          lotId: lot.lotId,
          lotTitle,
          blockId: block.blockId,
          weight_g: block.weight_g,
          priceUsd: blockPriceUsd,
          priceFormatted,
        },
      ];
      const combinedTotalUsd = Math.round((cart.totalUsd + blockPriceUsd) * 100) / 100;
      const combinedTotalFormatted = formatUsdPrice(combinedTotalUsd);
      const combinedLotIds = Array.from(new Set([...cart.lotIds, lot.lotId]));
      const combinedBlockIds = [...cart.blockIds, block.blockId];

      waLabel = t.cart.addAndOrderAllCta(combinedTotalFormatted);
      waMessage = buildCartWhatsAppMessage({
        lang,
        items: combinedItems,
        city: cartCity,
      });
      waVariant = 'secondary';
      onBeforeWaOpen = () => onAddCartBlock(lot.lotId, block.blockId);
      waTracking = {
        kind: 'cart',
        source: 'storefront_block_add_and_order',
        lotId: combinedLotIds.join(', '),
        blockId: combinedBlockIds.join(', '),
        valueUsd: combinedTotalUsd,
      };
    }

    return (
      <article
        key={`${lot.lotId}-${block.blockId}`}
        className={`block-card block-available ${isStarter ? 'block-starter' : ''} ${
          inCart ? 'block-in-cart' : ''
        }`}
      >
        <div
          className="block-category-accent"
          style={{ background: category.gradient }}
          aria-hidden="true"
        />

        {showLotHeader && (
          <button
            type="button"
            className="block-lot-origin-btn"
            onClick={() => handleSelectLot(lot)}
            title={t.showcase.viewLotLink}
          >
            <span className="block-lot-origin-left">
              <span
                className="cat-filter-dot"
                style={{ background: category.gradient }}
                aria-hidden="true"
              />
              <span className="block-lot-origin-title">
                {lot.lotId} · {lotTitle}
              </span>
            </span>
            <span className="block-lot-origin-rate mono">
              {category.stars} {category.shortTag[lang]}
            </span>
          </button>
        )}

        <div className="block-card-top">
          <span className="block-id mono">
            {t.showcase.blockPrefix} {block.blockId}
          </span>
          <div className="block-top-badges">
            {inCart && <span className="in-bag-pill mono">{t.cart.inCartPill}</span>}
            {!inCart && isStarter && (
              <span
                className="starter-pill mono"
                style={{
                  background: category.gradient,
                  color: category.textOnGradient,
                }}
              >
                {t.showcase.starterBadge}
              </span>
            )}
            <span className="block-status-badge status-available mono">
              <span className="status-dot-emerald" aria-hidden="true" />
              {t.showcase.statusAvailable}
            </span>
          </div>
        </div>

        <div className="block-metrics-row">
          <div className="block-weight-col">
            <div className="block-weight-figure">
              <span>{block.weight_g}</span>
              <span className="block-weight-unit">g</span>
            </div>
            <div className="block-servings">{t.showcase.servingsFormat(cupsEstimate)}</div>
            <div className="block-cup-rate">
              {t.showcase.cupRateFormat(cupPriceFormatted)}
            </div>
          </div>

          <div className="block-price-col">
            <div className="block-price mono">
              {priceFormatted} <span className="block-currency">USD</span>
            </div>
            <div className="block-shipping-note mono">{t.showcase.plusShipping}</div>
          </div>
        </div>

        <div className="block-card-footer block-card-actions-stack">
          <button
            type="button"
            className={`btn-cart-toggle ${inCart ? 'is-in-cart' : ''}`}
            aria-pressed={inCart}
            onClick={() => onToggleCartBlock(lot.lotId, block.blockId)}
          >
            {inCart ? t.cart.inCartCta : t.cart.addToCartCta}
          </button>

          <WhatsAppAction
            phone={config.whatsappPhone}
            label={waLabel}
            message={waMessage}
            copyLabel={t.common.copyText}
            copiedLabel={t.common.copied}
            variant={waVariant}
            fullWidth
            compactCopy
            compact
            onBeforeOpen={onBeforeWaOpen}
            appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
            tracking={waTracking}
          />
        </div>
      </article>
    );
  };

  const singleLotEntries = selectedLot
    ? sortLotAvailableBlocks(selectedLot, config, singleBlockSort)
    : [];

  const allAvailableEntries =
    effectiveSelectedId === 'ALL'
      ? collectAllAvailableBlocks(filteredLots, config, allBlockSort)
      : [];

  return (
    <section id="bloques" className="section storefront-page">
      <div className="container">
        <div className="storefront-page-bar">
          <button
            type="button"
            className="btn-back-home mono"
            onClick={onBackToHome}
          >
            {t.common.backToHome}
          </button>

          <div className="storefront-bar-right">
            {cart.itemCount > 0 && onOpenCartDrawer && (
              <button
                type="button"
                className="storefront-mobile-cart-btn mono"
                onClick={onOpenCartDrawer}
              >
                <span>{t.cart.itemCountBadge(cart.itemCount)}</span>
                <span aria-hidden="true">·</span>
                <span>{cart.totalFormatted}</span>
              </button>
            )}
            <span className="storefront-live-pill mono">
              <span
                className={totalAvailable > 0 ? 'status-dot-emerald' : 'status-dot-muted'}
                aria-hidden="true"
              />
              {t.ticker.availablePrefix} {totalAvailable}{' '}
              {totalAvailable === 1 ? t.ticker.blockSingular : t.ticker.blockPlural}
              {activeLots.length > 0 && ` · ${t.showcase.harvestCountLabel(activeLots.length)}`}
            </span>
          </div>
        </div>

        {/* Concise Storefront Header */}
        <header className="storefront-header">
          <p className="eyebrow">{t.showcase.eyebrow}</p>
          <h1 className="storefront-h1">{t.showcase.title}</h1>
          <p className="storefront-subtitle">{t.showcase.subtitle}</p>
        </header>

        <div className="storefront-provenance-strip" aria-label={t.origin.eyebrow}>
          {t.showcase.provenancePillars.map((pillar) => (
            <span key={pillar} className="storefront-provenance-item">
              <span className="storefront-provenance-dot" aria-hidden="true" />
              <span>{pillar}</span>
            </span>
          ))}
        </div>

        {activeLots.length === 0 ? (
          <div className="waitlist-card">
            <div className="waitlist-copy">
              <p className="eyebrow">{t.waitlist.eyebrow}</p>
              <h2 className="waitlist-title">{t.waitlist.soldOutTitle}</h2>
              <p className="waitlist-body">{t.waitlist.soldOutBody}</p>
            </div>
            <div className="waitlist-actions">
              <WhatsAppAction
                phone={config.whatsappPhone}
                label={t.waitlist.ctaLabel}
                message={buildWaitlistWhatsAppMessage({ lang })}
                copyLabel={t.common.copyText}
                copiedLabel={t.common.copied}
                appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
                tracking={{ kind: 'waitlist', source: 'storefront_empty' }}
              />
              <a
                href={WHATSAPP_CLUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                onClick={() =>
                  trackWhatsAppLead({ kind: 'club', source: 'storefront_empty_club' })
                }
              >
                <span className="wa-dot" aria-hidden="true" />
                <span>{t.club.waitlistBtn}</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="storefront-layout-grid">
            <div className="storefront-main-col">
            {totalAvailable === 0 && (
              <div className="waitlist-card" style={{ marginBottom: '22px' }}>
                <div className="waitlist-copy">
                  <p className="eyebrow">{t.waitlist.eyebrow}</p>
                  <h2 className="waitlist-title">{t.waitlist.soldOutTitle}</h2>
                  <p className="waitlist-body">{t.waitlist.soldOutBody}</p>
                </div>
                <div className="waitlist-actions">
                  <WhatsAppAction
                    phone={config.whatsappPhone}
                    label={t.waitlist.ctaLabel}
                    message={buildWaitlistWhatsAppMessage({ lang })}
                    copyLabel={t.common.copyText}
                    copiedLabel={t.common.copied}
                    appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
                    tracking={{ kind: 'waitlist', source: 'storefront_all_soldout' }}
                  />
                  <a
                    href={WHATSAPP_CLUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    onClick={() =>
                      trackWhatsAppLead({ kind: 'club', source: 'storefront_all_soldout_club' })
                    }
                  >
                    <span className="wa-dot" aria-hidden="true" />
                    <span>{t.club.waitlistBtn}</span>
                  </a>
                </div>
              </div>
            )}

            {/* Unified Category Filter & Sort Toolbar */}
            {showToolbar && (
              <div className="storefront-toolbar">
                {showCategoryFilter && (
                  <div
                    className="storefront-cat-pills"
                    role="group"
                    aria-label={t.showcase.categoryFilterAria}
                  >
                    <button
                      type="button"
                      className={`cat-filter-pill ${effectiveCategoryFilter === 'ALL' ? 'is-active' : ''}`}
                      aria-pressed={effectiveCategoryFilter === 'ALL'}
                      onClick={() => {
                        setCategoryFilter('ALL');
                        setDetailsOpen(false);
                      }}
                    >
                      <span>{t.showcase.allCategoriesLabel}</span>
                      <span className="cat-filter-count mono">({activeLots.length})</span>
                    </button>

                    {presentCategories.map((catId) => {
                      const meta = LOT_CATEGORIES[catId];
                      const count = categoryCounts.get(catId) ?? 0;
                      const isActive = effectiveCategoryFilter === catId;
                      return (
                        <button
                          key={catId}
                          type="button"
                          className={`cat-filter-pill ${isActive ? 'is-active' : ''}`}
                          aria-pressed={isActive}
                          title={meta.explainer[lang]}
                          onClick={() => {
                            setCategoryFilter((prev) => (prev === catId ? 'ALL' : catId));
                            setDetailsOpen(false);
                          }}
                        >
                          <span
                            className="cat-filter-dot"
                            style={{ background: meta.gradient }}
                            aria-hidden="true"
                          />
                          <span>
                            {meta.stars} {meta.shortTag[lang]}
                          </span>
                          <span className="cat-filter-count mono">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(showLotSort || showAllBlocksBtn) && (
                  <div className="storefront-toolbar-actions">
                    {showLotSort && (
                      <label className="storefront-sort-wrap" htmlFor="storefront-lot-sort">
                        <span className="storefront-sort-label mono">{t.showcase.lotSortLabel}</span>
                        <select
                          id="storefront-lot-sort"
                          className="storefront-sort-select mono"
                          value={lotSort}
                          onChange={(e) => setLotSort(e.target.value as LotSortMode)}
                        >
                          <option value="price-asc">{t.showcase.lotSortOptions.priceAsc}</option>
                          <option value="price-desc">{t.showcase.lotSortOptions.priceDesc}</option>
                          <option value="stock-desc">{t.showcase.lotSortOptions.stockDesc}</option>
                          <option value="newest">{t.showcase.lotSortOptions.newest}</option>
                        </select>
                      </label>
                    )}

                    {showAllBlocksBtn && (
                      <button
                        type="button"
                        className={`storefront-all-blocks-btn mono ${
                          effectiveSelectedId === 'ALL' ? 'is-active' : ''
                        }`}
                        aria-pressed={effectiveSelectedId === 'ALL'}
                        onClick={() => {
                          setDetailsOpen(false);
                          setSelectedLotId((prev) =>
                            prev === 'ALL' ? firstAvailableLotId : 'ALL',
                          );
                        }}
                      >
                        {t.showcase.allBlocksCta(filteredAvailableCount)}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Compact Photo-Led Harvest Shelf */}
            {showHarvestShelf && (
            <div className="harvest-shelf">
              {filteredLots.length > 1 && (
                <div className="harvest-shelf-head">
                  <span className="harvest-shelf-count mono">
                    {t.showcase.harvestCountLabel(filteredLots.length)}
                  </span>
                  <div className="harvest-rail-nav">
                    <span className="harvest-swipe-hint mono">{t.showcase.swipeHint}</span>
                    <button
                      type="button"
                      className="harvest-rail-btn"
                      aria-label="Anterior"
                      onClick={() => handleScrollRail(-1)}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="harvest-rail-btn"
                      aria-label="Siguiente"
                      onClick={() => handleScrollRail(1)}
                    >
                      ›
                    </button>
                  </div>
                </div>
              )}

              <div
                ref={railRef}
                className="harvest-shelf-track"
                data-single={filteredLots.length === 1 ? 'true' : undefined}
                role="tablist"
                aria-label={t.showcase.step1Title}
              >
                {filteredLots.map((lot) => {
                  const category = resolveLotCategory(lot, config);
                  const lotPricePerGram = resolveLotPricePerGram(lot, config);
                  const availBlocks = sortLotAvailableBlocks(lot, config, 'weight-asc');
                  const minWeight = availBlocks[0]?.block.weight_g ?? null;
                  const fromPrice =
                    minWeight !== null ? formatBlockPrice(minWeight, lotPricePerGram) : null;
                  const highlights = extractIngredientHighlights(lot.formula[lang], lang, 3);
                  const notesSummary =
                    highlights.length > 0 ? highlights.join(' · ') : lot.tastingNotes[lang];
                  const imageUrl = resolveLotImageUrl(lot, config);
                  const isSingleSelected = effectiveSelectedId === lot.lotId;
                  const isSoldOut = availBlocks.length === 0;
                  const inCartCount = lotInCartCounts.get(lot.lotId.trim().toUpperCase()) ?? 0;

                  return (
                    <button
                      key={lot.lotId}
                      type="button"
                      role="tab"
                      aria-selected={isSingleSelected}
                      className={`lot-tile ${isSingleSelected ? 'is-selected' : ''} ${
                        isSoldOut ? 'is-soldout' : ''
                      }`}
                      style={
                        isSingleSelected
                          ? { borderColor: category.accent }
                          : undefined
                      }
                      onClick={(e) => handleSelectLot(lot, e.currentTarget)}
                    >
                      <div className="lot-tile-media">
                        <img
                          key={`${lot.lotId}-${imageUrl}`}
                          src={imageUrl}
                          alt={lot.title[lang]}
                          className="lot-tile-img"
                          loading="lazy"
                        />
                        <div className="lot-tile-scrim" aria-hidden="true" />

                        <span className="lot-tile-cat">
                          <span
                            className="cat-filter-dot"
                            style={{ background: category.gradient }}
                            aria-hidden="true"
                          />
                          <span>{category.shortTag[lang]}</span>
                        </span>

                        <span className="lot-tile-rate mono">{lot.altitude}</span>

                        <span
                          className={`lot-tile-stock mono ${
                            isSoldOut ? 'is-empty' : 'is-available'
                          }`}
                        >
                          <span
                            className={isSoldOut ? 'status-dot-muted' : 'status-dot-emerald'}
                            aria-hidden="true"
                          />
                          <span>
                            {isSoldOut
                              ? t.showcase.soldOutShort
                              : `${availBlocks.length}/${lot.blocks.length} ${
                                  lang === 'es' ? 'disp.' : 'avail.'
                                }`}
                          </span>
                        </span>

                        {inCartCount > 0 && (
                          <span className="lot-tile-cart-badge mono">
                            {t.cart.lotInCartBadge(inCartCount)}
                          </span>
                        )}
                      </div>

                      <div className="lot-tile-body">
                        <div className="lot-tile-meta mono">
                          <span>{lot.lotId}</span>
                          <span>·</span>
                          <span>{resolveHarvestDate(lot.harvestDate, lang)}</span>
                          <span>·</span>
                          <span>{t.showcase.editionShort(lot.blocks.length)}</span>
                          {(() => {
                            const rating = lotRatingSummaries?.[normalizeLotKey(lot.lotId)];
                            if (!rating || rating.reviewCount === 0) return null;
                            return (
                              <>
                                <span>·</span>
                                <span className="lot-rating-pill">
                                  ★ {rating.avgRating.toFixed(1)} ({rating.reviewCount})
                                </span>
                              </>
                            );
                          })()}
                        </div>
                        <div className="lot-tile-title">{lot.title[lang]}</div>
                        <div className="lot-tile-origin">{lot.origin[lang]}</div>
                        <div className="lot-tile-notes">{notesSummary}</div>

                        <div className="lot-tile-foot">
                          <span className={`lot-tile-from mono ${isSoldOut ? 'is-empty' : ''}`}>
                            {fromPrice
                              ? t.showcase.fromPriceLabel(fromPrice)
                              : t.showcase.soldOutShort}
                          </span>
                          <span
                            className={`lot-tile-cta mono ${isSingleSelected ? 'is-active' : ''}`}
                            style={
                              isSingleSelected
                                ? {
                                    background: category.gradient,
                                    color: category.textOnGradient,
                                    borderColor: 'transparent',
                                  }
                                : undefined
                            }
                          >
                            {isSingleSelected ? t.showcase.selectedBadge : t.showcase.chooseLotCta}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Focused Showcase Stage */}
            <div className="showcase-stage">
              {effectiveSelectedId === 'ALL' ? (
                <>
                  <div className="blocks-toolbar">
                    <div className="blocks-toolbar-title-col">
                      <h2 className="blocks-stage-heading">{t.showcase.allBlocksTitle}</h2>
                      <p className="blocks-stage-sub mono">
                        {t.showcase.allBlocksSubtitle(
                          allAvailableEntries.length,
                          filteredLotsWithStockCount,
                        )}
                      </p>
                    </div>

                    {allAvailableEntries.length > 1 && (
                      <label className="storefront-sort-wrap" htmlFor="storefront-all-blocks-sort">
                        <span className="storefront-sort-label mono">
                          {t.showcase.blockSortLabel}
                        </span>
                        <select
                          id="storefront-all-blocks-sort"
                          className="storefront-sort-select mono"
                          value={allBlockSort}
                          onChange={(e) => setAllBlockSort(e.target.value as BlockSortMode)}
                        >
                          <option value="price-asc">{t.showcase.blockSortOptions.priceAsc}</option>
                          <option value="price-desc">{t.showcase.blockSortOptions.priceDesc}</option>
                          <option value="weight-asc">{t.showcase.blockSortOptions.weightAsc}</option>
                          <option value="weight-desc">
                            {t.showcase.blockSortOptions.weightDesc}
                          </option>
                        </select>
                      </label>
                    )}
                  </div>

                  {allAvailableEntries.length === 0 ? (
                    <div className="waitlist-lot-bar">
                      <div className="waitlist-copy">
                        <p className="eyebrow">{t.waitlist.eyebrow}</p>
                        <h3 className="waitlist-title">{t.waitlist.soldOutTitle}</h3>
                        <p className="waitlist-body">{t.waitlist.soldOutBody}</p>
                      </div>
                      <div className="waitlist-actions">
                        <WhatsAppAction
                          phone={config.whatsappPhone}
                          label={t.waitlist.ctaLabel}
                          message={buildWaitlistWhatsAppMessage({ lang })}
                          copyLabel={t.common.copyText}
                          copiedLabel={t.common.copied}
                          variant="secondary"
                          appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
                          tracking={{ kind: 'waitlist', source: 'storefront_all_empty' }}
                        />
                        <a
                          href={WHATSAPP_CLUB_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary"
                          onClick={() =>
                            trackWhatsAppLead({ kind: 'club', source: 'storefront_all_empty_club' })
                          }
                        >
                          <span className="wa-dot" aria-hidden="true" />
                          <span>{t.club.waitlistBtn}</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="blocks-grid">
                      {allAvailableEntries.map((entry) => renderBlockCard(entry, true))}
                    </div>
                  )}
                </>
              ) : (
                selectedLot &&
                (() => {
                  const lotTitle = selectedLot.title[lang];
                  const category = resolveLotCategory(selectedLot, config);
                  const imageUrl = resolveLotImageUrl(selectedLot, config);
                  const selectedCupPrice = formatBlockPrice(
                    20,
                    resolveLotPricePerGram(selectedLot, config),
                  );
                  const highlights = extractIngredientHighlights(selectedLot.formula[lang], lang, 5);
                  const inca = selectedLot.incaTrailLot;

                  return (
                    <div key={selectedLot.lotId} className="lot-stage-wrap">
                      {/* Streamlined Lot Spotlight */}
                      <header className="lot-spotlight">
                        <div className="lot-spotlight-media">
                          <img
                            key={`${selectedLot.lotId}-${imageUrl}`}
                            src={imageUrl}
                            alt={`${lotTitle} - ${category.name[lang]}`}
                            className="lot-spotlight-img lot-hero-img-reveal"
                          />
                          <span
                            className="lot-spotlight-cat-pill"
                            style={{
                              background: category.gradient,
                              color: category.textOnGradient,
                            }}
                          >
                            <span aria-hidden="true">{category.stars}</span>
                            <span>{category.name[lang]}</span>
                          </span>
                        </div>

                        <div className="lot-spotlight-body">
                          <div className="lot-spotlight-top">
                            <div className="lot-passport-badges">
                              <span className="lot-id-badge">{selectedLot.lotId}</span>
                              <span className="lot-harvest-pill mono">
                                {t.showcase.harvestLabel}:{' '}
                                {resolveHarvestDate(selectedLot.harvestDate, lang)}
                              </span>
                              <span className="lot-harvest-pill mono">
                                {t.showcase.editionBadge(selectedLot.blocks.length)}
                              </span>
                              {(() => {
                                const rating =
                                  lotRatingSummaries?.[normalizeLotKey(selectedLot.lotId)];
                                if (!rating || rating.reviewCount === 0) return null;
                                return (
                                  <span className="lot-rating-pill mono">
                                    ★ {rating.avgRating.toFixed(1)} · {rating.reviewCount}
                                  </span>
                                );
                              })()}
                            </div>

                            <div className="lot-spotlight-top-right">
                              <span
                                className={`lot-spotlight-avail mono ${
                                  singleLotEntries.length === 0 ? 'is-empty' : ''
                                }`}
                              >
                                <span
                                  className={
                                    singleLotEntries.length > 0
                                      ? 'status-dot-emerald'
                                      : 'status-dot-muted'
                                  }
                                  aria-hidden="true"
                                />
                                {singleLotEntries.length > 0
                                  ? t.showcase.blocksRemainingOfTotal(
                                      singleLotEntries.length,
                                      selectedLot.blocks.length,
                                    )
                                  : t.showcase.soldOutShort}
                              </span>

                              <a
                                href={inca?.traceUrl || selectedLot.tznk.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="lot-spotlight-trace mono"
                              >
                                <span className="tznk-dot" aria-hidden="true" />
                                <span>{selectedLot.tznk.badge}</span>
                                <span aria-hidden="true">↗</span>
                              </a>
                            </div>
                          </div>

                          <h2 className="lot-spotlight-title">{lotTitle}</h2>
                          <p className="lot-spotlight-origin">
                            {selectedLot.origin[lang]} ·{' '}
                            <span className="mono">{selectedLot.altitude}</span>
                          </p>
                          <p className="lot-spotlight-tasting">{selectedLot.tastingNotes[lang]}</p>

                          {highlights.length > 0 && (
                            <div className="lot-spotlight-chips" aria-label={t.showcase.formulaLabel}>
                              {highlights.map((chip) => (
                                <span key={chip} className="lot-formula-chip">
                                  {chip}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="lot-spotlight-actions">
                            <button
                              type="button"
                              className="lot-details-toggle mono"
                              aria-expanded={detailsOpen}
                              onClick={() => setDetailsOpen((prev) => !prev)}
                            >
                              <span>
                                {detailsOpen
                                  ? t.showcase.detailsToggleHide
                                  : t.showcase.detailsToggleShow}
                              </span>
                              <span
                                className={`lot-details-chevron ${detailsOpen ? 'is-open' : ''}`}
                                aria-hidden="true"
                              >
                                ▾
                              </span>
                            </button>
                          </div>

                          {detailsOpen && (
                            <div className="lot-details-drawer">
                              <div
                                className="lot-tier-explainer"
                                style={{
                                  background: category.softBg,
                                  borderLeftColor: category.accent,
                                }}
                              >
                                <span
                                  className="lot-tier-dot-inline"
                                  style={{ background: category.gradient }}
                                  aria-hidden="true"
                                />
                                <span>
                                  <strong>{category.name[lang]}</strong> - {category.explainer[lang]}
                                </span>
                              </div>

                              <div className="lot-detail-block">
                                <div className="lot-meta-label mono">{t.showcase.formulaLabel}</div>
                                <p className="lot-formula-full">{selectedLot.formula[lang]}</p>
                              </div>

                              {inca && (
                                <div className="lot-almacen-strip mono">
                                  <span className="lot-almacen-k">{t.showcase.almacenLabel}:</span>
                                  {inca.farmerName && <span>{inca.farmerName}</span>}
                                  {inca.secondaryDryingTempC && (
                                    <span>· {lang === 'es' ? 'Estabilización suave al vacío' : 'Gentle vacuum stabilization'}</span>
                                  )}
                                  {inca.finalMoisturePercent && (
                                    <span>· {inca.finalMoisturePercent}% hum.</span>
                                  )}
                                  {inca.mucilageBrix && <span>· {inca.mucilageBrix} °Brix</span>}
                                  {inca.nftTokenId && <span>· NFT #{inca.nftTokenId}</span>}
                                </div>
                              )}

                              <div
                                className="lot-logistics-strip"
                                style={{ borderLeftColor: category.accent }}
                              >
                                <span
                                  className="lot-logistics-rate mono"
                                  style={{
                                    background: category.gradient,
                                    color: category.textOnGradient,
                                  }}
                                >
                                  {t.showcase.editionBadge(selectedLot.blocks.length)}
                                </span>
                                <p className="lot-logistics-text">{t.showcase.logisticsNotice}</p>
                              </div>

                              {onOpenScience && (
                                <div className="lot-codex-drawer-link">
                                  <span>{t.codexPortal.drawerText}</span>
                                  <a href="/ciencia" onClick={onOpenScience}>
                                    {t.codexPortal.drawerCta}
                                  </a>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </header>

                      {/* Available Blocks Header + Weight Sort */}
                      <div className="blocks-toolbar">
                        <div className="blocks-toolbar-title-col">
                          <h3 className="blocks-stage-heading">
                            {singleLotEntries.length > 0
                              ? t.showcase.blocksCountHeading(singleLotEntries.length)
                              : t.ticker.soldOutLabel}
                          </h3>
                          <p className="blocks-stage-sub">
                            {t.showcase.editionSubline(
                              selectedLot.blocks.length,
                              selectedLot.altitude,
                              selectedCupPrice,
                            )}
                          </p>
                        </div>

                        {singleLotEntries.length > 1 && (
                          <div
                            className="blocks-sort-pills"
                            role="group"
                            aria-label={t.showcase.blockSortLabel}
                          >
                            <button
                              type="button"
                              className={`blocks-sort-pill mono ${
                                singleBlockSort === 'weight-asc' ? 'is-active' : ''
                              }`}
                              aria-pressed={singleBlockSort === 'weight-asc'}
                              onClick={() => setSingleBlockSort('weight-asc')}
                            >
                              {t.showcase.blockSortOptions.weightAsc}
                            </button>
                            <button
                              type="button"
                              className={`blocks-sort-pill mono ${
                                singleBlockSort === 'weight-desc' ? 'is-active' : ''
                              }`}
                              aria-pressed={singleBlockSort === 'weight-desc'}
                              onClick={() => setSingleBlockSort('weight-desc')}
                            >
                              {t.showcase.blockSortOptions.weightDesc}
                            </button>
                          </div>
                        )}
                      </div>

                      {singleLotEntries.length === 0 ? (
                        <div className="waitlist-lot-bar">
                          <div className="waitlist-copy">
                            <p className="eyebrow">{t.waitlist.eyebrow}</p>
                            <h4 className="waitlist-title">{t.waitlist.lotSoldOutTitle}</h4>
                            <p className="waitlist-body">{t.waitlist.lotSoldOutBody}</p>
                          </div>
                          <div className="waitlist-actions">
                            <WhatsAppAction
                              phone={config.whatsappPhone}
                              label={t.waitlist.lotCtaLabel}
                              message={buildWaitlistWhatsAppMessage({
                                lang,
                                lotId: selectedLot.lotId,
                                lotTitle,
                              })}
                              copyLabel={t.common.copyText}
                              copiedLabel={t.common.copied}
                              variant="secondary"
                              appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
                              tracking={{
                                kind: 'waitlist',
                                source: 'storefront_lot_soldout',
                                lotId: selectedLot.lotId,
                              }}
                            />
                            <a
                              href={WHATSAPP_CLUB_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary"
                              onClick={() =>
                                trackWhatsAppLead({
                                  kind: 'club',
                                  source: 'storefront_lot_soldout_club',
                                  lotId: selectedLot.lotId,
                                })
                              }
                            >
                              <span className="wa-dot" aria-hidden="true" />
                              <span>{t.club.waitlistBtn}</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="blocks-grid">
                          {singleLotEntries.map((entry) => renderBlockCard(entry, false))}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>

            {/* Simple 3-step summary bar */}
            <ol className="order-steps-bar" aria-label={lang === 'es' ? 'Cómo comprar' : 'How to order'} style={{ marginTop: '30px' }}>
              {t.showcase.steps.map((step) => (
                <li key={step} className="order-step-item mono">
                  {step}
                </li>
              ))}
            </ol>

            {totalAvailable > 0 && totalAvailable <= 12 ? (
              <div className="waitlist-strip">
                <div className="waitlist-copy">
                  <p className="eyebrow">{t.waitlist.eyebrow}</p>
                  <p className="waitlist-body">{t.waitlist.lowStockNotice}</p>
                </div>
                <div className="waitlist-actions">
                  <WhatsAppAction
                    phone={config.whatsappPhone}
                    label={t.waitlist.ctaLabel}
                    message={buildWaitlistWhatsAppMessage({ lang })}
                    copyLabel={t.common.copyText}
                    copiedLabel={t.common.copied}
                    variant="secondary"
                    appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
                    tracking={{ kind: 'waitlist', source: 'storefront_strip' }}
                  />
                  <a
                    href={WHATSAPP_CLUB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary"
                    onClick={() =>
                      trackWhatsAppLead({ kind: 'club', source: 'storefront_strip_club' })
                    }
                  >
                    <span className="wa-dot" aria-hidden="true" />
                    <span>{t.club.waitlistBtn}</span>
                  </a>
                </div>
              </div>
            ) : totalAvailable > 12 ? (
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
                    onClick={() =>
                      trackWhatsAppLead({ kind: 'club', source: 'storefront_club_band' })
                    }
                  >
                    <span className="wa-dot" aria-hidden="true" />
                    <span>{t.club.ctaLabel}</span>
                  </a>
                </div>
              </aside>
            ) : null}
            </div>

            <aside className="storefront-order-rail" aria-label={t.cart.drawerTitle}>
              <CartOrderContent
                lang={lang}
                t={t}
                cart={cart}
                city={cartCity}
                onCityChange={onCartCityChange}
                whatsappPhone={config.whatsappPhone}
                appendUtm={config.marketing?.appendUtmToWhatsApp !== false}
                whatsappMessage={cartWaMessage ?? generalWaMessage}
                generalWaMessage={generalWaMessage}
                reconciledRemovedCount={reconciledRemovedCount}
                onDismissReconciled={onDismissReconciled}
                onRemoveBlock={onRemoveCartBlock}
                onClearCart={onClearCart}
                onSelectLot={(lotId) => {
                  const found = activeLots.find((l) => l.lotId === lotId);
                  if (found) {
                    setCategoryFilter('ALL');
                    handleSelectLot(found);
                  }
                }}
                activeReferral={activeReferral}
                trackingSource="storefront_rail"
                variant="rail"
              />
            </aside>
          </div>
        )}

        {/* Shipping & Local Payments Reference directly on the Storefront Page */}
        <div className="storefront-logistics-block">
          <div className="logistics-grid">
            <article className="logistics-card">
              <div className="logistics-tag mono">SERVIENTREGA • 24 PROVINCIAS</div>
              <h3>
                {(lang === 'es'
                  ? config.logistics?.shippingTitleEs
                  : config.logistics?.shippingTitleEn) || t.logistics.shippingTitle}
              </h3>
              <p className="logistics-body">
                {(lang === 'es'
                  ? config.logistics?.shippingBodyEs
                  : config.logistics?.shippingBodyEn) || t.logistics.shippingBody}
              </p>
            </article>

            <article className="logistics-card">
              <div className="logistics-tag mono">ECUADOR • PAGOS DIRECTOS</div>
              <h3>
                {(lang === 'es'
                  ? config.logistics?.paymentsTitleEs
                  : config.logistics?.paymentsTitleEn) || t.logistics.paymentsTitle}
              </h3>
              <p className="logistics-body">
                {(lang === 'es'
                  ? config.logistics?.paymentsSummaryEs
                  : config.logistics?.paymentsSummaryEn) || t.logistics.paymentsSummary}
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
