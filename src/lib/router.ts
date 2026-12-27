import type { AppRoute, Product, SellerProfile } from '../types/marketplace.ts';

type InfoSlug = 'about' | 'contact' | 'faq' | 'terms' | 'privacy' | 'refund-policy';
type CustomerTab = 'overview' | 'orders' | 'saved' | 'addresses' | 'notifications' | 'profile';
type SellerTab = 'overview' | 'products' | 'orders' | 'financials' | 'payouts' | 'notifications' | 'settings';
type AdminTab =
  | 'overview'
  | 'sellers'
  | 'products'
  | 'categories'
  | 'market-prices'
  | 'promos'
  | 'orders'
  | 'quotes'
  | 'financials'
  | 'payouts'
  | 'refunds'
  | 'reviews'
  | 'settings'
  | 'audit';

const INFO_SLUGS = new Set<InfoSlug>([
  'about',
  'contact',
  'faq',
  'terms',
  'privacy',
  'refund-policy',
]);

const CUSTOMER_TABS = new Set<CustomerTab>([
  'overview',
  'orders',
  'saved',
  'addresses',
  'notifications',
  'profile',
]);

const SELLER_TABS = new Set<SellerTab>([
  'overview',
  'products',
  'orders',
  'financials',
  'payouts',
  'notifications',
  'settings',
]);

const ADMIN_TABS = new Set<AdminTab>([
  'overview',
  'sellers',
  'products',
  'categories',
  'market-prices',
  'promos',
  'orders',
  'quotes',
  'financials',
  'payouts',
  'refunds',
  'reviews',
  'settings',
  'audit',
]);

const INFO_TITLES: Record<InfoSlug, string> = {
  about: 'About Us',
  contact: 'Contact & Order Desk',
  faq: 'Frequently Asked Questions',
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
  'refund-policy': 'Refund Policy',
};

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function routeToUrl(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'shop': {
      const params = new URLSearchParams();
      if (route.category) params.set('category', route.category);
      if (route.search) params.set('q', route.search);
      if (route.filter) params.set('filter', route.filter);
      const qs = params.toString();
      return qs ? `/shop?${qs}` : '/shop';
    }
    case 'categories':
      return '/categories';
    case 'product':
      return `/product/${encodeURIComponent(route.productId)}`;
    case 'vendor':
      return `/vendor/${encodeURIComponent(route.sellerId)}`;
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'auth':
      return '/auth';
    case 'seller-register':
      return '/sell';
    case 'bulk-orders':
      return '/bulk-orders';
    case 'track-order':
      return route.orderNumber ? `/track-order?order=${encodeURIComponent(route.orderNumber)}` : '/track-order';
    case 'customer-dashboard':
      return route.tab && route.tab !== 'overview' ? `/account?tab=${encodeURIComponent(route.tab)}` : '/account';
    case 'seller-dashboard':
      return route.tab && route.tab !== 'overview' ? `/seller?tab=${encodeURIComponent(route.tab)}` : '/seller';
    case 'admin-dashboard':
      return route.tab && route.tab !== 'overview' ? `/admin?tab=${encodeURIComponent(route.tab)}` : '/admin';
    case 'info':
      return `/${route.slug}`;
  }
}

export function urlToRoute(pathname: string, search = ''): AppRoute {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');

  if (cleanPath === '/') return { page: 'home' };

  if (cleanPath === '/shop') {
    const category = params.get('category')?.trim() || undefined;
    const q = params.get('q')?.trim() || undefined;
    const filter = params.get('filter')?.trim() || undefined;
    return { page: 'shop', category, search: q, filter };
  }

  if (cleanPath === '/categories') return { page: 'categories' };
  if (cleanPath === '/cart') return { page: 'cart' };
  if (cleanPath === '/checkout') return { page: 'checkout' };
  if (cleanPath === '/auth') return { page: 'auth' };
  if (cleanPath === '/sell') return { page: 'seller-register' };
  if (cleanPath === '/bulk-orders') return { page: 'bulk-orders' };
  if (cleanPath === '/track-order') {
    const orderNumber = params.get('order')?.trim() || undefined;
    return { page: 'track-order', orderNumber };
  }

  if (cleanPath.startsWith('/product/')) {
    const id = safeDecode(cleanPath.slice('/product/'.length)).trim();
    if (id) return { page: 'product', productId: id };
    return { page: 'shop' };
  }

  if (cleanPath.startsWith('/vendor/')) {
    const id = safeDecode(cleanPath.slice('/vendor/'.length)).trim();
    if (id) return { page: 'vendor', sellerId: id };
    return { page: 'shop' };
  }

  if (cleanPath === '/account') {
    const tabParam = params.get('tab') as CustomerTab | null;
    const tab = tabParam && CUSTOMER_TABS.has(tabParam) ? tabParam : undefined;
    return { page: 'customer-dashboard', tab };
  }

  if (cleanPath === '/seller') {
    const tabParam = params.get('tab') as SellerTab | null;
    const tab = tabParam && SELLER_TABS.has(tabParam) ? tabParam : undefined;
    return { page: 'seller-dashboard', tab };
  }

  if (cleanPath === '/admin') {
    const tabParam = params.get('tab') as AdminTab | null;
    const tab = tabParam && ADMIN_TABS.has(tabParam) ? tabParam : undefined;
    return { page: 'admin-dashboard', tab };
  }

  const maybeSlug = cleanPath.slice(1) as InfoSlug;
  if (INFO_SLUGS.has(maybeSlug)) {
    return { page: 'info', slug: maybeSlug };
  }

  return { page: 'home' };
}

export function getRouteTitle(
  route: AppRoute,
  ctx: { brandName: string; products: Product[]; sellers: SellerProfile[] },
): string {
  const brand = ctx.brandName?.trim() || 'FoodMarkets';
  switch (route.page) {
    case 'home':
      return `${brand} — Nigerian Foodstuff Marketplace & Lagos Delivery`;
    case 'shop':
      if (route.search) return `Search "${route.search}" | ${brand}`;
      return `Shop Foodstuffs | ${brand}`;
    case 'categories':
      return `Categories | ${brand}`;
    case 'product': {
      const product = ctx.products.find((p) => p.id === route.productId);
      return product ? `${product.name} | ${brand}` : `Product | ${brand}`;
    }
    case 'vendor': {
      const seller = ctx.sellers.find((s) => s.id === route.sellerId);
      return seller ? `${seller.businessName} | ${brand}` : `Vendor Store | ${brand}`;
    }
    case 'cart':
      return `Your Cart | ${brand}`;
    case 'checkout':
      return `Checkout | ${brand}`;
    case 'auth':
      return `Sign In | ${brand}`;
    case 'seller-register':
      return `Become a Vendor | ${brand}`;
    case 'bulk-orders':
      return `Bulk, Corporate & Event Quotes | ${brand}`;
    case 'track-order':
      return `Track Order | ${brand}`;
    case 'customer-dashboard':
      return `My Account | ${brand}`;
    case 'seller-dashboard':
      return `Seller Dashboard | ${brand}`;
    case 'admin-dashboard':
      return `Admin Console | ${brand}`;
    case 'info':
      return `${INFO_TITLES[route.slug]} | ${brand}`;
  }
}
