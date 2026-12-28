import React, { useEffect } from 'react';
import { ArrowRight, MessageCircle, Minus, Phone, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  buildCartWhatsAppUrl,
  formatNaira,
  getEffectiveUnitPrice,
} from '../lib/constants.ts';
import type { AppRoute, CartItem, PlatformSettings, SellerProfile } from '../types/marketplace.ts';
import { SafeImage } from './UiPrimitives.tsx';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  sellers: SellerProfile[];
  settings: PlatformSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CartDrawer({
  open,
  cart,
  sellers,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onNavigate,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const grouped = new Map<string, { sellerName: string; items: CartItem[] }>();
  let subtotal = 0;
  let totalItems = 0;

  for (const item of cart) {
    const unitPrice = getEffectiveUnitPrice(item.product, item.quantity);
    subtotal += unitPrice * item.quantity;
    totalItems += item.quantity;
    const existing = grouped.get(item.product.sellerId);
    if (existing) {
      existing.items.push(item);
    } else {
      grouped.set(item.product.sellerId, {
        sellerName: item.product.sellerName,
        items: [item],
      });
    }
  }

  const vendorGroups = Array.from(grouped.entries());
  const threshold = settings.freeDeliveryThreshold || 0;
  const remaining = Math.max(0, threshold - subtotal);
  const progressPct = threshold > 0 ? Math.min(100, Math.round((subtotal / threshold) * 100)) : 100;
  const qualifiesFree = threshold > 0 && subtotal >= threshold;

  const estDelivery = qualifiesFree
    ? 0
    : vendorGroups.reduce((sum, [sellerId]) => {
        const s = sellers.find((sel) => sel.id === sellerId);
        return sum + (s?.deliveryFee ?? settings.defaultDeliveryFee);
      }, 0);

  const goTo = (next: AppRoute) => {
    onClose();
    onNavigate(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="absolute inset-0 bg-[#142018]/45 backdrop-blur-[2px] animate-fm-fade-in"
        onClick={onClose}
      />

      <aside className="relative w-full max-w-md bg-white h-full flex flex-col shadow-[var(--shadow-drawer)] animate-fm-drawer-in">
        <div className="px-6 py-4 border-b border-[#E4E7E2] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-lg font-semibold text-[#142018]">Your cart</h2>
            {totalItems > 0 && (
              <span className="text-xs text-[#526056] tabular-nums">
                · {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="p-2 text-[#526056] hover:text-[#142018] hover:bg-[#F2F4F0] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {threshold > 0 && cart.length > 0 && (
          <div className="px-6 py-3.5 bg-[#F8F9F7] border-b border-[#E4E7E2]">
            <p className="text-xs text-[#142018] mb-2 tabular-nums">
              {qualifiesFree ? (
                <span className="font-medium text-[#166534]">
                  Free Lagos delivery unlocked on this order.
                </span>
              ) : (
                <>
                  Add <strong className="font-mono">{formatNaira(remaining)}</strong> more for free Lagos delivery.
                </>
              )}
            </p>
            <div className="h-1.5 w-full bg-[#E4E7E2] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#166534] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-xl bg-[#F2F4F0] text-[#526056] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-lg font-semibold text-[#142018] mb-1">
                Your basket is empty
              </p>
              <p className="text-sm text-[#526056] max-w-xs mb-6">
                Add Ofada rice, honey beans, palm oil, or ready-made pantry bundles to get started.
              </p>
              <button
                type="button"
                onClick={() => goTo({ page: 'shop' })}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors"
              >
                Explore market
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {vendorGroups.map(([sellerId, group]) => (
                <div key={sellerId}>
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#ECEFE9]">
                    <button
                      type="button"
                      onClick={() => goTo({ page: 'vendor', sellerId })}
                      className="text-xs font-semibold text-[#142018] hover:text-[#166534] truncate"
                    >
                      {group.sellerName}
                    </button>
                    <span className="text-[11px] text-[#6B776F] shrink-0">
                      {group.items.length} {group.items.length === 1 ? 'line' : 'lines'}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {group.items.map(({ product, quantity }) => {
                      const unitPrice = getEffectiveUnitPrice(product, quantity);
                      const isBulk = unitPrice < product.price;
                      return (
                        <div key={product.id} className="flex gap-3.5 items-start">
                          <button
                            type="button"
                            onClick={() => goTo({ page: 'product', productId: product.id })}
                            className="w-16 h-14 rounded-lg overflow-hidden bg-[#F1F3EF] shrink-0"
                          >
                            <SafeImage
                              src={product.imageUrl}
                              alt={product.name}
                              fallbackTitle={product.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => goTo({ page: 'product', productId: product.id })}
                              className="text-sm font-medium text-[#142018] hover:text-[#166534] text-left line-clamp-1"
                            >
                              {product.name}
                            </button>
                            <p className="text-xs text-[#6B776F] mt-0.5 tabular-nums">
                              {product.unit} · {formatNaira(unitPrice)}
                              {isBulk && <span className="text-[#166534] font-medium"> (bulk)</span>}
                            </p>
                            {product.description && (
                              <p className="text-[11px] text-[#526056] leading-snug mt-1 line-clamp-2">
                                {product.description}
                              </p>
                            )}
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="inline-flex items-center border border-[#D4DAD0] rounded-lg">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity of ${product.name}`}
                                  onClick={() => onUpdateQty(product.id, quantity - 1)}
                                  className="p-1.5 text-[#142018] hover:bg-[#F2F4F0] rounded-l-lg"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2.5 text-xs font-semibold tabular-nums">{quantity}</span>
                                <button
                                  type="button"
                                  aria-label={`Increase quantity of ${product.name}`}
                                  onClick={() => onUpdateQty(product.id, Math.min(product.stock, quantity + 1))}
                                  className="p-1.5 text-[#142018] hover:bg-[#F2F4F0] rounded-r-lg"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#142018] tabular-nums">
                                  {formatNaira(unitPrice * quantity)}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Remove ${product.name}`}
                                  onClick={() => onRemove(product.id)}
                                  className="p-1 text-[#7B877E] hover:text-[#B91C1C]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E4E7E2] bg-[#F8F9F7] space-y-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#526056]">
                <dt>Subtotal</dt>
                <dd className="font-mono tabular-nums text-[#142018]">{formatNaira(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-[#526056] text-xs">
                <dt>Estimated delivery ({vendorGroups.length} vendor{vendorGroups.length > 1 ? 's' : ''})</dt>
                <dd className="font-mono tabular-nums">
                  {estDelivery === 0 ? 'Free' : formatNaira(estDelivery)}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] text-[#6B776F] leading-relaxed">
              Order before 12 noon for same-day Lagos delivery. Bank transfers confirmed within 15–30 mins.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => goTo({ page: 'cart' })}
                className="py-2.5 px-3 text-sm font-medium text-[#142018] bg-white border border-[#D4DAD0] rounded-lg hover:border-[#166534] transition-colors whitespace-nowrap"
              >
                Full cart
              </button>
              <button
                type="button"
                onClick={() => goTo({ page: 'checkout' })}
                className="py-2.5 px-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <a
              href={buildCartWhatsAppUrl(cart, subtotal, estDelivery)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-3 text-xs font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              Order cart on WhatsApp
            </a>
            <p className="text-[11px] text-[#526056] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-1">
              <Phone className="w-3 h-3 text-[#166534] shrink-0" />
              <span>Order by phone:</span>
              <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono font-medium text-[#166534] hover:underline tabular-nums">
                {ORDER_PHONE_PRIMARY}
              </a>
              <span>/</span>
              <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono font-medium text-[#166534] hover:underline tabular-nums">
                {ORDER_PHONE_SECONDARY}
              </a>
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
