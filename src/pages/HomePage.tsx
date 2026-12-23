import React, { useMemo, useState } from 'react';
import { ArrowRight, MessageCircle, Phone, Play, Search, Star, TrendingDown, TrendingUp } from 'lucide-react';
import {
  IMAGES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  PANTRY_BUNDLES,
  TESTIMONIALS,
  buildBundleWhatsAppUrl,
  formatDate,
  formatNaira,
} from '../lib/constants.ts';
import type { AppRoute, Category, MarketPriceItem, PlatformSettings, Product, SellerProfile } from '../types/marketplace.ts';
import { ProductCard, SafeImage } from '../components/UiPrimitives.tsx';
import { ScrollReveal } from '../components/ScrollReveal.tsx';
import { CustomBundleBuilder } from '../components/CustomBundleBuilder.tsx';

interface HomePageProps {
  settings: PlatformSettings;
  categories: Category[];
  products: Product[];
  sellers: SellerProfile[];
  marketPrices?: MarketPriceItem[];
  wishlistIds: string[];
  cartQtyMap: Record<string, number>;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product) => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onToggleSave: (productId: string) => void;
  onAddBundle: (bundleProductIds: string[], title: string) => void;
  onOpenWelcomeVideo?: () => void;
}

export function HomePage({
  settings,
  categories,
  products,
  sellers,
  marketPrices = [],
  wishlistIds,
  cartQtyMap,
  onNavigate,
  onAddToCart,
  onUpdateQty,
  onToggleSave,
  onAddBundle,
  onOpenWelcomeVideo,
}: HomePageProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const bundleOverrideMap = useMemo(
    () => new Map(marketPrices.filter((m) => m.itemType === 'bundle').map((m) => [m.id, m])),
    [marketPrices],
  );

  const liveBundles = useMemo(
    () =>
      PANTRY_BUNDLES.map((bundle) => {
        const override = bundleOverrideMap.get(bundle.id);
        return {
          ...bundle,
          price: override?.price ?? bundle.price,
          previousPrice: override?.previousPrice,
        };
      }),
    [bundleOverrideMap],
  );

  const latestMarketDate = useMemo(() => {
    let bestMs = 0;
    let bestVal: unknown = null;
    for (const item of marketPrices) {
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
      if (ms > bestMs) {
        bestMs = ms;
        bestVal = item.updatedAt;
      }
    }
    return bestVal ? formatDate(bestVal) : null;
  }, [marketPrices]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'shop', search: searchTerm.trim() || undefined });
  };

  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const displayFeatured = featuredProducts.length >= 3 ? featuredProducts : products.slice(0, 6);
  const featuredIds = new Set(displayFeatured.map((p) => p.id));
  // Ensure the second product row on the homepage never repeats a photo from Featured staples.
  const secondaryProducts = products
    .filter((p) => !featuredIds.has(p.id))
    .sort((a, b) => Number(Boolean(b.isSpecialOffer || b.isNewArrival)) - Number(Boolean(a.isSpecialOffer || a.isNewArrival)))
    .slice(0, 3);

  return (
    <div>
      {/* Hero Split */}
      <section className="bg-white border-b border-[#E4E7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#166534] mb-4 animate-fm-rise-in" style={{ animationDelay: '0ms' }}>
                Lagos Multi-Vendor Foodstuff Marketplace
              </p>
              <h1 className="font-display text-[clamp(2.35rem,4.2vw,3.65rem)] font-bold leading-[1.06] tracking-[-0.025em] text-[#142018] mb-5 animate-fm-rise-in" style={{ animationDelay: '70ms' }}>
                Authentic Nigerian foodstuff, delivered cleanly from trusted sellers.
              </h1>
              <p className="text-base text-[#526056] leading-relaxed max-w-xl mb-8 animate-fm-rise-in" style={{ animationDelay: '140ms' }}>
                Buy Ofada rice, Ijebu garri, honey beans, red palm oil, smoked crayfish, and fresh tubers from multiple verified Lagos vendors in a single checkout.
              </p>

              <form
                onSubmit={handleSearch}
                style={{ animationDelay: '200ms' }}
                className="flex items-center bg-[#F8F9F7] border border-[#D4DAD0] rounded-xl p-1.5 max-w-xl mb-6 focus-within:border-[#166534] focus-within:bg-white transition-colors animate-fm-rise-in"
              >
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#6B776F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search Ofada rice, palm oil, crayfish..."
                    aria-label="Search foodstuff"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-transparent text-[#142018] placeholder:text-[#7B877E] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                >
                  Browse market
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#526056] animate-fm-rise-in" style={{ animationDelay: '260ms' }}>
                <span className="text-[#7B877E]">Popular:</span>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', category: 'rice-grains' })}
                  className="hover:text-[#166534] underline underline-offset-4 decoration-[#D4DAD0] hover:decoration-[#166534] transition-colors"
                >
                  Rice & grains
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', category: 'garri-cassava' })}
                  className="hover:text-[#166534] underline underline-offset-4 decoration-[#D4DAD0] hover:decoration-[#166534] transition-colors"
                >
                  Garri Ijebu
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', category: 'oils' })}
                  className="hover:text-[#166534] underline underline-offset-4 decoration-[#D4DAD0] hover:decoration-[#166534] transition-colors"
                >
                  Red palm oil
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'seller-register' })}
                  className="text-[#EA580C] font-medium hover:underline underline-offset-4"
                >
                  Open a vendor store
                </button>
                {onOpenWelcomeVideo && (
                  <button
                    type="button"
                    onClick={onOpenWelcomeVideo}
                    className="inline-flex items-center gap-1.5 font-medium text-[#166534] hover:text-[#14532D] transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Watch welcome video
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[400px] rounded-2xl overflow-hidden bg-[#ECEFE9] animate-fm-scale-in" style={{ animationDelay: '120ms' }}>
                <SafeImage
                  src={IMAGES.hero}
                  alt="Fresh Nigerian foodstuff staples including Ofada rice, palm oil, brown beans, yams, and scotch bonnet peppers"
                  fallbackTitle="Fresh Nigerian Foodstuff"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#142018]/80 via-[#142018]/35 to-transparent p-6 flex items-end justify-between gap-4">
                  <div className="text-white">
                    <p className="font-display text-base font-semibold leading-snug">
                      Fresh Lagos market sourcing
                    </p>
                    <p className="text-xs text-white/80 mt-0.5">
                      Cleanly weighed bags, sealed oils, and verified dispatch PINs
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'shop', filter: 'offers' })}
                    className="text-xs font-medium text-white underline underline-offset-4 hover:text-white/85 whitespace-nowrap shrink-0"
                  >
                    Weekly offers
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column marketplace strip below hero */}
          <ScrollReveal delay={80}>
            <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-0 border-t border-[#E4E7E2] pt-8 lg:divide-x lg:divide-[#E4E7E2]">
              <div className="lg:pr-6">
                <p className="font-display text-lg font-semibold text-[#142018] tabular-nums">
                  {categories.length} Categories
                </p>
                <p className="text-xs text-[#526056] mt-0.5">Everyday Nigerian pantry staples</p>
              </div>
              <div className="lg:px-6">
                <p className="font-display text-lg font-semibold text-[#142018] tabular-nums">
                  {sellers.length} Verified Vendors
                </p>
                <p className="text-xs text-[#526056] mt-0.5">Reviewed before selling publicly</p>
              </div>
              <div className="lg:px-6">
                <p className="font-display text-lg font-semibold text-[#142018] tabular-nums">
                  Free over {formatNaira(settings.freeDeliveryThreshold)}
                </p>
                <p className="text-xs text-[#526056] mt-0.5">Lagos Mainland, Island & Lekki</p>
              </div>
              <div className="lg:pl-6">
                <p className="font-display text-lg font-semibold text-[#142018]">Paystack Protected</p>
                <p className="text-xs text-[#526056] mt-0.5">Card and bank transfer checkout</p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Featured Staples Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ScrollReveal>
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#142018]">
                Featured staples
              </h2>
              <p className="text-sm text-[#526056] mt-1">
                Carefully weighed grains, oils, beans, and soup essentials from approved Lagos sellers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#166534] hover:text-[#14532D] hover:gap-2 transition-all whitespace-nowrap shrink-0"
            >
              View all
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayFeatured.map((product, idx) => (
            <ScrollReveal key={product.id} delay={(idx % 3) * 65}>
              <ProductCard
                product={product}
                onOpen={(productId) => onNavigate({ page: 'product', productId })}
                onAddToCart={onAddToCart}
                onUpdateQty={onUpdateQty}
                cartQty={cartQtyMap[product.id] || 0}
                isSaved={wishlistIds.includes(product.id)}
                onToggleSave={onToggleSave}
              />
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Curated Food Bundles (Derica & Paint) */}
      <section id="bundles" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#142018]">
                Food bundles
              </h2>
              <p className="text-sm text-[#526056] mt-1">
                Measured in Derica and Paint only. Pick a pack and tap Order to confirm on WhatsApp.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs font-medium text-[#166534] whitespace-nowrap">
                Delivery available in Lagos
              </p>
              {latestMarketDate && (
                <p className="text-[11px] text-[#6B776F] mt-0.5">
                  Market prices updated {latestMarketDate} · Confirmed for 24 hrs
                </p>
              )}
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {liveBundles.map((bundle, idx) => (
            <ScrollReveal key={bundle.id} delay={(idx % 4) * 55} className="h-full">
              <article
                className="h-full bg-white border border-[#E4E7E2] rounded-xl overflow-hidden flex flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card)] hover:border-[#166534]/50"
              >
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2 pb-3 mb-3 border-b border-[#ECEFE9]">
                  <h3 className="font-display text-base font-semibold text-[#142018] leading-snug">
                    {bundle.title}
                  </h3>
                  <span className="text-[11px] text-[#6B776F] tabular-nums shrink-0 mt-0.5">
                    {bundle.items.length} items
                  </span>
                </div>

                <div className="mb-5 flex-1">
                  <p className="text-[11px] font-semibold text-[#526056] mb-2">What’s inside:</p>
                  <ul className="space-y-1.5">
                    {bundle.items.map((item) => (
                      <li
                        key={`${bundle.id}-${item.name}`}
                        className="text-xs text-[#142018] flex items-baseline justify-between gap-2"
                      >
                        <span>{item.name}</span>
                        <span className="text-[11px] font-medium text-[#166534] text-right shrink-0">
                          {item.measure}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto pt-4 border-t border-[#ECEFE9] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-base font-semibold text-[#142018] tabular-nums block">
                      {formatNaira(bundle.price)}
                    </span>
                    {bundle.previousPrice && bundle.previousPrice !== bundle.price && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-medium ${
                          bundle.price < bundle.previousPrice ? 'text-[#166534]' : 'text-[#B45309]'
                        }`}
                      >
                        {bundle.price < bundle.previousPrice ? (
                          <>
                            <TrendingDown className="w-3 h-3" />
                            Was {formatNaira(bundle.previousPrice)}
                          </>
                        ) : (
                          <>
                            <TrendingUp className="w-3 h-3" />
                            Was {formatNaira(bundle.previousPrice)}
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <a
                    href={buildBundleWhatsAppUrl(bundle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.97] transition-all duration-150 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    Order
                  </a>
                </div>
              </div>
              </article>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={100}>
          <div className="mt-6 bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#142018] leading-relaxed">
              <strong className="font-semibold text-[#14532D]">How to Order:</strong>{' '}
              Pick your bundle, Click Order, We confirm on WhatsApp, You pay and we deliver. Delivery available in Lagos
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono font-semibold text-[#14532D] shrink-0 tabular-nums">
              <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="hover:underline">
                {ORDER_PHONE_PRIMARY}
              </a>
              <span className="text-[#86EFAC]" aria-hidden="true">|</span>
              <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="hover:underline">
                {ORDER_PHONE_SECONDARY}
              </a>
            </div>
          </div>
        </ScrollReveal>

        <CustomBundleBuilder marketPrices={marketPrices} />
      </section>

      {/* Categories & Weekly Offers Band */}
      <section className="bg-white border-y border-[#E4E7E2] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#142018]">
                Shop by food category
              </h2>
              <p className="text-sm text-[#526056] mt-1">
                From 50kg bags of parboiled rice to 1kg whole smoked crayfish.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'categories' })}
              className="text-sm font-medium text-[#166534] hover:text-[#14532D] whitespace-nowrap shrink-0"
            >
              All {categories.length} categories
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: cat.id })}
                className="group flex items-center justify-between gap-3 py-3.5 border-b border-[#ECEFE9] text-left hover:border-[#166534] transition-colors"
              >
                <span className="text-sm font-medium text-[#142018] group-hover:text-[#166534] transition-colors truncate">
                  {cat.name}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8A968D] group-hover:text-[#166534] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>

          {secondaryProducts.length > 0 && (
            <div className="mt-14 pt-12 border-t border-[#ECEFE9]">
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#142018]">
                    Fresh harvests & bulk picks
                  </h3>
                  <p className="text-sm text-[#526056] mt-1">
                    More freshly photographed pantry staples ready for Lagos dispatch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop' })}
                  className="text-sm font-medium text-[#EA580C] hover:underline whitespace-nowrap shrink-0"
                >
                  Shop all {products.length} items
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {secondaryProducts.map((product, idx) => (
                  <ScrollReveal key={product.id} delay={idx * 70}>
                    <ProductCard
                      product={product}
                      onOpen={(productId) => onNavigate({ page: 'product', productId })}
                      onAddToCart={onAddToCart}
                      onUpdateQty={onUpdateQty}
                      cartQty={cartQtyMap[product.id] || 0}
                      isSaved={wishlistIds.includes(product.id)}
                      onToggleSave={onToggleSave}
                    />
                  </ScrollReveal>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Featured Vendors + Customer Proof */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ScrollReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#142018] mb-3">
                Verified Lagos vendors
              </h2>
              <p className="text-sm text-[#526056] leading-relaxed mb-6">
                Every seller on {settings.brandName} undergoes verification before listing products. Multi-vendor carts automatically split into clear sub-orders per store.
              </p>
              <div className="divide-y divide-[#E4E7E2] border-y border-[#E4E7E2]">
                {sellers.slice(0, 4).map((seller) => {
                  const initials = seller.businessName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('');
                  return (
                    <button
                      key={seller.id}
                      type="button"
                      onClick={() => onNavigate({ page: 'vendor', sellerId: seller.id })}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left group transition-colors hover:bg-[#F2F4F0]/60 px-2 -mx-2 rounded-lg"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-10 h-10 rounded-lg bg-[#ECFDF3] text-[#14532D] font-display text-sm font-semibold flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                        >
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#142018] group-hover:text-[#166534] transition-colors truncate">
                            {seller.businessName}
                          </p>
                          <p className="text-xs text-[#526056] mt-0.5 truncate inline-flex items-center gap-1.5 tabular-nums">
                            <span>{seller.city}, {seller.state}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 text-[#142018] font-medium">
                              <Star className="w-3 h-3 fill-[#EA580C] text-[#EA580C]" />
                              {seller.rating.toFixed(1)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatNaira(seller.deliveryFee)}</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#166534] whitespace-nowrap shrink-0 inline-flex items-center gap-1 group-hover:gap-1.5 transition-all">
                        Visit
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#142018] mb-6">
                What Lagos shoppers say
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {TESTIMONIALS.slice(0, 2).map((item) => (
                  <blockquote
                    key={item.name}
                    className="bg-white border border-[#E4E7E2] rounded-xl p-6 flex flex-col justify-between transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]"
                  >
                    <p className="text-sm text-[#142018] leading-relaxed mb-5">
                      “{item.quote}”
                    </p>
                    <footer className="text-xs text-[#526056] pt-4 border-t border-[#F0F2EE]">
                      <span className="font-semibold text-[#142018]">{item.name}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.role}, {item.location}</span>
                    </footer>
                  </blockquote>
                ))}
              </div>

              <div className="mt-6 bg-white border border-[#E4E7E2] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ease-out hover:border-[#CFD6CB]">
                <div>
                  <p className="text-xs font-medium text-[#166534] mb-1">Prefer to order directly by phone?</p>
                  <h3 className="font-display text-lg font-semibold text-[#142018]">
                    Call our Lagos online order lines
                  </h3>
                  <p className="text-xs text-[#526056] mt-1">
                    Available Monday – Saturday for fast orders, bulk requests, and delivery inquiries.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <a
                    href={`tel:${ORDER_PHONE_PRIMARY}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-mono font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] active:scale-[0.98] transition-all tabular-nums whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {ORDER_PHONE_PRIMARY}
                  </a>
                  <a
                    href={`tel:${ORDER_PHONE_SECONDARY}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-mono font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] active:scale-[0.98] transition-all tabular-nums whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {ORDER_PHONE_SECONDARY}
                  </a>
                </div>
              </div>

              <div className="mt-6 bg-[#14532D] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 transition-all duration-300 ease-out hover:shadow-[var(--shadow-card)]">
                <div>
                  <h3 className="font-display text-xl font-semibold mb-1.5">
                    Sell foodstuff directly to Lagos homes
                  </h3>
                  <p className="text-sm text-white/80 max-w-md leading-relaxed">
                    Keep {100 - settings.commissionRate}% of every product sale with automated commission tracking and scheduled bank payouts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'seller-register' })}
                  className="px-5 py-2.5 text-sm font-semibold bg-white text-[#14532D] rounded-lg hover:bg-[#F2F4F0] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                >
                  Register as seller
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
