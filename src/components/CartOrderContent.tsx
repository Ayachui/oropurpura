import type { SiteContent } from '../data/content';
import type { Lang } from '../types/inventory';
import type { ResolvedCartSummary } from '../utils/cart';
import { appendAttributionToMessage, readStoredAttribution, trackWhatsAppLead } from '../utils/marketingTracking';
import type { ActiveReferral } from '../utils/passportClient';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { WhatsAppAction } from './WhatsAppAction';

interface CartOrderContentProps {
  lang: Lang;
  t: SiteContent;
  cart: ResolvedCartSummary;
  city: string;
  onCityChange: (city: string) => void;
  whatsappPhone: string;
  appendUtm: boolean;
  whatsappMessage: string;
  generalWaMessage: string;
  reconciledRemovedCount: number;
  onDismissReconciled: () => void;
  onRemoveBlock: (lotId: string, blockId: string) => void;
  onClearCart: () => void;
  onGoToShop?: () => void;
  onSelectLot?: (lotId: string) => void;
  activeReferral?: ActiveReferral | null;
  trackingSource: string;
  variant?: 'rail' | 'drawer';
}

export function CartOrderContent({
  lang,
  t,
  cart,
  city,
  onCityChange,
  whatsappPhone,
  appendUtm,
  whatsappMessage,
  generalWaMessage,
  reconciledRemovedCount,
  onDismissReconciled,
  onRemoveBlock,
  onClearCart,
  onGoToShop,
  onSelectLot,
  activeReferral,
  trackingSource,
  variant = 'drawer',
}: CartOrderContentProps) {
  const cityInputId = `cart-city-${variant}`;
  const trackedGeneralMessage = appendAttributionToMessage(
    generalWaMessage,
    readStoredAttribution(),
    appendUtm,
  );

  return (
    <div className={`cart-order-content cart-order-content--${variant}`}>
      {variant === 'rail' && (
        <div className="cart-rail-head">
          <div className="cart-rail-head-copy">
            <span className="cart-rail-eyebrow mono">{t.cart.railEyebrow}</span>
            <div className="cart-rail-title-row">
              <h2 className="cart-rail-title">{t.cart.drawerTitle}</h2>
              <span className={`cart-count-pill mono ${cart.itemCount > 0 ? 'is-filled' : ''}`}>
                {t.cart.itemCountBadge(cart.itemCount)}
              </span>
            </div>
          </div>
          {cart.itemCount > 0 && (
            <button
              type="button"
              className="cart-clear-btn mono"
              onClick={onClearCart}
            >
              {t.cart.clearBtn}
            </button>
          )}
        </div>
      )}

      {reconciledRemovedCount > 0 && (
        <div className="cart-reconciled-banner" role="status">
          <span className="cart-reconciled-text">
            {t.cart.reconciledRemovedBanner(reconciledRemovedCount)}
          </span>
          <button
            type="button"
            className="cart-reconciled-dismiss"
            onClick={onDismissReconciled}
            aria-label={t.cart.dismissNoticeAria}
          >
            ✕
          </button>
        </div>
      )}

      {cart.itemCount === 0 ? (
        <div className="cart-empty-state">
          <div className="cart-empty-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 8h12l-1 12H7L6 8z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M9 8V6a3 3 0 0 1 6 0v2"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <h3 className="cart-empty-title">{t.cart.emptyTitle}</h3>
          <p className="cart-empty-body">{t.cart.emptyBody}</p>

          <div className="cart-empty-actions">
            {onGoToShop && (
              <button
                type="button"
                className="btn btn-primary cart-empty-shop-btn"
                onClick={onGoToShop}
              >
                {t.cart.emptyExploreBtn}
              </button>
            )}
            <a
              href={buildWhatsAppUrl(whatsappPhone, trackedGeneralMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="cart-empty-wa-link"
              onClick={() =>
                trackWhatsAppLead({
                  kind: 'general',
                  source: `${trackingSource}_empty`,
                })
              }
            >
              <span className="wa-dot" aria-hidden="true" />
              <span>{t.cart.emptyConsultationLabel}</span>
            </a>
          </div>
        </div>
      ) : (
        <>
          {variant === 'drawer' && (
            <div className="cart-drawer-subbar">
              <div className="cart-drawer-subbar-meta mono">
                {t.cart.dockLotsSummary(cart.lotIds)}
              </div>
              <button
                type="button"
                className="cart-clear-btn mono"
                onClick={onClearCart}
              >
                {t.cart.clearBtn}
              </button>
            </div>
          )}

          <ul className="cart-items-list" aria-label={t.cart.drawerTitle}>
            {cart.items.map((item) => (
              <li key={item.key} className="cart-item-row">
                <div className="cart-item-thumb-wrap">
                  <img
                    src={item.lotImageUrl}
                    alt={item.lotTitle}
                    className="cart-item-thumb"
                    width={48}
                    height={48}
                    loading="lazy"
                  />
                  <span
                    className="cart-item-cat-bar"
                    style={{ background: item.categoryGradient }}
                    aria-hidden="true"
                  />
                </div>

                <div className="cart-item-info">
                  <div className="cart-item-ids">
                    <span className="cart-item-lot-pill mono">{item.lotId}</span>
                    <span className="cart-item-block-id mono">
                      {t.showcase.blockPrefix} {item.blockId}
                    </span>
                  </div>

                  {onSelectLot ? (
                    <button
                      type="button"
                      className="cart-item-lot-link"
                      onClick={() => onSelectLot(item.lotId)}
                      title={t.showcase.viewLotLink}
                    >
                      {item.lotTitle}
                    </button>
                  ) : (
                    <div className="cart-item-lot-name">{item.lotTitle}</div>
                  )}

                  <div className="cart-item-specs mono">
                    <span>{item.weight_g} g</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {lang === 'es'
                        ? `≈ ${item.cupsEstimate} tazas`
                        : `≈ ${item.cupsEstimate} cups`}
                    </span>
                  </div>
                </div>

                <div className="cart-item-right">
                  <span className="cart-item-price mono">{item.priceFormatted}</span>
                  <button
                    type="button"
                    className="cart-item-remove-btn"
                    onClick={() => onRemoveBlock(item.lotId, item.blockId)}
                    aria-label={t.cart.removeBlockAria(item.blockId, item.lotId)}
                    title={t.cart.removeBlockAria(item.blockId, item.lotId)}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="cart-summary-box">
            <div className="cart-summary-lots-row">
              <span className="cart-summary-label mono">{t.cart.lotsIncludedLabel}</span>
              <div className="cart-summary-lot-badges">
                {cart.lotIds.map((lotId) => (
                  <span key={lotId} className="cart-summary-lot-badge mono">
                    {lotId}
                  </span>
                ))}
              </div>
            </div>

            <div className="cart-summary-metric-row">
              <span className="cart-summary-label mono">{t.cart.totalWeightLabel}</span>
              <span className="cart-summary-value mono">
                {cart.totalWeightGrams.toLocaleString('en-US')} g ·{' '}
                {t.cart.totalCupsLabel(cart.totalCupsEstimate)}
              </span>
            </div>

            <div className="cart-city-field">
              <label htmlFor={cityInputId} className="cart-city-label mono">
                {t.cart.cityLabel}
              </label>
              <input
                id={cityInputId}
                type="text"
                className="cart-city-input"
                value={city}
                onChange={(e) => onCityChange(e.target.value)}
                placeholder={t.cart.cityPlaceholder}
                maxLength={80}
              />
            </div>

            {activeReferral && (
              <div className="cart-referral-gift-row">
                <span className="cart-referral-gift-title">
                  {lang === 'es'
                    ? '🎁 +30 g granos púrpura vivos gratis (5 Bean Challenge)'
                    : '🎁 Free +30 g living purple beans (5 Bean Challenge)'}
                </span>
                <span className="mono cart-referral-gift-meta">
                  {lang === 'es'
                    ? `Invitado por ${activeReferral.referrerFirstName} · ${activeReferral.code}`
                    : `Invited by ${activeReferral.referrerFirstName} · ${activeReferral.code}`}
                </span>
              </div>
            )}

            <div className="cart-total-row">
              <div className="cart-total-copy">
                <span className="cart-total-label">{t.cart.totalLabel}</span>
                <span className="cart-shipping-note mono">{t.cart.shippingExtraNote}</span>
              </div>
              <div className="cart-total-amount mono">
                {cart.totalFormatted} <span className="cart-total-currency">USD</span>
              </div>
            </div>

            <div className="cart-checkout-action">
              <WhatsAppAction
                phone={whatsappPhone}
                label={t.cart.checkoutWhatsappBtn(cart.totalFormatted)}
                message={whatsappMessage}
                copyLabel={t.common.copyText}
                copiedLabel={t.common.copied}
                variant="primary"
                fullWidth
                compactCopy
                appendUtm={appendUtm}
                lang={lang}
                tracking={{
                  kind: 'cart',
                  source: trackingSource,
                  lotId: cart.lotIds.join(', '),
                  blockId: cart.blockIds.join(', '),
                  valueUsd: cart.totalUsd,
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
