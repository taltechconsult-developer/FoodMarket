import React, { useMemo, useState } from 'react';
import { Calculator, MessageCircle, Minus, Phone, Plus, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import {
  DEFAULT_BUILDER_STAPLES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_ORDER_NUMBER,
  formatDate,
  formatNaira,
  type BuilderCategory,
} from '../lib/constants.ts';
import type { MarketPriceItem } from '../types/marketplace.ts';
import { ScrollReveal } from './ScrollReveal.tsx';

const CATEGORY_TABS: { id: BuilderCategory; label: string }[] = [
  { id: 'all', label: 'All items' },
  { id: 'grains', label: 'Grains & Garri' },
  { id: 'soup', label: 'Soup & Cooking' },
  { id: 'extras', label: 'Breakfast & Extras' },
];

function formatLatestDate(items: MarketPriceItem[]): string | null {
  let latestMs = 0;
  let latestValue: unknown = null;
  for (const item of items) {
    if (!item.updatedAt) continue;
    let ms = 0;
    if (
      typeof item.updatedAt === 'object' &&
      item.updatedAt !== null &&
      'toDate' in item.updatedAt &&
      typeof (item.updatedAt as { toDate: () => Date }).toDate === 'function'
    ) {
      ms = (item.updatedAt as { toDate: () => Date }).toDate().getTime();
    } else {
      const parsed = Date.parse(String(item.updatedAt));
      if (!Number.isNaN(parsed)) ms = parsed;
    }
    if (ms > latestMs) {
      latestMs = ms;
      latestValue = item.updatedAt;
    }
  }
  return latestValue ? formatDate(latestValue) : null;
}

export function CustomBundleBuilder({
  marketPrices = [],
}: {
  marketPrices?: MarketPriceItem[];
}) {
  const [activeCategory, setActiveCategory] = useState<BuilderCategory>('all');
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const priceOverrideMap = useMemo(
    () => new Map(marketPrices.filter((m) => m.itemType === 'staple').map((m) => [m.id, m])),
    [marketPrices],
  );

  const staples = useMemo(
    () =>
      DEFAULT_BUILDER_STAPLES.map((item) => {
        const override = priceOverrideMap.get(item.id);
        return {
          ...item,
          price: override?.price ?? item.price,
          previousPrice: override?.previousPrice,
        };
      }),
    [priceOverrideMap],
  );

  const lastUpdatedLabel = useMemo(
    () => formatLatestDate(marketPrices.filter((m) => m.itemType === 'staple')),
    [marketPrices],
  );

  const visibleStaples = useMemo(() => {
    if (activeCategory === 'all') return staples;
    return staples.filter((item) => item.category === activeCategory);
  }, [activeCategory, staples]);

  const selectedItems = useMemo(
    () =>
      staples
        .filter((item) => (quantities[item.id] || 0) > 0)
        .map((item) => {
          const qty = quantities[item.id] || 0;
          return {
            ...item,
            qty,
            lineTotal: item.price * qty,
          };
        }),
    [quantities, staples],
  );

  const totalUnits = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.qty, 0),
    [selectedItems],
  );

  const estimatedTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [selectedItems],
  );

  const updateQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, Math.min(20, (prev[id] || 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const clearAll = () => {
    setQuantities({});
  };

  const whatsAppUrl = useMemo(() => {
    if (selectedItems.length === 0) {
      const emptyMsg =
        'Hello FoodMarkets, I would like help building a custom Derica & Paint food bundle. Delivery available in Lagos.';
      return `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(emptyMsg)}`;
    }
    const lines = selectedItems.map(
      (item) => `- ${item.qty} × ${item.name} (${item.measure}) — ${formatNaira(item.lineTotal)}`,
    );
    const message = [
      'Hello FoodMarkets, I would like to order this custom bundle:',
      '',
      ...lines,
      '',
      `Estimated total: ${formatNaira(estimatedTotal)}`,
      'Delivery available in Lagos — please confirm current prices and delivery fee.',
    ].join('\n');
    return `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(message)}`;
  }, [selectedItems, estimatedTotal]);

  return (
    <ScrollReveal delay={120}>
      <div className="mt-10 bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#ECEFE9]">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#166534] mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Calculator className="w-4 h-4 shrink-0" />
                <span>Custom Derica & Paint calculator</span>
              </span>
              {lastUpdatedLabel && (
                <span className="font-normal text-[#6B776F]">
                  Prices updated {lastUpdatedLabel}
                </span>
              )}
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#142018]">
              Build your own bundle
            </h3>
            <p className="text-sm text-[#526056] mt-1 leading-relaxed">
              Mix the exact Derica, Paint, litre, or pack quantities your kitchen needs. Your estimated total updates live and sends straight to WhatsApp.
            </p>
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Filter custom bundle items"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#166534] border-[#166534] text-white'
                      : 'bg-[#F8F9F7] border-[#E4E7E2] text-[#526056] hover:text-[#142018] hover:border-[#CFD6CB]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Selectable Staples Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visibleStaples.map((item) => {
              const qty = quantities[item.id] || 0;
              const isSelected = qty > 0;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-[#166534] bg-[#ECFDF3]/55'
                      : 'border-[#E4E7E2] bg-[#F8F9F7]/60 hover:border-[#CFD6CB]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#142018]">{item.name}</span>
                      <span className="text-[11px] font-medium text-[#166534]">{item.measure}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <p className="text-xs font-mono text-[#526056] tabular-nums">
                        {formatNaira(item.price)}
                      </p>
                      {item.previousPrice && item.previousPrice !== item.price && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10px] font-medium ${
                            item.price < item.previousPrice ? 'text-[#166534]' : 'text-[#B45309]'
                          }`}
                        >
                          {item.price < item.previousPrice ? (
                            <>
                              <TrendingDown className="w-3 h-3" />
                              Price dropped
                            </>
                          ) : (
                            <>
                              <TrendingUp className="w-3 h-3" />
                              Market updated
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      disabled={qty === 0}
                      aria-label={`Remove one ${item.name} (${item.measure})`}
                      className="w-8 h-8 rounded-lg border border-[#D4DAD0] bg-white text-[#142018] flex items-center justify-center hover:border-[#166534] hover:text-[#166534] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className="w-6 text-center text-sm font-mono font-semibold text-[#142018] tabular-nums"
                      aria-live="polite"
                    >
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      aria-label={`Add one ${item.name} (${item.measure})`}
                      className="w-8 h-8 rounded-lg border border-[#166534] bg-[#166534] text-white flex items-center justify-center hover:bg-[#14532D] active:scale-[0.96] transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Summary Panel */}
          <aside className="lg:col-span-4 bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E4E7E2]">
              <div>
                <h4 className="font-display text-base font-semibold text-[#142018]">
                  Your custom list
                </h4>
                <p className="text-[11px] text-[#6B776F] tabular-nums">
                  {selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'} · {totalUnits}{' '}
                  {totalUnits === 1 ? 'measure' : 'measures'}
                </p>
              </div>
              {selectedItems.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#526056] hover:text-[#B91C1C] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear all
                </button>
              )}
            </div>

            {selectedItems.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs text-[#526056] leading-relaxed">
                  Tap <strong>+</strong> beside any staple to build your custom Derica & Paint list and see the live Naira total.
                </p>
              </div>
            ) : (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1 mb-4">
                {selectedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-baseline justify-between gap-2 text-xs text-[#142018]"
                  >
                    <span className="truncate">
                      <strong className="font-mono tabular-nums">{item.qty}×</strong> {item.name}{' '}
                      <span className="text-[#6B776F]">({item.measure})</span>
                    </span>
                    <span className="font-mono tabular-nums font-medium shrink-0">
                      {formatNaira(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-3 border-t border-[#E4E7E2] flex items-baseline justify-between gap-3 mb-4">
              <span className="text-xs font-medium text-[#526056]">Estimated total</span>
              <span className="font-mono text-xl font-bold text-[#142018] tabular-nums">
                {formatNaira(estimatedTotal)}
              </span>
            </div>

            {selectedItems.length > 0 ? (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Order Custom Bundle on WhatsApp
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#166534]/45 rounded-lg cursor-not-allowed"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Add items to order
              </button>
            )}

            <p className="text-[11px] text-[#6B776F] leading-relaxed mt-3">
              Prices reflect current Lagos market rates and are confirmed on WhatsApp before payment. Confirmed quotes stay locked for 24 hours.
            </p>

            <div className="mt-3 pt-3 border-t border-[#E4E7E2] text-[11px] text-[#526056] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1 font-medium text-[#142018]">
                <Phone className="w-3 h-3 text-[#166534]" />
                Or call:
              </span>
              <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono text-[#166534] hover:underline tabular-nums">
                {ORDER_PHONE_PRIMARY}
              </a>
              <span className="text-[#CBD5C5]" aria-hidden="true">|</span>
              <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono text-[#166534] hover:underline tabular-nums">
                {ORDER_PHONE_SECONDARY}
              </a>
            </div>
          </aside>
        </div>
      </div>
    </ScrollReveal>
  );
}
