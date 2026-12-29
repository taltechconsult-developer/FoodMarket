import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { X } from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  logOut,
  refreshCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from './lib/firebase.ts';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_PRODUCTS,
  DEMO_PROMO_CODES,
  DEMO_SELLERS,
  INITIAL_CATEGORIES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  formatNaira,
} from './lib/constants.ts';
import {
  fetchPlatformSettings,
  getMySellerProfile,
  listApprovedProducts,
  listApprovedSellers,
  listCategories,
  listCustomerOrders,
  listMarketPrices,
  listPromoCodes,
  listUserAddresses,
  subscribeApprovedSellers,
  syncUserProfile,
} from './lib/marketplaceService.ts';
import { getRouteTitle, routeToUrl, urlToRoute } from './lib/router.ts';
import type {
  AppRoute,
  CartItem,
  Category,
  MarketPriceItem,
  PlatformSettings,
  Product,
  PromoCode,
  SavedAddress,
  SellerPrivate,
  SellerProfile,
  UserProfile,
} from './types/marketplace.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { SupportChatWidget } from './components/SupportChatWidget.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { WelcomeVideoModal } from './components/WelcomeVideoModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CategoriesPage, InfoPage, VendorStorePage } from './pages/InfoAndVendorPages.tsx';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages.tsx';
import { AuthPage, SellerRegisterPage, type UnverifiedAuthUser } from './pages/AuthAndSellerRegisterPages.tsx';
import { BulkQuotePage } from './pages/BulkQuotePage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { CustomerDashboard } from './pages/CustomerDashboard.tsx';
import { SellerDashboard } from './pages/SellerDashboard.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';

