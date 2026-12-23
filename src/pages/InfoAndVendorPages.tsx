import React from 'react';
import { ArrowRight, MapPin, Phone, Star } from 'lucide-react';
import { ORDER_PHONE_PRIMARY, ORDER_PHONE_SECONDARY, formatNaira } from '../lib/constants.ts';
import type { AppRoute, Category, PlatformSettings, Product, SellerProfile } from '../types/marketplace.ts';
import { ProductCard } from '../components/UiPrimitives.tsx';

export function CategoriesPage({
  categories,
  products,
  onNavigate,
}: {
  categories: Category[];
  products: Product[];
  onNavigate: (route: AppRoute) => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-bold text-[#142018]">Foodstuff categories</h1>
      <p className="text-sm text-[#526056] mt-1 mb-10">
        Browse all {categories.length} Nigerian pantry categories curated for Lagos households and caterers.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat, idx) => {
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: cat.id })}
              className="group bg-white border border-[#E4E7E2] rounded-xl p-6 text-left hover:border-[#166534] hover:shadow-[var(--shadow-card)] transition-all flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#F0F2EE]">
                <span className="font-mono text-xs text-[#6B776F] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-xs text-[#166534] font-medium tabular-nums">
                  {count} {count === 1 ? 'item' : 'items'}
                </span>
              </div>
              <h2 className="font-display text-lg font-semibold text-[#142018] group-hover:text-[#166534] transition-colors mb-2">
                {cat.name}
              </h2>
              <p className="text-xs text-[#526056] leading-relaxed mb-5">{cat.description}</p>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                Browse aisle
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VendorStorePage({
  seller,
  products,
  wishlistIds = [],
  cartQtyMap = {},
  onToggleSave,
  onUpdateQty,
  onNavigate,
  onAddToCart,
}: {
  seller: SellerProfile;
  products: Product[];
  wishlistIds?: string[];
  cartQtyMap?: Record<string, number>;
  onToggleSave?: (productId: string) => void;
  onUpdateQty?: (productId: string, qty: number) => void;
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product) => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-10 mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#166534] mb-2">Verified Vendor Store</p>
            <h1 className="font-display text-3xl font-bold text-[#142018]">{seller.businessName}</h1>
            <p className="text-sm text-[#526056] mt-2 max-w-2xl leading-relaxed">
              {seller.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm shrink-0">
            <div>
              <p className="text-xs text-[#6B776F]">Location</p>
              <p className="font-medium text-[#142018] inline-flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                {seller.city}, {seller.state}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B776F]">Rating</p>
              <p className="font-medium text-[#142018] inline-flex items-center gap-1 mt-0.5 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#EA580C] text-[#EA580C]" />
                {seller.rating.toFixed(1)} ({seller.reviewCount})
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B776F]">Standard delivery</p>
              <p className="font-mono font-semibold text-[#142018] mt-0.5 tabular-nums">
                {formatNaira(seller.deliveryFee)}
              </p>
            </div>
          </div>
        </div>
        {seller.deliveryPolicy && (
          <p className="mt-6 pt-5 border-t border-[#ECEFE9] text-xs text-[#526056]">
            Delivery policy: {seller.deliveryPolicy}
          </p>
        )}
      </div>

      <h2 className="font-display text-xl font-semibold text-[#142018] mb-5 tabular-nums">
        Available products ({products.length})
      </h2>
      {products.length === 0 ? (
        <p className="text-sm text-[#526056] bg-white border border-[#E4E7E2] rounded-xl p-10 text-center">
          This store currently has no approved listings available.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isSaved={wishlistIds.includes(product.id)}
              cartQty={cartQtyMap[product.id] || 0}
              onToggleSave={onToggleSave}
              onUpdateQty={onUpdateQty}
              onOpen={(productId) => onNavigate({ page: 'product', productId })}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function InfoPage({
  slug,
  settings,
}: {
  slug: 'about' | 'contact' | 'faq' | 'terms' | 'privacy' | 'refund-policy';
  settings: PlatformSettings;
}) {
  const content: Record<typeof slug, { title: string; subtitle: string; sections: { heading: string; body: string }[] }> = {
    about: {
      title: `About ${settings.brandName}`,
      subtitle: 'Connecting Nigerian households, caterers, and offices directly with verified foodstuff vendors.',
      sections: [
        {
          heading: 'Built for everyday Nigerian kitchens',
          body: `${settings.brandName} brings together independent sellers across Lagos — from Mile 12 grains wholesalers to Edo palm oil producers — into one reliable online marketplace with transparent weights and Naira pricing.`,
        },
        {
          heading: 'Fair vendor economics',
          body: `Sellers receive ${100 - settings.commissionRate}% of every completed product sale while ${settings.brandName} retains a ${settings.commissionRate}% marketplace commission to fund platform verification, checkout security, and dispute resolution.`,
        },
      ],
    },
    contact: {
      title: 'Contact us',
      subtitle: 'Questions about an order, vendor onboarding, or bulk supply across Lagos?',
      sections: [
        {
          heading: 'Direct online order phone lines',
          body: `Call ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY} to place an order online, request bulk pricing, or speak with our Lagos dispatch team.`,
        },
        {
          heading: 'Customer & vendor support',
          body: `Email: ${settings.supportEmail} · Hours: Monday – Saturday, 8:00 AM to 6:00 PM WAT.`,
        },
        {
          heading: 'Head office',
          body: 'Ikeja, Lagos, Nigeria. For delivery-specific updates, use the order messaging panel inside your customer dashboard.',
        },
      ],
    },
    faq: {
      title: 'Frequently asked questions',
      subtitle: 'Quick answers about multi-vendor shopping, delivery, and payouts.',
      sections: [
        {
          heading: 'Can I buy from multiple sellers in one checkout?',
          body: 'Yes. Your cart combines items from any approved vendor and automatically splits the order into individual vendor sub-orders after checkout.',
        },
        {
          heading: 'How do payments work?',
          body: 'Payments are processed in Nigerian Naira via Paystack supporting debit cards and bank transfers. Orders are only marked paid once verified on the backend.',
        },
        {
          heading: 'Who handles delivery?',
          body: settings.deliveryPolicy,
        },
      ],
    },
    terms: {
      title: 'Terms and conditions',
      subtitle: 'Marketplace terms for customers, sellers, and platform transactions.',
      sections: [
        {
          heading: 'Seller obligations',
          body: 'All sellers must submit valid identification, accurate business addresses, and clean bank payout details. Listings are reviewed before publication.',
        },
        {
          heading: 'Commission structure',
          body: `Completed product sales carry a ${settings.commissionRate}% marketplace commission calculated per vendor sub-order. Refunded or disputed transactions are excluded from seller payouts.`,
        },
      ],
    },
    privacy: {
      title: 'Privacy policy',
      subtitle: 'How customer and vendor data is protected across FoodMarket.',
      sections: [
        {
          heading: 'Private account isolation',
          body: 'Customer addresses, phone numbers, and order records are restricted strictly to the account owner and authorized marketplace administrators. Vendor payout bank details and KYC documents are stored in an isolated private record.',
        },
        {
          heading: 'Payment security',
          body: 'Secret payment credentials are never stored in browser code or client bundles. Payment verification and webhook checks happen strictly on the backend server.',
        },
      ],
    },
    'refund-policy': {
      title: 'Refund policy',
      subtitle: 'Fair dispute resolution for damaged, short-weight, or undelivered foodstuff.',
      sections: [
        {
          heading: 'Eligibility',
          body: 'Report spoiled perishables, wrong measurements, or missing items within 12 hours of delivery using the refund request option in your order history.',
        },
        {
          heading: 'Resolution timeline',
          body: 'Approved refunds are reviewed by the administrator team, excluded from vendor settlement payouts, and logged transparently inside the transaction ledger.',
        },
      ],
    },
  };

  const doc = content[slug];
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-3xl font-bold text-[#142018] mb-2">{doc.title}</h1>
      <p className="text-sm text-[#526056] mb-10">{doc.subtitle}</p>
      <div className="space-y-6 bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-10">
        {slug === 'contact' && (
          <div className="pb-6 border-b border-[#ECEFE9] flex flex-wrap gap-3">
            <a
              href={`tel:${ORDER_PHONE_PRIMARY}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-mono font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors tabular-nums"
            >
              <Phone className="w-4 h-4" />
              Call {ORDER_PHONE_PRIMARY}
            </a>
            <a
              href={`tel:${ORDER_PHONE_SECONDARY}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-mono font-semibold text-[#14532D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] transition-colors tabular-nums"
            >
              <Phone className="w-4 h-4" />
              Call {ORDER_PHONE_SECONDARY}
            </a>
          </div>
        )}
        {doc.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 className="font-display text-lg font-semibold text-[#142018] mb-2">{sec.heading}</h2>
            <p className="text-sm text-[#3F4D43] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
