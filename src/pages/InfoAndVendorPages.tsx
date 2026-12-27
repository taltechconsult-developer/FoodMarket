import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
  Star,
  Truck,
  Users,
} from 'lucide-react';
import {
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_CHANNEL_URL,
  WHATSAPP_ORDER_NUMBER,
  formatNaira,
} from '../lib/constants.ts';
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
                <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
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

type InfoSlug = 'about' | 'contact' | 'faq' | 'terms' | 'privacy' | 'refund-policy';

const INFO_NAV_ITEMS: { slug: InfoSlug; label: string }[] = [
  { slug: 'about', label: 'About us' },
  { slug: 'contact', label: 'Contact us' },
  { slug: 'faq', label: 'FAQ' },
  { slug: 'terms', label: 'Terms & conditions' },
  { slug: 'privacy', label: 'Privacy policy' },
  { slug: 'refund-policy', label: 'Refund policy' },
];

interface StructuredSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export function InfoPage({
  slug,
  settings,
  onNavigate,
}: {
  slug: InfoSlug;
  settings: PlatformSettings;
  onNavigate?: (route: AppRoute) => void;
}) {
  const [openFaqId, setOpenFaqId] = useState<string>('faq-0-0');

  const brand = settings.brandName;
  const vendorShare = 100 - settings.commissionRate;
  const freeDelivery = formatNaira(settings.freeDeliveryThreshold);
  const whatsappUrl = `https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(
    `Hello ${brand}, I would like to make an inquiry about an order or foodstuff supply.`,
  )}`;

  const faqGroups: {
    groupTitle: string;
    items: { q: string; a: string }[];
  }[] = [
    {
      groupTitle: 'Orders, Bundles & Measurements',
      items: [
        {
          q: 'Can I buy from multiple sellers in one checkout?',
          a: 'Yes. Your cart lets you combine staples from any approved vendor in a single checkout. Once your order is placed, our system automatically splits it into separate vendor sub-orders so each seller prepares and dispatches their items quickly without delays.',
        },
        {
          q: 'How do your ready-made food bundles work?',
          a: `We offer 8 curated foodstuff bundles measured strictly in standard Nigerian Derica and Paint rubber portions — from the Bachelor Bundle (₦7,500) to the Big Family Bundle (₦45,000). Simply pick your bundle on the home page, tap Order to open WhatsApp with your order pre-filled, confirm availability and delivery fee with our team, make payment, and receive your doorstep delivery in Lagos.`,
        },
        {
          q: 'Can I order directly by phone if I prefer not to check out online?',
          a: `Absolutely. Call ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY} (Monday to Saturday, 8:00 AM – 6:00 PM WAT) to place an order, check current stock, or request bulk pricing for homes, restaurants, offices, or events.`,
        },
        {
          q: 'How can I be sure I am getting accurate weights and measures?',
          a: 'Every product listing states its exact selling unit (Derica, Paint rubber, litre, kilogram, or full bag) along with a full description of what is inside. Vendors who repeatedly receive verified short-weight reports face immediate suspension and removal from the marketplace.',
        },
      ],
    },
    {
      groupTitle: 'Payments & Discounts',
      items: [
        {
          q: 'What payment methods are accepted?',
          a: 'Online checkout supports Direct Bank Transfer (confirmed on WhatsApp or phone before dispatch) as well as Nigerian Naira (₦) card and transfer payments via Paystack when enabled. Payments are verified before orders are dispatched — protecting both buyers and vendors.',
        },
        {
          q: 'Are there promo codes or free delivery offers?',
          a: `Yes. Orders above ${freeDelivery} qualify for free Lagos delivery where applicable. First-time shoppers can apply WELCOME5 at checkout, and qualifying orders can also check active codes like LAGOS2000 right inside the cart summary.`,
        },
        {
          q: 'Is my account safe if I sign in with email and password instead of Google?',
          a: 'Yes. We support both Google sign-in and standard email & password accounts protected by Firebase Authentication. New email accounts confirm a one-time verification link before placing orders, saving addresses, or applying to sell.',
        },
      ],
    },
    {
      groupTitle: 'Delivery Across Lagos',
      items: [
        {
          q: 'Which areas do you deliver to and how long does delivery take?',
          a: `${settings.deliveryPolicy} Most Lagos Mainland and Island deliveries arrive within 24 to 48 hours of payment confirmation, depending on your zone and order volume.`,
        },
        {
          q: 'What is the 4-digit delivery PIN used for?',
          a: 'To protect high-value foodstuff deliveries, paid orders include a unique 4-digit delivery PIN inside your customer dashboard. Share the PIN with the dispatch rider only after you have inspected and confirmed your items at the door.',
        },
        {
          q: 'Can I track my order after checkout?',
          a: 'Yes. Sign in and open your customer dashboard to follow each vendor sub-order status, view your delivery PIN, reorder past staples in one click, or message the dispatch team directly.',
        },
      ],
    },
    {
      groupTitle: 'Refunds & Selling on FoodMarkets',
      items: [
        {
          q: 'What if an item arrives damaged, spoiled, or short in weight?',
          a: `Report any issue within 12 hours of delivery using the refund request option in your order history, or call ${ORDER_PHONE_PRIMARY} / ${ORDER_PHONE_SECONDARY}. Attaching clear photos helps our review team resolve claims faster.`,
        },
        {
          q: `How do I become a vendor on ${brand}?`,
          a: `Create an account, visit "Become a seller," and submit your store details, physical market or warehouse address, valid ID reference, and Nigerian bank account (NUBAN). Once verified and approved by our admin team, you keep ${vendorShare}% of every completed product sale while ${brand} retains a ${settings.commissionRate}% marketplace commission.`,
        },
      ],
    },
  ];

  const policyDocs: Record<
    'terms' | 'privacy' | 'refund-policy',
    {
      eyebrow: string;
      title: string;
      subtitle: string;
      updated: string;
      summaryBox?: { title: string; body: string };
      sections: StructuredSection[];
    }
  > = {
    terms: {
      eyebrow: 'Legal Agreement',
      title: 'Terms and conditions',
      subtitle: `Clear rules that keep shopping, selling, and delivery fair, transparent, and trustworthy across ${brand}.`,
      updated: 'December 2026',
      summaryBox: {
        title: 'In plain English',
        body: `${brand} connects shoppers in Lagos with verified independent foodstuff sellers. Prices are displayed in Nigerian Naira (₦), measurements are stated upfront, completed vendor sales carry a ${settings.commissionRate}% marketplace commission, and buyers are protected by a 12-hour post-delivery dispute window.`,
      },
      sections: [
        {
          heading: '1. Acceptance of these terms',
          paragraphs: [
            `By browsing, creating an account, placing an order (online, by phone, or via WhatsApp), or registering as a vendor on ${brand}, you agree to be bound by these Terms and Conditions and our accompanying Privacy and Refund Policies.`,
            'If you do not agree with any part of these terms, please refrain from using the marketplace.',
          ],
        },
        {
          heading: '2. Our role as a multi-vendor marketplace',
          paragraphs: [
            `${brand} operates an online marketplace connecting households, caterers, restaurants, and businesses with vetted third-party Nigerian foodstuff vendors, alongside our curated Lagos bundle fulfillment desk.`,
            'While we review vendor identities, listings, and quality standards prior to publication, individual marketplace sellers remain responsible for accurately packing, weighing, and fulfilling their approved inventory.',
          ],
        },
        {
          heading: '3. Accounts and security',
          paragraphs: [
            'You are responsible for maintaining the confidentiality of your sign-in credentials (whether email & password or Google sign-in) and for all activity conducted under your account.',
            'New email accounts must verify their email address before saving addresses, placing online orders, submitting reviews, or applying as a vendor. Please notify us immediately if you suspect unauthorized access.',
          ],
        },
        {
          heading: '4. Product descriptions, measurements, and pricing',
          bullets: [
            'All prices are listed in Nigerian Naira (₦) and are subject to market supply updates prior to checkout confirmation.',
            'Foodstuff staples and bundles specify clear units — including Derica, Paint rubber, litre (L), kilogram (kg), tin, pack, or full bag — so buyers know exactly what they are ordering before payment.',
            'Promotional codes and free-delivery thresholds apply strictly as stated at checkout and cannot be combined unless explicitly permitted.',
            'Bulk, event, or custom WhatsApp bundle orders are confirmed for price and stock availability before payment is requested.',
          ],
        },
        {
          heading: '5. Orders, payment verification, and delivery',
          bullets: [
            'Orders can be paid via Direct Bank Transfer (confirmed by our order desk on WhatsApp or phone before dispatch) or via Paystack in Nigerian Naira (₦) where online card checkout is enabled.',
            'Multi-vendor carts are automatically split into separate sub-orders, one per seller, each tracked independently in your dashboard.',
            'Customers must provide an accurate Lagos delivery address, active phone number, and any estate or gate instructions to avoid failed dispatch attempts.',
            'Where a 4-digit delivery PIN is issued, please share it with the dispatch rider only upon receiving and checking your order.',
          ],
        },
        {
          heading: '6. Vendor obligations and marketplace commission',
          bullets: [
            'Every vendor must submit truthful business details, a verifiable Lagos shop or warehouse address, valid identification reference, and a matching Nigerian bank account (NUBAN).',
            'Vendors may only list genuine, wholesome, properly stored foodstuff that complies with Nigerian food safety standards.',
            `Completed product sales carry a ${settings.commissionRate}% marketplace commission calculated per vendor sub-order. Sellers receive ${vendorShare}% of eligible product revenue.`,
            'Refunded, cancelled, fraudulent, or unresolved disputed transactions are excluded from vendor settlement payouts.',
          ],
        },
        {
          heading: '7. Cancellations, disputes, and prohibited conduct',
          paragraphs: [
            'Users must not submit fraudulent orders, fake reviews, misleading product claims, abusive messages, or attempt to interfere with marketplace security, pricing, or other user accounts.',
            `We reserve the right to suspend or permanently remove accounts or vendor storefronts that violate these rules, repeatedly deliver short-weight goods, or fail to fulfill paid orders. Refund eligibility and timelines are governed by our Refund Policy.`,
          ],
        },
        {
          heading: '8. Liability, updates, and contact',
          paragraphs: [
            `To the fullest extent permitted under the laws of the Federal Republic of Nigeria, ${brand} is not liable for indirect losses, market price fluctuations outside confirmed orders, or delays caused by severe traffic, weather, force majeure, or incorrect buyer contact information.`,
            `We may update these terms periodically as our marketplace grows. Questions regarding these terms can be sent to ${settings.supportEmail} or discussed on ${ORDER_PHONE_PRIMARY} / ${ORDER_PHONE_SECONDARY}.`,
          ],
        },
      ],
    },
    privacy: {
      eyebrow: 'Data Protection & Trust',
      title: 'Privacy policy',
      subtitle: `How ${brand} collects, uses, safeguards, and respects your personal and business information.`,
      updated: 'December 2026',
      summaryBox: {
        title: 'Our privacy promise',
        body: 'We collect only the information needed to fulfill your foodstuff orders, keep accounts secure, and verify trusted vendors. We never sell your personal data to marketers, and private payout or card secrets are never exposed in your browser.',
      },
      sections: [
        {
          heading: '1. Information we collect',
          bullets: [
            'Account information: full name, email address, phone number, and authentication method (Google sign-in or verified email & password).',
            'Delivery information: saved street addresses, Lagos city/area, gate or estate directions, and recipient contact details.',
            'Order & communication records: items or bundles ordered, sub-order tracking status, delivery PIN, promo usage, support inquiries, and verified product reviews.',
            'Vendor onboarding details (sellers only): business name, shop/warehouse address, identity verification reference, and Nigerian bank account (NUBAN) payout information.',
          ],
        },
        {
          heading: '2. How we use your information',
          bullets: [
            'To process, split, verify, and deliver your multi-vendor orders and WhatsApp bundle requests.',
            'To contact you regarding stock availability, dispatch timing, delivery confirmation, or refund resolutions.',
            'To verify vendor authenticity, calculate accurate settlements, and prevent fraud or unauthorized access.',
            'To improve product curation, catalog descriptions, and customer support responsiveness.',
          ],
        },
        {
          heading: '3. Strict account and vendor data isolation',
          paragraphs: [
            'Access to account data is enforced at the database layer. Customers can view and manage only their own profiles, saved addresses, and order records.',
            'Vendor bank account numbers and identity verification documents are stored inside an isolated private record accessible strictly to that vendor account and authorized marketplace administrators.',
          ],
        },
        {
          heading: '4. Payment security',
          paragraphs: [
            'Direct Bank Transfer details are confirmed privately by our order desk, and online card payments are handled through Paystack’s encrypted payment gateway. We do not store raw card numbers or CVVs on our servers.',
            'All private payment credentials remain strictly on our backend server and are never bundled into browser code or shared publicly.',
          ],
        },
        {
          heading: '5. When information is shared',
          paragraphs: [
            'We share only the minimum details necessary to complete your order — for example, providing your recipient name, phone number, and Lagos delivery address to the assigned vendor or dispatch rider.',
            'We may also disclose information when legally required under applicable Nigerian law (including the Nigeria Data Protection Act) or to investigate suspected fraud and protect user safety.',
          ],
        },
        {
          heading: '6. Cookies and local browser storage',
          paragraphs: [
            'We use lightweight browser storage solely to remember helpful shopping conveniences such as items in your cart, your saved pantry wishlist, and dismissed announcement banners. You can clear these at any time through your browser settings.',
          ],
        },
        {
          heading: '7. Data retention and your rights',
          bullets: [
            'You may update your profile details and saved delivery addresses anytime from your customer dashboard.',
            'You may request access to, correction of, or deletion of your personal account information (subject to statutory accounting and transaction record-keeping requirements).',
            `To exercise your privacy rights or ask a question about your data, contact ${settings.supportEmail} or call ${ORDER_PHONE_PRIMARY}.`,
          ],
        },
        {
          heading: '8. Policy updates',
          paragraphs: [
            'We may revise this Privacy Policy from time to time to reflect new marketplace features, security upgrades, or regulatory requirements. The latest revision date is always displayed at the top of this page.',
          ],
        },
      ],
    },
    'refund-policy': {
      eyebrow: 'Buyer Protection',
      title: 'Refund policy',
      subtitle: 'Fast, fair resolution if your foodstuff arrives damaged, short-weight, incomplete, or not as described.',
      updated: 'December 2026',
      summaryBox: {
        title: '12-hour freshness & accuracy guarantee',
        body: 'Inspect your order as soon as it arrives. If anything is spoiled, missing, wrong, or noticeably short in Derica/Paint measurement, report it within 12 hours of delivery so we can review and make it right.',
      },
      sections: [
        {
          heading: '1. What qualifies for a refund or replacement',
          bullets: [
            'Missing items or unfulfilled items paid for in your confirmed order.',
            'Significantly short-weight portions or wrong Derica, Paint, litre, or bag size delivered.',
            'Wrong product delivered (for example, receiving the wrong rice or bean variety).',
            'Spoiled perishables, leaking oil containers, or damaged packaging caused prior to or during delivery.',
            'Orders cancelled before dispatch or confirmed as undelivered due to stock depletion.',
          ],
        },
        {
          heading: '2. Items not eligible for refund',
          bullets: [
            'Change of mind once foodstuff has been opened, repacked, cooked, or properly delivered as ordered.',
            'Perishable or unpacked goods reported more than 12 hours after confirmed delivery.',
            'Minor natural variations in colour, grain shape, or texture typical of authentic Nigerian farm produce.',
            'Delays or spoilage caused by unreachable recipient phone numbers or incorrect delivery addresses provided at checkout.',
          ],
        },
        {
          heading: '3. How to request a refund or replacement',
          bullets: [
            'Option A — Online orders: Sign in, open Customer Dashboard → Orders, select the affected vendor sub-order, and submit a Refund Request.',
            `Option B — Direct dispatch desk: Call ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY}, or message us on WhatsApp with your Order ID and a brief summary.`,
            `Option C — Email: Send details to ${settings.supportEmail} with subject line "Refund Request – [Order ID]".`,
          ],
        },
        {
          heading: '4. Helpful details that speed up approval',
          paragraphs: [
            'Please include your Order ID, the name of the affected item(s), and clear photos or a short video showing the unopened/damaged packaging, leak, or measured portion. This allows our admin team to verify the claim quickly with the vendor.',
          ],
        },
        {
          heading: '5. Review and refund timelines',
          bullets: [
            'Initial acknowledgment: within 1 business day (often same day during operating hours, Mon–Sat, 8:00 AM – 6:00 PM WAT).',
            'Investigation & decision: typically 24 to 48 hours after receiving clear claim details.',
            'Approved payouts: processed back to your original Paystack payment method or verified Nigerian bank account within 3 to 7 business days, depending on your bank.',
            'Where a replacement is faster and preferred by the buyer, we can re-dispatch the missing or affected item at no extra delivery fee.',
          ],
        },
        {
          heading: '6. Transparent vendor accountability',
          paragraphs: [
            'Every approved refund is recorded transparently in our transaction ledger and automatically excluded from the responsible vendor’s settlement payout. This keeps incentives aligned toward fresh quality and honest weighing on every single order.',
          ],
        },
      ],
    },
  };

  const renderHeader = (eyebrow: string, title: string, subtitle: string, updated?: string) => (
    <div className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#166534]">{eyebrow}</p>
        {updated && (
          <p className="text-xs text-[#6B776F]">Last updated: {updated}</p>
        )}
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#142018] tracking-tight">
        {title}
      </h1>
      <p className="text-sm sm:text-base text-[#526056] mt-2.5 max-w-2xl leading-relaxed">
        {subtitle}
      </p>
    </div>
  );

  const renderSideNav = () => (
    <nav
      aria-label="Information pages"
      className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 lg:sticky lg:top-24"
    >
      {INFO_NAV_ITEMS.map((item) => {
        const active = item.slug === slug;
        return (
          <button
            key={item.slug}
            type="button"
            onClick={() => onNavigate?.({ page: 'info', slug: item.slug })}
            className={`whitespace-nowrap text-left px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
              active
                ? 'bg-[#166534] text-white font-semibold'
                : 'text-[#526056] hover:bg-[#ECEFE9] hover:text-[#142018] font-medium'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );

  const renderBody = () => {
    if (slug === 'about') {
      return (
        <div>
          {renderHeader(
            `About ${brand}`,
            'Honest Nigerian foodstuff, delivered cleanly across Lagos.',
            'We connect busy households, caterers, offices, and food vendors with verified sellers — combining traditional market value with transparent weights, clear Naira pricing, and dependable delivery.',
          )}

          <div className="bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-10 space-y-8">
            <section className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#142018]">Our story</h2>
              <p className="text-sm sm:text-[15px] text-[#3F4D43] leading-relaxed">
                Shopping for core Nigerian foodstuff shouldn’t require losing half a day to traffic, bargaining over inconsistent tins, or worrying about quality once you open a bag at home. {brand} was built to bring the richness of trusted Lagos food markets online — without losing the fairness, warmth, and familiar Derica and Paint measurements our kitchens rely on.
              </p>
              <p className="text-sm sm:text-[15px] text-[#3F4D43] leading-relaxed">
                From stone-free Ofada and parboiled rice to fresh Oloyin honey beans, unrefined red palm oil, smoked crayfish, and ready-to-cook family bundles, every item on our platform is curated so you know exactly what is inside before you click order.
              </p>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#ECEFE9]">
              <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-5">
                <div className="w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-3">
                  <Scale className="w-4 h-4" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[#142018] mb-1.5">
                  Clear measurements
                </h3>
                <p className="text-xs text-[#526056] leading-relaxed">
                  Exact Derica, Paint rubber, litre, kg, and bag details listed upfront — no guesswork or hidden short-weights.
                </p>
              </div>
              <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-5">
                <div className="w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-3">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[#142018] mb-1.5">
                  Verified vendors
                </h3>
                <p className="text-xs text-[#526056] leading-relaxed">
                  Every seller submits business details, physical address, and ID verification before their store goes live.
                </p>
              </div>
              <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-5">
                <div className="w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-3">
                  <Truck className="w-4 h-4" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[#142018] mb-1.5">
                  Dependable delivery
                </h3>
                <p className="text-xs text-[#526056] leading-relaxed">
                  Tracked Lagos Mainland and Island dispatch, PIN-protected handoff, and flexible online, phone, or WhatsApp ordering.
                </p>
              </div>
            </section>

            <section className="pt-6 border-t border-[#ECEFE9] space-y-3">
              <div className="flex items-center gap-2 text-[#166534]">
                <Users className="w-4 h-4" />
                <h2 className="font-display text-xl font-semibold text-[#142018]">
                  Empowering local traders with fair economics
                </h2>
              </div>
              <p className="text-sm sm:text-[15px] text-[#3F4D43] leading-relaxed">
                Great food starts with hardworking farmers, wholesalers, and market vendors. On {brand}, approved sellers keep <strong className="font-semibold text-[#142018]">{vendorShare}%</strong> of every completed product sale. The remaining <strong className="font-semibold text-[#142018]">{settings.commissionRate}%</strong> marketplace commission funds vendor verification, secure Paystack checkout, customer support, and fair dispute resolution.
              </p>
            </section>

            <section className="pt-6 border-t border-[#ECEFE9] space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#142018]">
                Order your way — online, WhatsApp, or by phone
              </h2>
              <p className="text-sm sm:text-[15px] text-[#3F4D43] leading-relaxed">
                Check out effortlessly across multiple vendors with Paystack, tap any ready-made Food Bundle to confirm directly on WhatsApp, or call our Lagos order desk on{' '}
                <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono font-semibold text-[#166534] hover:underline tabular-nums">
                  {ORDER_PHONE_PRIMARY}
                </a>{' '}
                or{' '}
                <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono font-semibold text-[#166534] hover:underline tabular-nums">
                  {ORDER_PHONE_SECONDARY}
                </a>
                .
              </p>
            </section>

            {onNavigate && (
              <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-display text-base font-semibold text-[#142018]">
                    Ready to restock your kitchen?
                  </p>
                  <p className="text-xs text-[#3F4D43] mt-0.5">
                    Explore our staples or apply to sell your foodstuff on {brand}.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'shop' })}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors"
                  >
                    Shop foodstuff
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'seller-register' })}
                    className="px-4 py-2 text-xs font-semibold text-[#14532D] bg-white border border-[#BBF7D0] rounded-lg hover:bg-[#DCFCE7] transition-colors"
                  >
                    Become a seller
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (slug === 'contact') {
      return (
        <div>
          {renderHeader(
            'Get in Touch',
            'We are here to help with every order.',
            'Need help choosing a food bundle, checking Lagos delivery timing, arranging bulk supply, or onboarding your vendor store? Reach our team directly using any channel below.',
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <a
              href={`tel:${ORDER_PHONE_PRIMARY}`}
              className="group bg-white border border-[#E4E7E2] rounded-2xl p-6 hover:border-[#166534] hover:shadow-[var(--shadow-card)] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-4">
                <Phone className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#6B776F]">Primary Order Line</p>
              <p className="font-mono text-xl font-bold text-[#142018] group-hover:text-[#166534] transition-colors mt-1 tabular-nums">
                {ORDER_PHONE_PRIMARY}
              </p>
              <p className="text-xs text-[#526056] mt-2 leading-relaxed">
                Call directly to place an order, check stock availability, or confirm delivery timelines.
              </p>
            </a>

            <a
              href={`tel:${ORDER_PHONE_SECONDARY}`}
              className="group bg-white border border-[#E4E7E2] rounded-2xl p-6 hover:border-[#166534] hover:shadow-[var(--shadow-card)] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-4">
                <Phone className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#6B776F]">Secondary Order Line</p>
              <p className="font-mono text-xl font-bold text-[#142018] group-hover:text-[#166534] transition-colors mt-1 tabular-nums">
                {ORDER_PHONE_SECONDARY}
              </p>
              <p className="text-xs text-[#526056] mt-2 leading-relaxed">
                Available for online order support, bulk catering requests, and customer inquiries.
              </p>
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-white border border-[#E4E7E2] rounded-2xl p-6 hover:border-[#166534] hover:shadow-[var(--shadow-card)] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-4">
                <MessageCircle className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#6B776F]">WhatsApp Order Desk</p>
              <p className="font-display text-lg font-semibold text-[#142018] group-hover:text-[#166534] transition-colors mt-1">
                Chat on WhatsApp
              </p>
              <p className="text-xs text-[#526056] mt-2 leading-relaxed">
                Fastest way to confirm food bundles, share delivery directions, or send photo inquiries.
              </p>
            </a>

            <a
              href={`mailto:${settings.supportEmail}`}
              className="group bg-white border border-[#E4E7E2] rounded-2xl p-6 hover:border-[#166534] hover:shadow-[var(--shadow-card)] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#166534] flex items-center justify-center mb-4">
                <Mail className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#6B776F]">Customer & Vendor Email</p>
              <p className="font-display text-base font-semibold text-[#142018] group-hover:text-[#166534] transition-colors mt-1 break-all">
                {settings.supportEmail}
              </p>
              <p className="text-xs text-[#526056] mt-2 leading-relaxed">
                Ideal for partnerships, corporate food supply quotes, vendor applications, and official documentation.
              </p>
            </a>
          </div>

          <a
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group mb-6 bg-[#ECFDF3] border border-[#BBF7D0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#166534] hover:shadow-[var(--shadow-card)] transition-all"
          >
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#166534] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#166534]">WhatsApp Channel</p>
                <p className="font-display text-lg font-semibold text-[#142018] mt-0.5">
                  Follow {brand} for daily market updates
                </p>
                <p className="text-xs text-[#526056] mt-1 leading-relaxed">
                  Get instant price drops, fresh harvest arrivals, and weekly foodstuff bundle specials straight on WhatsApp.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] rounded-lg group-hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0">
              Join channel
              <ArrowRight className="w-4 h-4" />
            </span>
          </a>

          <div className="bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#142018]">Operating hours</h2>
                  <p className="text-sm text-[#526056] mt-1 leading-relaxed">
                    Monday – Saturday: 8:00 AM – 6:00 PM (WAT)
                    <br />
                    Sunday: Closed (online & WhatsApp messages are replied to first thing Monday morning).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#142018]">Dispatch & office hub</h2>
                  <p className="text-sm text-[#526056] mt-1 leading-relaxed">
                    Ikeja, Lagos, Nigeria
                    <br />
                    Active rider coverage across Lagos Mainland and Island zones.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#ECEFE9]">
              <h2 className="font-display text-base font-semibold text-[#142018] mb-2">
                Tip for faster support
              </h2>
              <p className="text-sm text-[#526056] leading-relaxed">
                When contacting us about an existing purchase, please keep your <strong className="font-semibold text-[#142018]">Order ID</strong>, your Lagos delivery area, and (for quality issues) a clear photo ready. You can also use the live message panel inside your customer dashboard or chat with our instant assistant in the bottom-right corner of the site.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (slug === 'faq') {
      return (
        <div>
          {renderHeader(
            'Help Centre',
            'Frequently asked questions',
            'Clear answers on multi-vendor orders, Derica & Paint food bundles, Paystack payments, Lagos delivery, refunds, and becoming a seller.',
          )}

          <div className="space-y-8">
            {faqGroups.map((group, gIdx) => (
              <section key={group.groupTitle}>
                <h2 className="font-display text-lg font-semibold text-[#142018] mb-3">
                  {group.groupTitle}
                </h2>
                <div className="bg-white border border-[#E4E7E2] rounded-2xl divide-y divide-[#ECEFE9] overflow-hidden">
                  {group.items.map((item, iIdx) => {
                    const id = `faq-${gIdx}-${iIdx}`;
                    const isOpen = openFaqId === id;
                    return (
                      <div key={id}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaqId(isOpen ? '' : id)}
                          className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8F9F7] transition-colors"
                        >
                          <span className="text-sm sm:text-[15px] font-semibold text-[#142018] leading-snug">
                            {item.q}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#166534] shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 sm:px-6 pb-5 pt-0.5 text-sm text-[#3F4D43] leading-relaxed">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8 bg-[#ECFDF3] border border-[#BBF7D0] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="font-display text-base font-semibold text-[#142018]">Still have a question?</p>
              <p className="text-xs text-[#3F4D43] mt-0.5">
                Speak with our Lagos team on {ORDER_PHONE_PRIMARY} or {ORDER_PHONE_SECONDARY}.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'info', slug: 'contact' })}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors shrink-0"
              >
                Contact us
              </button>
            )}
          </div>
        </div>
      );
    }

    const doc = policyDocs[slug];
    return (
      <div>
        {renderHeader(doc.eyebrow, doc.title, doc.subtitle, doc.updated)}

        {slug === 'refund-policy' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            {[
              { step: '01', title: 'Report within 12 hrs', text: 'Submit via Order History, WhatsApp, or phone with clear photos.' },
              { step: '02', title: 'Fast review', text: 'Our admin team verifies the claim with the vendor within 24–48 hrs.' },
              { step: '03', title: 'Refund or replace', text: 'Approved refunds settle in 3–7 business days or re-dispatch free.' },
            ].map((s) => (
              <div key={s.step} className="bg-white border border-[#E4E7E2] rounded-xl p-4">
                <p className="font-mono text-xs font-semibold text-[#166534] mb-1">{s.step}</p>
                <p className="font-display text-sm font-semibold text-[#142018]">{s.title}</p>
                <p className="text-xs text-[#526056] mt-1 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white border border-[#E4E7E2] rounded-2xl p-6 sm:p-10 space-y-8">
          {doc.summaryBox && (
            <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1">
                {doc.summaryBox.title}
              </p>
              <p className="text-sm text-[#142018] leading-relaxed">{doc.summaryBox.body}</p>
            </div>
          )}

          {doc.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2.5">
              <h2 className="font-display text-lg font-semibold text-[#142018]">{sec.heading}</h2>
              {sec.paragraphs?.map((p, idx) => (
                <p key={idx} className="text-sm text-[#3F4D43] leading-relaxed">
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="space-y-2 pt-0.5">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx} className="text-sm text-[#3F4D43] leading-relaxed flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#166534] shrink-0 mt-2" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {onNavigate && (
          <aside className="lg:col-span-3">{renderSideNav()}</aside>
        )}
        <div className={onNavigate ? 'lg:col-span-9' : 'lg:col-span-12 max-w-3xl mx-auto w-full'}>
          {renderBody()}
        </div>
      </div>
    </div>
  );
}

