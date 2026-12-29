import React, { useMemo } from 'react';
import {
  ArrowRight,
  Calendar,
  Leaf,
  MessageCircle,
  Package,
  Phone,
  Play,
  ShieldCheck,
  Smile,
  Star,
  TrendingDown,
  TrendingUp,
  Truck,
} from 'lucide-react';
import {
  IMAGES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  PANTRY_BUNDLES,
  TESTIMONIALS,
  WHATSAPP_CHANNEL_URL,
  buildBundleWhatsAppUrl,
  formatDate,
  formatNaira,
} from '../lib/constants.ts';
import type { AppRoute, Category, MarketPriceItem, PlatformSettings, Product, SellerProfile } from '../types/marketplace.ts';
import { ProductCard, SafeImage } from '../components/UiPrimitives.tsx';
import { ScrollReveal } from '../components/ScrollReveal.tsx';
import { CustomBundleBuilder } from '../components/CustomBundleBuilder.tsx';
import { LagosDeliveryChecker } from '../components/LagosDeliveryChecker.tsx';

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
      {/* Hero — Warm editorial layout inspired by fresh natural market storefronts */}
      <section className="relative overflow-x-clip bg-gradient-to-br from-[#FCFDFA] via-[#F6F9EF] to-[#EBF3DF] border-b border-[#E4E9DC]">
        {/* Soft botanical glow behind the food photography */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-6rem] w-[34rem] h-[34rem] rounded-full bg-[#DCEBC8]/55 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 left-[-8rem] w-[24rem] h-[24rem] rounded-full bg-[#E8F3D9]/65 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 lg:pt-14 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy & Signature Pill Actions */}
            <div className="lg:col-span-6 flex flex-col items-start">
              <span
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E9F3DF] border border-[#D4E6C3] text-xs font-medium text-[#166534] mb-5 animate-fm-rise-in"
                style={{ animationDelay: '0ms' }}
              >
                <Leaf className="w-3.5 h-3.5 shrink-0" />
                Fresh from Lagos Markets
              </span>

              <h1
                className="font-editorial text-[clamp(2.25rem,4.1vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.025em] text-[#142018] mb-5 animate-fm-rise-in"
                style={{ animationDelay: '70ms' }}
              >
                Authentic Nigerian{' '}
                <span className="text-[#16803C]">Foodstuff</span>, Delivered to You
              </h1>

              <p
                className="text-[15px] sm:text-base text-[#526056] leading-relaxed max-w-lg mb-8 animate-fm-rise-in"
                style={{ animationDelay: '140ms' }}
              >
                Skip the market stress. Shop Ofada rice, Ijebu garri, honey beans, palm oil, crayfish, and fresh tubers from verified Lagos vendors—all in one checkout.
              </p>

              <div
                className="flex flex-wrap items-center gap-3.5 mb-7 animate-fm-rise-in"
                style={{ animationDelay: '210ms' }}
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop' })}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#166534] rounded-full hover:bg-[#14532D] active:scale-[0.98] transition-all shadow-[0_10px_24px_-12px_rgba(22,101,52,0.75)]"
                >
                  Shop Now
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#bundles"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#142018] bg-[#FBC53B] rounded-full hover:bg-[#F3B71F] active:scale-[0.98] transition-all shadow-[0_10px_24px_-12px_rgba(217,155,14,0.65)]"
                >
                  Explore Bundles
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <div
                className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#526056] animate-fm-rise-in"
                style={{ animationDelay: '260ms' }}
              >
                {onOpenWelcomeVideo && (
                  <button
                    type="button"
                    onClick={onOpenWelcomeVideo}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#166534] hover:text-[#14532D] transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Watch welcome video
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', filter: 'offers' })}
                  className="hover:text-[#166534] underline underline-offset-4 decoration-[#CBD5BE] hover:decoration-[#166534] transition-colors"
                >
                  Weekly offers
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'seller-register' })}
                  className="text-[#92400E] font-medium hover:underline underline-offset-4"
                >
                  Open a vendor store
                </button>
              </div>
            </div>

            {/* Right Composition — Sunlit Nigerian Foodstuff + Floating Trust Cards */}
            <div className="lg:col-span-6 relative">
              <div
                className="relative mx-auto max-w-xl lg:max-w-none animate-fm-scale-in"
                style={{ animationDelay: '120ms' }}
              >
                <div className="aspect-[16/11] sm:aspect-[16/10] lg:aspect-[5/4] rounded-[28px] overflow-hidden bg-[#ECEFE9] shadow-[0_24px_60px_-24px_rgba(20,45,28,0.28)] ring-4 ring-white/80">
                  <SafeImage
                    src={IMAGES.hero}
                    alt="Fresh Nigerian foodstuff staples including Ofada rice, palm oil, honey beans, garri, yams, and scotch bonnet peppers"
                    fallbackTitle="Fresh Nigerian Foodstuff"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Floating Card 1 — Top Left */}
                <div className="hidden sm:flex items-center gap-3 bg-white/95 backdrop-blur-md border border-[#E6ECE1] rounded-2xl px-4 py-3 shadow-[0_14px_34px_-16px_rgba(20,45,28,0.22)] absolute -top-5 -left-3 xl:-left-8 max-w-[215px]">
                  <span className="w-9 h-9 rounded-full bg-[#E8F5DF] text-[#166534] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#142018] leading-tight">100% Authentic</p>
                    <p className="text-[11px] text-[#526056] leading-tight mt-0.5">Clean & accurately weighed</p>
                  </div>
                </div>

                {/* Floating Card 2 — Bottom Left */}
                <div className="hidden sm:flex items-center gap-3 bg-white/95 backdrop-blur-md border border-[#E6ECE1] rounded-2xl px-4 py-3 shadow-[0_14px_34px_-16px_rgba(20,45,28,0.22)] absolute -bottom-4 left-3 xl:-left-10 max-w-[220px]">
                  <span className="w-9 h-9 rounded-full bg-[#FEF4D6] text-[#B45309] flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#142018] leading-tight">Fast Lagos Delivery</p>
                    <p className="text-[11px] text-[#526056] leading-tight mt-0.5">Same-day & next-day dispatch</p>
                  </div>
                </div>

                {/* Floating Card 3 — Middle Right */}
                <div className="hidden sm:flex flex-col gap-2 bg-white/95 backdrop-blur-md border border-[#E6ECE1] rounded-2xl px-4 py-3 shadow-[0_14px_34px_-16px_rgba(20,45,28,0.22)] absolute top-1/2 -translate-y-1/2 -right-3 xl:-right-6 min-w-[148px]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-[#FEF4D6] text-[#D97706] flex items-center justify-center shrink-0">
                      <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#142018] leading-none tabular-nums">4.9/5</p>
                      <p className="text-[11px] text-[#526056] mt-1 leading-none">Lagos Buyers</p>
                    </div>
                  </div>
                  <div className="flex items-center -space-x-2 pt-0.5">
                    {['AA', 'CO', 'FB'].map((initials, i) => (
                      <span
                        key={initials}
                        className={`w-6 h-6 rounded-full ring-2 ring-white text-[9px] font-bold text-white flex items-center justify-center ${
                          i === 0 ? 'bg-[#166534]' : i === 1 ? 'bg-[#B45309]' : 'bg-[#854D0E]'
                        }`}
                      >
                        {initials}
                      </span>
                    ))}
                    <span className="w-6 h-6 rounded-full ring-2 ring-white bg-[#14532D] text-[10px] font-bold text-white flex items-center justify-center">
                      +
                    </span>
                  </div>
                </div>
              </div>

              {/* Compact Mobile Trust Row */}
              <div className="grid grid-cols-3 gap-2 mt-4 sm:hidden">
                <div className="bg-white/95 border border-[#E6ECE1] rounded-xl p-2.5 text-center">
                  <ShieldCheck className="w-4 h-4 text-[#166534] mx-auto mb-1" />
                  <p className="text-[11px] font-semibold text-[#142018] leading-tight">100% Authentic</p>
                </div>
                <div className="bg-white/95 border border-[#E6ECE1] rounded-xl p-2.5 text-center">
                  <Truck className="w-4 h-4 text-[#B45309] mx-auto mb-1" />
                  <p className="text-[11px] font-semibold text-[#142018] leading-tight">Fast Delivery</p>
                </div>
                <div className="bg-white/95 border border-[#E6ECE1] rounded-xl p-2.5 text-center">
                  <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B] mx-auto mb-1" />
                  <p className="text-[11px] font-semibold text-[#142018] leading-tight">4.9/5 Rated</p>
                </div>
              </div>
            </div>
          </div>

          {/* Floating White 4-Column Feature Bar */}
          <ScrollReveal delay={80}>
            <div className="mt-12 lg:mt-14 bg-white rounded-2xl border border-[#E6EBE1] shadow-[0_14px_40px_-20px_rgba(20,45,28,0.14)] px-5 py-5 sm:px-7 sm:py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-full bg-[#EDF6E7] text-[#166534] flex items-center justify-center shrink-0">
                  <Leaf className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142018] tabular-nums">
                    {categories.length} Food Categories
                  </p>
                  <p className="text-xs text-[#526056] mt-0.5">Everyday Nigerian staples</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-full bg-[#EDF6E7] text-[#166534] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142018]">Secure Payments</p>
                  <p className="text-xs text-[#526056] mt-0.5">Bank transfer & Paystack</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-full bg-[#EDF6E7] text-[#166534] flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142018] tabular-nums">
                    Free over {formatNaira(settings.freeDeliveryThreshold)}
                  </p>
                  <p className="text-xs text-[#526056] mt-0.5">Lagos Mainland, Island & Lekki</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-full bg-[#EDF6E7] text-[#166534] flex items-center justify-center shrink-0">
                  <Smile className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#142018] tabular-nums">
                    {sellers.length} Verified Vendors
                  </p>
                  <p className="text-xs text-[#526056] mt-0.5">Reviewed before selling</p>
                </div>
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
                Measured in standard Derica and Paint portions. Pick a pack and tap Order to confirm on WhatsApp.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs font-medium text-[#166534] inline-flex items-center gap-1.5 whitespace-nowrap">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                Market-day deliveries: Wed &amp; Sat
              </p>
              <p className="text-[11px] text-[#6B776F] mt-0.5">
                {latestMarketDate
                  ? `Prices updated ${latestMarketDate} · Daily dispatch before 12 noon`
                  : 'Order before 12 noon for same-day Lagos dispatch'}
              </p>
            </div>
          </div>
        </ScrollReveal>

        {/* Featured Low-Risk First-Time Starter Basket */}
        <ScrollReveal delay={40}>
          <div className="mb-8 bg-gradient-to-br from-[#14532D] to-[#166534] text-white rounded-2xl overflow-hidden shadow-[0_18px_40px_-20px_rgba(20,83,45,0.45)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[200px] lg:min-h-0">
              <SafeImage
                src={IMAGES.hero}
                alt="Starter Nigerian foodstuff basket with rice, beans, palm oil, garri, and crayfish"
                fallbackTitle="Try-Us Starter Basket"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#BBF7D0] mb-2">
                  New to {settings.brandName}? Start small
                </p>
                <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
                  <h3 className="font-display text-2xl sm:text-[1.7rem] font-semibold leading-tight text-white">
                    Try-Us Starter Basket
                  </h3>
                  <span className="font-mono text-2xl font-bold text-[#FDE68A] tabular-nums">
                    {formatNaira(20000)}
                  </span>
                </div>
                <p className="text-sm text-white/85 leading-relaxed mb-4 max-w-xl">
                  Test our quality, weighing accuracy, and delivery speed before your bigger monthly restock. Packed fresh for our next Wednesday or Saturday market-day run (or same-day before noon).
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs text-white/95">
                  <p>· Rice <span className="text-[#BBF7D0]">1 Paint</span></p>
                  <p>· Honey Beans <span className="text-[#BBF7D0]">2 Derica</span></p>
                  <p>· Crispy Garri <span className="text-[#BBF7D0]">½ Paint</span></p>
                  <p>· Red Palm Oil <span className="text-[#BBF7D0]">1 Litre</span></p>
                  <p>· Smoked Crayfish <span className="text-[#BBF7D0]">2 Derica</span></p>
                  <p>· Seasoning <span className="text-[#BBF7D0]">1 Pack</span></p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={buildBundleWhatsAppUrl({
                    id: 'bundle-starter-try-us',
                    title: 'Try-Us Starter Basket',
                    price: 20000,
                    items: [
                      { name: 'Rice', measure: '1 Paint' },
                      { name: 'Honey Beans', measure: '2 Derica' },
                      { name: 'Crispy Garri', measure: '½ Paint' },
                      { name: 'Red Palm Oil', measure: '1 Litre' },
                      { name: 'Smoked Crayfish', measure: '2 Derica' },
                      { name: 'Seasoning', measure: '1 Pack' },
                    ],
                    productIds: [],
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#14532D] bg-[#FDE68A] rounded-lg hover:bg-[#FCD34D] active:scale-[0.98] transition-all"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  Order Starter Basket
                </a>
                <span className="text-xs text-white/80">
                  Use code <strong className="font-mono text-white">WELCOME5</strong> at web checkout
                </span>
              </div>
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
              Pick a bundle, tap Order to confirm on WhatsApp, pay via bank transfer, and we deliver across Lagos (daily before 12 noon · fresh batch market days every <strong>Wed &amp; Sat</strong>).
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

        <ScrollReveal delay={80}>
          <div className="mt-12">
            <LagosDeliveryChecker settings={settings} onNavigate={onNavigate} />
          </div>
        </ScrollReveal>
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
                    More everyday pantry staples ready for Lagos dispatch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop' })}
                  className="text-sm font-medium text-[#166534] hover:underline whitespace-nowrap shrink-0"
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
                {sellers.map((seller) => {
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
                      className="w-full py-3.5 flex items-center justify-between gap-4 text-left group transition-colors hover:bg-[#F2F4F0]/60 px-2 -mx-2 rounded-lg"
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
                              <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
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
                    Available Monday – Saturday, 8:00 AM – 6:00 PM for fast orders, bulk requests, and delivery inquiries.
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

              <div className="mt-6 bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ease-out hover:border-[#86EFAC]">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-lg bg-[#166534] text-white flex items-center justify-center shrink-0"
                  >
                    <MessageCircle className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#166534] mb-0.5">Daily deals &amp; price alerts</p>
                    <h3 className="font-display text-lg font-semibold text-[#142018]">
                      Follow the {settings.brandName} WhatsApp Channel
                    </h3>
                    <p className="text-xs text-[#526056] mt-1 leading-relaxed">
                      Join our community for daily Lagos market price updates, fresh stock alerts, and exclusive bundle offers.
                    </p>
                  </div>
                </div>
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  Join channel
                </a>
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
