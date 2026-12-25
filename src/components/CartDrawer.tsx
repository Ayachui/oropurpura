import { useEffect } from 'react';
import type { SiteContent } from '../data/content';
import type { Lang } from '../types/inventory';
import type { ResolvedCartSummary } from '../utils/cart';
import type { ActiveReferral } from '../utils/passportClient';
import { CartOrderContent } from './CartOrderContent';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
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
}

export function CartDrawer({
  isOpen,
  onClose,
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
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="cart-drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        className="cart-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <div className="cart-drawer-header">
          <div className="cart-drawer-header-left">
            <span className="cart-rail-eyebrow mono">{t.cart.railEyebrow}</span>
            <div className="cart-drawer-title-row">
              <h2 id="cart-drawer-title" className="cart-drawer-title">
                {t.cart.drawerTitle}
              </h2>
              <span className={`cart-count-pill mono ${cart.itemCount > 0 ? 'is-filled' : ''}`}>
                {t.cart.itemCountBadge(cart.itemCount)}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="cart-drawer-close-btn"
            onClick={onClose}
            aria-label={lang === 'es' ? 'Cerrar pedido' : 'Close order'}
          >
            ✕
          </button>
        </div>

        <div className="cart-drawer-body">
          <CartOrderContent
            lang={lang}
            t={t}
            cart={cart}
            city={city}
            onCityChange={onCityChange}
            whatsappPhone={whatsappPhone}
            appendUtm={appendUtm}
            whatsappMessage={whatsappMessage}
            generalWaMessage={generalWaMessage}
            reconciledRemovedCount={reconciledRemovedCount}
            onDismissReconciled={onDismissReconciled}
            onRemoveBlock={onRemoveBlock}
            onClearCart={onClearCart}
            onGoToShop={
              onGoToShop
                ? () => {
                    onClose();
                    onGoToShop();
                  }
                : undefined
            }
            onSelectLot={
              onSelectLot
                ? (lotId) => {
                    onClose();
                    onSelectLot(lotId);
                  }
                : undefined
            }
            activeReferral={activeReferral}
            trackingSource="cart_drawer"
            variant="drawer"
          />
        </div>
      </aside>
    </div>
  );
}
