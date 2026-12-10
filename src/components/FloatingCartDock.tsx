import type { SiteContent } from '../data/content';
import type { ResolvedCartSummary } from '../utils/cart';
import {
  appendAttributionToMessage,
  readStoredAttribution,
  trackWhatsAppLead,
} from '../utils/marketingTracking';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface FloatingCartDockProps {
  t: SiteContent;
  cart: ResolvedCartSummary;
  whatsappPhone: string;
  whatsappMessage: string;
  appendUtm: boolean;
  toastMessage: string | null;
  onOpenDrawer: () => void;
}

export function FloatingCartDock({
  t,
  cart,
  whatsappPhone,
  whatsappMessage,
  appendUtm,
  toastMessage,
  onOpenDrawer,
}: FloatingCartDockProps) {
  const trackedMessage = appendAttributionToMessage(
    whatsappMessage,
    readStoredAttribution(),
    appendUtm,
  );
  const waHref = buildWhatsAppUrl(whatsappPhone, trackedMessage);

  return (
    <>
      {toastMessage && (
        <div
          className={`cart-toast mono ${cart.itemCount > 0 ? 'has-dock-above' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span className="cart-toast-dot" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {cart.itemCount > 0 && (
        <div className="floating-cart-dock" role="region" aria-label={t.cart.drawerTitle}>
          <button
            type="button"
            className="floating-cart-summary-btn"
            onClick={onOpenDrawer}
            aria-label={t.cart.headerAriaLabel(cart.itemCount, cart.totalFormatted)}
          >
            <span className="floating-cart-bag" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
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
              <span className="floating-cart-badge mono">{cart.itemCount}</span>
            </span>

            <span className="floating-cart-details">
              <span className="floating-cart-lots mono">
                {t.cart.dockLotsSummary(cart.lotIds)}
              </span>
              <span className="floating-cart-meta mono">
                {t.cart.dockMetaSummary(cart.itemCount, cart.totalWeightGrams)}
              </span>
            </span>

            <span className="floating-cart-total-wrap">
              <span className="floating-cart-total mono">{cart.totalFormatted}</span>
              <span className="floating-cart-review mono">{t.cart.dockReviewBtn}</span>
            </span>
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="floating-cart-wa-btn"
            onClick={() =>
              trackWhatsAppLead({
                kind: 'cart',
                source: 'floating_cart_dock',
                lotId: cart.lotIds.join(', '),
                blockId: cart.blockIds.join(', '),
                valueUsd: cart.totalUsd,
              })
            }
          >
            <span className="wa-dot" aria-hidden="true" />
            <span>{t.cart.dockWhatsappBtn}</span>
          </a>
        </div>
      )}
    </>
  );
}