const CART_STORAGE_KEY = 'foodmarket_cart_v1';
const WELCOME_VIDEO_STORAGE_KEY = 'foodmarket_welcome_video_seen_v1';
const WISHLIST_STORAGE_KEY = 'foodmarket_wishlist_v1';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    urlToRoute(window.location.pathname, window.location.search),
  );
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [sellers, setSellers] = useState<SellerProfile[]>(DEMO_SELLERS);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(DEMO_PROMO_CODES);
  const [marketPrices, setMarketPrices] = useState<MarketPriceItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [unverifiedUser, setUnverifiedUser] = useState<UnverifiedAuthUser | null>(null);
  const [mySeller, setMySeller] = useState<SellerProfile | null>(null);
  const [mySellerPrivate, setMySellerPrivate] = useState<SellerPrivate | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [customerOrderIds, setCustomerOrderIds] = useState<string[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [welcomeVideoOpen, setWelcomeVideoOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(WELCOME_VIDEO_STORAGE_KEY)) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      setWelcomeVideoOpen(true);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  const handleCloseWelcomeVideo = () => {
    setWelcomeVideoOpen(false);
    try {
      localStorage.setItem(WELCOME_VIDEO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage quota errors.
    }
  };

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors.
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors.
    }
  }, [wishlistIds]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const refreshCatalog = async () => {
    const [s, c, p, sel, pr, mp] = await Promise.all([
      fetchPlatformSettings(),
      listCategories(),
      listApprovedProducts(),
      listApprovedSellers(),
      listPromoCodes(),
      listMarketPrices(),
    ]);
    setSettings(s);
    setCategories(c);
    setProducts(p);
    setSellers(sel);
    setPromoCodes(pr);
    setMarketPrices(mp);
  };

  useEffect(() => {
    void refreshCatalog();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeApprovedSellers((liveSellers) => {
      setSellers(liveSellers);
    });
    return () => unsubscribe();
  }, []);

  const loadUserExtras = async (uid: string) => {
    const [sellerData, addrs, orders] = await Promise.all([
      getMySellerProfile(uid),
      listUserAddresses(uid),
      listCustomerOrders(uid).catch(() => []),
    ]);
    setMySeller(sellerData.publicProfile);
    setMySellerPrivate(sellerData.privateProfile);
    setSavedAddresses(addrs);
    setCustomerOrderIds(orders.map((o) => o.id));
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUserProfile(null);
        setUnverifiedUser(null);
        setMySeller(null);
        setMySellerPrivate(null);
        setSavedAddresses([]);
        setCustomerOrderIds([]);
        setAuthReady(true);
        return;
      }
      if (!fbUser.emailVerified) {
        setUserProfile(null);
        setUnverifiedUser({
          email: fbUser.email || '',
          displayName: fbUser.displayName || '',
        });
        setMySeller(null);
        setMySellerPrivate(null);
        setSavedAddresses([]);
        setCustomerOrderIds([]);
        setAuthReady(true);
        return;
      }
      setUnverifiedUser(null);
      const isAdminEmail =
        fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      try {
        const profile = await syncUserProfile({
          uid: fbUser.uid,
          displayName: fbUser.displayName,
          email: fbUser.email,
          isAdminEmail,
        });
        setUserProfile(isAdminEmail ? { ...profile, role: 'admin' } : profile);
        await loadUserExtras(fbUser.uid);
      } catch (err) {
        console.error('Auth sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(urlToRoute(window.location.pathname, window.location.search));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = getRouteTitle(route, {
      brandName: settings.brandName,
      products,
      sellers,
    });

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.setAttribute('content', canonicalUrl);
  }, [route, settings.brandName, products, sellers]);

  const navigate = (next: AppRoute) => {
    const nextUrl = routeToUrl(next);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(Math.max(1, product.stock), updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [...prev, { product, quantity }];
    });
    showToast(`Added ${product.name} to cart.`);
  };

  const handleUpdateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity: qty } : item)),
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleToggleSave = (productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from saved items.' : 'Saved to your pantry list.');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleAddBundle = (bundleProductIds: string[], title: string) => {
    const matched = bundleProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p && p.stock > 0));
    if (matched.length === 0) return;
    matched.forEach((p) => handleAddToCart(p, 1));
    showToast(`Added ${title} (${matched.length} items) to cart.`);
  };

  const handleBuyAgain = (items: { productId: string; quantity: number }[]) => {
    let added = 0;
    items.forEach(({ productId, quantity }) => {
      const prod = products.find((p) => p.id === productId);
      if (prod && prod.stock > 0) {
        handleAddToCart(prod, quantity);
        added += 1;
      }
    });
    if (added > 0) {
      navigate({ page: 'cart' });
    } else {
      showToast('Those items are currently out of stock.');
    }
  };

  const handleGoogleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    await signInWithEmail(email, password);
  };

  const handleEmailSignUp = async (fullName: string, email: string, password: string) => {
    await signUpWithEmail(fullName, email, password);
    setUnverifiedUser({ email: email.trim(), displayName: fullName.trim() });
    showToast('Account created! Check your email to verify.');
  };

  const handlePasswordReset = async (email: string) => {
    await sendPasswordReset(email);
  };

  const handleResendVerification = async () => {
    await resendVerificationEmail();
  };

  const handleRefreshVerification = async (): Promise<boolean> => {
    const verified = await refreshCurrentUser();
    if (!verified || !auth.currentUser) return false;
    const fbUser = auth.currentUser;
    setUnverifiedUser(null);
    const isAdminEmail = fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    const profile = await syncUserProfile({
      uid: fbUser.uid,
      displayName: fbUser.displayName,
      email: fbUser.email,
      isAdminEmail,
    });
    setUserProfile(isAdminEmail ? { ...profile, role: 'admin' } : profile);
    await loadUserExtras(fbUser.uid);
    showToast('Email verified! Welcome to FoodMarkets.');
    return true;
  };

  const handleSignOut = async () => {
    await logOut();
    setUnverifiedUser(null);
    navigate({ page: 'home' });
    showToast('Signed out.');
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return (
          <HomePage
            settings={settings}
            categories={categories}
            products={products}
            sellers={sellers}
            marketPrices={marketPrices}
            wishlistIds={wishlistIds}
            cartQtyMap={cartQtyMap}
            onNavigate={navigate}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onUpdateQty={handleUpdateCartQty}
            onToggleSave={handleToggleSave}
            onAddBundle={handleAddBundle}
            onOpenWelcomeVideo={() => setWelcomeVideoOpen(true)}
          />
        );
      case 'shop':
        return (
          <ShopPage
            categories={categories}
            products={products}
            sellers={sellers}
            initialCategory={route.category}
            initialSearch={route.search}
            initialFilter={route.filter}
            wishlistIds={wishlistIds}
            cartQtyMap={cartQtyMap}
            onToggleSave={handleToggleSave}
            onUpdateQty={handleUpdateCartQty}
            onNavigate={navigate}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        );
      case 'categories':
        return (
          <CategoriesPage
            categories={categories}
            products={products}
            onNavigate={navigate}
          />
        );
      case 'product': {
        const product = products.find((p) => p.id === route.productId);
        if (!product) {
          return (
            <div className="max-w-lg mx-auto px-4 py-20 text-center">
              <p className="text-sm text-[#526056] mb-4">Product not found.</p>
              <button type="button" onClick={() => navigate({ page: 'shop' })} className="px-4 py-2 text-sm text-white bg-[#166534] rounded-lg">
                Back to shop
              </button>
            </div>
          );
        }
        return (
          <ProductDetailPage
            product={product}
            allProducts={products}
            seller={sellers.find((s) => s.id === product.sellerId)}
            userProfile={userProfile}
            customerOrderIds={customerOrderIds}
            wishlistIds={wishlistIds}
            cartQtyMap={cartQtyMap}
            isSaved={wishlistIds.includes(product.id)}
            onToggleSave={handleToggleSave}
            onNavigate={navigate}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateCartQty}
          />
        );
      }
      case 'vendor': {
        const seller = sellers.find((s) => s.id === route.sellerId);
        if (!seller) {
          return (
            <div className="max-w-lg mx-auto px-4 py-20 text-center">
              <p className="text-sm text-[#526056] mb-4">Vendor store not found.</p>
              <button type="button" onClick={() => navigate({ page: 'shop' })} className="px-4 py-2 text-sm text-white bg-[#166534] rounded-lg">
                Back to shop
              </button>
            </div>
          );
        }
        return (
          <VendorStorePage
            seller={seller}
            products={products.filter((p) => p.sellerId === seller.id)}
            wishlistIds={wishlistIds}
            cartQtyMap={cartQtyMap}
            onToggleSave={handleToggleSave}
            onUpdateQty={handleUpdateCartQty}
            onNavigate={navigate}
            onAddToCart={(p) => handleAddToCart(p, 1)}
          />
        );
      }
      case 'cart':
        return (
          <CartPage
            cart={cart}
            sellers={sellers}
            settings={settings}
            onUpdateQty={handleUpdateCartQty}
            onRemove={handleRemoveFromCart}
            onNavigate={navigate}
          />
        );
      case 'checkout':
        return (
          <CheckoutPage
            cart={cart}
            sellers={sellers}
            settings={settings}
            promoCodes={promoCodes}
            userProfile={userProfile}
            savedAddresses={savedAddresses}
            onOrderCreated={() => {
              setCart([]);
              if (userProfile) void loadUserExtras(userProfile.uid);
            }}
            onNavigate={navigate}
          />
        );
      case 'auth':
        return (
          <AuthPage
            brandName={settings.brandName}
            userProfile={userProfile}
            unverifiedUser={unverifiedUser}
            onGoogleSignIn={handleGoogleSignIn}
            onEmailSignIn={handleEmailSignIn}
            onEmailSignUp={handleEmailSignUp}
            onPasswordReset={handlePasswordReset}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onSignOut={handleSignOut}
            onNavigate={navigate}
          />
        );
      case 'seller-register':
        return (
          <SellerRegisterPage
            brandName={settings.brandName}
            userProfile={userProfile}
            existingSeller={mySeller}
            commissionRate={settings.commissionRate}
            onRegistered={async () => {
              if (userProfile) await loadUserExtras(userProfile.uid);
            }}
            onNavigate={navigate}
          />
        );
      case 'bulk-orders':
        return (
          <BulkQuotePage
            settings={settings}
            userProfile={userProfile}
            onNavigate={navigate}
          />
        );
      case 'track-order':
        return (
          <TrackOrderPage
            settings={settings}
            initialOrderNumber={route.orderNumber}
            onNavigate={navigate}
          />
        );
      case 'customer-dashboard':
        if (!authReady) return <div className="py-20 text-center text-sm text-[#526056]">Loading account...</div>;
        if (!userProfile) {
          return (
            <AuthPage
              brandName={settings.brandName}
              userProfile={null}
              unverifiedUser={unverifiedUser}
              onGoogleSignIn={handleGoogleSignIn}
              onEmailSignIn={handleEmailSignIn}
              onEmailSignUp={handleEmailSignUp}
              onPasswordReset={handlePasswordReset}
              onResendVerification={handleResendVerification}
              onRefreshVerification={handleRefreshVerification}
              onSignOut={handleSignOut}
              onNavigate={navigate}
            />
          );
        }
        return (
          <CustomerDashboard
            userProfile={userProfile}
            settings={settings}
            existingSeller={mySeller}
            savedAddresses={savedAddresses}
            products={products}
            wishlistIds={wishlistIds}
            initialTab={route.tab}
            onAddressesChanged={async () => {
              await loadUserExtras(userProfile.uid);
            }}
            onProfileUpdated={(fullName, phone) => {
              setUserProfile((prev) => (prev ? { ...prev, fullName, phone } : prev));
            }}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleSave={handleToggleSave}
            onBuyAgain={handleBuyAgain}
            onSignOut={handleSignOut}
            onNavigate={navigate}
          />
        );
      case 'seller-dashboard':
        if (!authReady) return <div className="py-20 text-center text-sm text-[#526056]">Loading seller portal...</div>;
        if (!userProfile) {
          return (
            <AuthPage
              brandName={settings.brandName}
              userProfile={null}
              unverifiedUser={unverifiedUser}
              onGoogleSignIn={handleGoogleSignIn}
              onEmailSignIn={handleEmailSignIn}
              onEmailSignUp={handleEmailSignUp}
              onPasswordReset={handlePasswordReset}
              onResendVerification={handleResendVerification}
              onRefreshVerification={handleRefreshVerification}
              onSignOut={handleSignOut}
              onNavigate={navigate}
            />
          );
        }
        return (
          <SellerDashboard
            userProfile={userProfile}
            seller={mySeller}
            sellerPrivate={mySellerPrivate}
            categories={categories}
            settings={settings}
            onSellerUpdated={async () => {
              await loadUserExtras(userProfile.uid);
              await refreshCatalog();
            }}
            onNavigate={navigate}
          />
        );
      case 'admin-dashboard':
        if (!authReady) return <div className="py-20 text-center text-sm text-[#526056]">Loading admin console...</div>;
        if (!userProfile || userProfile.role !== 'admin') {
          return (
            <div className="max-w-lg mx-auto px-4 py-20 text-center">
              <h1 className="font-display text-2xl font-bold text-[#142018] mb-2">Administrator access required</h1>
              <p className="text-sm text-[#526056] mb-6">
                Sign in with the marketplace administrator account to manage sellers, products, commissions, and payouts.
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'auth' })}
                className="px-6 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg"
              >
                Sign in
              </button>
            </div>
          );
        }
        return (
          <AdminDashboard
            adminUser={userProfile}
            settings={settings}
            onSettingsUpdated={setSettings}
            onCatalogUpdated={refreshCatalog}
          />
        );
      case 'info':
        return <InfoPage slug={route.slug} settings={settings} onNavigate={navigate} />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#142018]">
        {!bannerDismissed && (
          <div className="bg-[#14532D] text-white/95 text-xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
              <p className="truncate">
                Order before <strong className="font-medium">12 noon</strong> for same-day Lagos delivery · Free over{' '}
                <strong className="font-mono font-medium">{formatNaira(settings.freeDeliveryThreshold)}</strong>
                <span className="hidden md:inline">
                  {' '}· Order lines:{' '}
                  <a href={`tel:${ORDER_PHONE_PRIMARY}`} className="font-mono font-medium underline underline-offset-2 hover:text-[#86EFAC]">
                    {ORDER_PHONE_PRIMARY}
                  </a>
                  {' · '}
                  <a href={`tel:${ORDER_PHONE_SECONDARY}`} className="font-mono font-medium underline underline-offset-2 hover:text-[#86EFAC]">
                    {ORDER_PHONE_SECONDARY}
                  </a>
                </span>
                <span className="hidden xl:inline"> · Code <strong className="font-mono font-medium">WELCOME5</strong></span>
              </p>
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => setBannerDismissed(true)}
                className="p-1 text-white/75 hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <Navbar
          brandName={settings.brandName}
          logoUrl={settings.logoUrl}
          route={route}
          cartCount={cartCount}
          userProfile={userProfile}
          onNavigate={navigate}
          onOpenCart={() => setCartDrawerOpen(true)}
          onSignOut={handleSignOut}
        />

        {unverifiedUser && route.page !== 'auth' && route.page !== 'customer-dashboard' && route.page !== 'seller-dashboard' && (
          <div className="bg-[#FFFBEB] border-b border-[#FDE68A] text-[#92400E] text-xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
              <p>
                Please verify <strong className="font-semibold">{unverifiedUser.email}</strong> to activate your account and place orders.
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'auth' })}
                className="font-semibold underline underline-offset-2 hover:text-[#78350F]"
              >
                Verify email
              </button>
            </div>
          </div>
        )}

        <main className="flex-1">
          <div
            key={`${route.page}-${'category' in route ? route.category || '' : ''}-${'productId' in route ? route.productId : ''}-${'sellerId' in route ? route.sellerId : ''}-${'slug' in route ? route.slug : ''}`}
            className="animate-fm-page-enter"
          >
            {renderPage()}
          </div>
        </main>

        <Footer settings={settings} onNavigate={navigate} />

        <CartDrawer
          open={cartDrawerOpen}
          cart={cart}
          sellers={sellers}
          settings={settings}
          onClose={() => setCartDrawerOpen(false)}
          onUpdateQty={handleUpdateCartQty}
          onRemove={handleRemoveFromCart}
          onNavigate={navigate}
        />

        <SupportChatWidget
          settings={settings}
          products={products}
          promoCodes={promoCodes}
        />

        <OfflineIndicator />

        <WelcomeVideoModal
          open={welcomeVideoOpen}
          brandName={settings.brandName}
          logoUrl={settings.logoUrl}
          onClose={handleCloseWelcomeVideo}
          onNavigate={navigate}
        />

        {toast && (
          <div
            role="status"
            className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:right-auto sm:left-6 sm:max-w-sm z-50 px-5 py-3 text-sm font-medium text-white bg-[#142018] rounded-xl shadow-lg animate-fm-toast-in flex items-center justify-between gap-4"
          >
            <span>{toast}</span>
            {toast.startsWith('Added ') && (
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  setCartDrawerOpen(true);
                }}
                className="text-xs font-semibold text-[#86EFAC] hover:text-white whitespace-nowrap shrink-0"
              >
                View cart
              </button>
            )}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
