import React from 'react';
import { ArrowRight, MapPin, Star } from 'lucide-react';
import { formatNaira } from '../lib/constants.ts';
import type { AppRoute, Category, PlatformSettings, Product, SellerProfile } from '../types/marketplace.ts';
import { ProductCard, SafeImage } from '../components/UiPrimitives.tsx';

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
        {categories.map((cat) => {
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: cat.id })}
              className="group bg-white border border-[#E4E7E2] rounded-xl overflow-hidden text-left hover:border-[#CFD6CB] transition-colors flex flex-col"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#F1F3EF]">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  fallbackTitle={cat.name}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2 className="font-display text-lg font-semibold text-[#142018] group-hover:text-[#166534]">
                    {cat.name}
                  </h2>
                  <span className="text-xs text-[#6B776F] tabular-nums">{count} items</span>
                </div>
                <p className="text-xs text-[#526056] leading-relaxed mb-4">{cat.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                  Browse category
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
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
  onNavigate,
  onAddToCart,
}: {
  seller: SellerProfile;
  products: Product[];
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
          heading: 'Customer & vendor support',
          body: `Email: ${settings.supportEmail} · Phone: ${settings.supportPhone} · Hours: Monday – Saturday, 8:00 AM to 6:00 PM WAT.`,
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
