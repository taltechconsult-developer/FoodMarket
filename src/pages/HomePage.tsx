import React, { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { IMAGES, TESTIMONIALS, formatNaira } from '../lib/constants.ts';
import type { AppRoute, Category, PlatformSettings, Product, SellerProfile } from '../types/marketplace.ts';
import { ProductCard, SafeImage } from '../components/UiPrimitives.tsx';

interface HomePageProps {
  settings: PlatformSettings;
  categories: Category[];
  products: Product[];
  sellers: SellerProfile[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product) => void;
}

export function HomePage({
  settings,
  categories,
  products,
  sellers,
  onNavigate,
  onAddToCart,
}: HomePageProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'shop', search: searchTerm.trim() || undefined });
  };

  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const displayFeatured = featuredProducts.length >= 3 ? featuredProducts : products.slice(0, 6);
  const specialOffers = products.filter((p) => p.isSpecialOffer || (p.compareAtPrice && p.compareAtPrice > p.price)).slice(0, 3);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 3);

  return (
    <div>
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#166534] mb-4">
              Lagos Multi-Vendor Foodstuff Marketplace
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#142018] mb-5">
              Authentic Nigerian foodstuff, delivered cleanly from trusted sellers.
            </h1>
            <p className="text-base text-[#526056] leading-relaxed max-w-xl mb-8">
              Buy Ofada rice, Ijebu garri, honey beans, red palm oil, smoked crayfish, and fresh tubers from multiple verified Lagos vendors in a single checkout.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl mb-6">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B776F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Ofada rice, palm oil, crayfish..."
                  className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-[#D4DAD0] rounded-lg text-[#142018] placeholder:text-[#7B877E] focus:outline-none focus:border-[#166534]"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0"
              >
                Browse market
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#526056]">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: 'rice-grains' })}
                className="hover:text-[#166534] underline underline-offset-4 decoration-[#D4DAD0]"
              >
                Rice & grains
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: 'garri-cassava' })}
                className="hover:text-[#166534] underline underline-offset-4 decoration-[#D4DAD0]"
              >
                Garri Ijebu
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: 'oils' })}
                className="hover:text-[#166534] underline underline-offset-4 decoration-[#D4DAD0]"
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
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden bg-[#ECEFE9]">
              <SafeImage
                src={IMAGES.hero}
                alt="Fresh Nigerian foodstuff staples including Ofada rice, palm oil, brown beans, yams, and scotch bonnet peppers"
                fallbackTitle="Fresh Nigerian Foodstuff"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Clean 4-column marketplace strip below hero */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#E4E7E2] pt-8">
          <div>
            <p className="font-display text-lg font-semibold text-[#142018] tabular-nums">12 Categories</p>
            <p className="text-xs text-[#526056] mt-0.5">Everyday Nigerian pantry staples</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#142018] tabular-nums">
              {sellers.length} Verified Vendors
            </p>
            <p className="text-xs text-[#526056] mt-0.5">Reviewed before selling publicly</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#142018] tabular-nums">
              Free over {formatNaira(settings.freeDeliveryThreshold)}
            </p>
            <p className="text-xs text-[#526056] mt-0.5">Direct Lagos vendor dispatch</p>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#142018]">Paystack Protected</p>
            <p className="text-xs text-[#526056] mt-0.5">Card and bank transfer checkout</p>
          </div>
        </div>
      </section>

      {/* Featured Staples Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4E7E2]">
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
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#166534] hover:text-[#14532D] whitespace-nowrap shrink-0"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayFeatured.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpen={(productId) => onNavigate({ page: 'product', productId })}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      {/* Categories & Offers Editorial Band */}
      <section className="bg-white border-y border-[#E4E7E2] py-14">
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
              All 12 categories
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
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
                <ArrowRight className="w-3.5 h-3.5 text-[#8A968D] group-hover:text-[#166534] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>

          {(specialOffers.length > 0 || newArrivals.length > 0) && (
            <div className="mt-14 pt-12 border-t border-[#ECEFE9]">
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#142018]">
                    Weekly market offers
                  </h3>
                  <p className="text-sm text-[#526056] mt-1">
                    Discounted household bundles and freshly restocked harvests.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', filter: 'offers' })}
                  className="text-sm font-medium text-[#EA580C] hover:underline whitespace-nowrap shrink-0"
                >
                  See all offers
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {(specialOffers.length > 0 ? specialOffers : newArrivals).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpen={(productId) => onNavigate({ page: 'product', productId })}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Featured Vendors + Customer Proof */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#142018] mb-3">
              Verified Lagos vendors
            </h2>
            <p className="text-sm text-[#526056] leading-relaxed mb-6">
              Every seller on {settings.brandName} undergoes verification before listing products. Multi-vendor carts automatically split into clear sub-orders per store.
            </p>
            <div className="divide-y divide-[#E4E7E2] border-y border-[#E4E7E2]">
              {sellers.slice(0, 4).map((seller) => (
                <button
                  key={seller.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'vendor', sellerId: seller.id })}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#142018] group-hover:text-[#166534] transition-colors truncate">
                      {seller.businessName}
                    </p>
                    <p className="text-xs text-[#526056] mt-0.5 truncate">
                      {seller.city}, {seller.state} · Delivery {formatNaira(seller.deliveryFee)}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#166534] whitespace-nowrap shrink-0">
                    Visit store
                  </span>
                </button>
              ))}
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
                  className="bg-white border border-[#E4E7E2] rounded-xl p-6 flex flex-col justify-between"
                >
                  <p className="text-sm text-[#142018] leading-relaxed mb-5">
                    “{item.quote}”
                  </p>
                  <footer className="text-xs text-[#526056]">
                    <span className="font-semibold text-[#142018]">{item.name}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{item.role}, {item.location}</span>
                  </footer>
                </blockquote>
              ))}
            </div>

            <div className="mt-6 bg-[#14532D] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div>
                <h3 className="font-display text-xl font-semibold mb-1.5">
                  Sell foodstuff directly to Lagos homes
                </h3>
                <p className="text-sm text-white/80 max-w-md">
                  Keep {100 - settings.commissionRate}% of every product sale with automated commission tracking and scheduled bank payouts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'seller-register' })}
                className="px-5 py-2.5 text-sm font-medium bg-white text-[#14532D] rounded-lg hover:bg-[#F2F4F0] transition-colors whitespace-nowrap shrink-0"
              >
                Register as seller
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
