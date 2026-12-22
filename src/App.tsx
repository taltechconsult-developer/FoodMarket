import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ADMIN_EMAIL, auth, logOut, signInWithGoogle } from './lib/firebase.ts';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_PRODUCTS,
  DEMO_SELLERS,
  INITIAL_CATEGORIES,
} from './lib/constants.ts';
import {
  fetchPlatformSettings,
  getMySellerProfile,
  listApprovedProducts,
  listApprovedSellers,
  listCategories,
  listCustomerOrders,
  listUserAddresses,
  syncUserProfile,
} from './lib/marketplaceService.ts';
import type {
  AppRoute,
  CartItem,
  Category,
  PlatformSettings,
  Product,
  SavedAddress,
  SellerPrivate,
  SellerProfile,
  UserProfile,
} from './types/marketplace.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CategoriesPage, InfoPage, VendorStorePage } from './pages/InfoAndVendorPages.tsx';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages.tsx';
import { AuthPage, SellerRegisterPage } from './pages/AuthAndSellerRegisterPages.tsx';
import { CustomerDashboard } from './pages/CustomerDashboard.tsx';
import { SellerDashboard } from './pages/SellerDashboard.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';

const CART_STORAGE_KEY = 'foodmarket_cart_v1';

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [sellers, setSellers] = useState<SellerProfile[]>(DEMO_SELLERS);

  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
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
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors.
    }
  }, [cart]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const refreshCatalog = async () => {
    const [s, c, p, sel] = await Promise.all([
      fetchPlatformSettings(),
      listCategories(),
      listApprovedProducts(),
      listApprovedSellers(),
    ]);
    setSettings(s);
    setCategories(c);
    setProducts(p);
    setSellers(sel);
  };

  useEffect(() => {
    void refreshCatalog();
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
        setMySeller(null);
        setMySellerPrivate(null);
        setSavedAddresses([]);
        setCustomerOrderIds([]);
        setAuthReady(true);
        return;
      }
      const isAdminEmail =
        fbUser.emailVerified && fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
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

  const navigate = (next: AppRoute) => {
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

  const handleGoogleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    await logOut();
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
            onNavigate={navigate}
            onAddToCart={(p) => handleAddToCart(p, 1)}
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
            seller={sellers.find((s) => s.id === product.sellerId)}
            userProfile={userProfile}
            customerOrderIds={customerOrderIds}
            onNavigate={navigate}
            onAddToCart={handleAddToCart}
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
            onGoogleSignIn={handleGoogleSignIn}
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
            onGoogleSignIn={handleGoogleSignIn}
            onRegistered={async () => {
              if (userProfile) await loadUserExtras(userProfile.uid);
            }}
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
              onGoogleSignIn={handleGoogleSignIn}
              onNavigate={navigate}
            />
          );
        }
        return (
          <CustomerDashboard
            userProfile={userProfile}
            existingSeller={mySeller}
            savedAddresses={savedAddresses}
            initialTab={route.tab}
            onAddressesChanged={async () => {
              await loadUserExtras(userProfile.uid);
            }}
            onProfileUpdated={(fullName, phone) => {
              setUserProfile((prev) => (prev ? { ...prev, fullName, phone } : prev));
            }}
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
              onGoogleSignIn={handleGoogleSignIn}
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
            settings={settings}
            onSettingsUpdated={setSettings}
            onCatalogUpdated={refreshCatalog}
          />
        );
      case 'info':
        return <InfoPage slug={route.slug} settings={settings} />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#142018]">
        <Navbar
          brandName={settings.brandName}
          route={route}
          cartCount={cartCount}
          userProfile={userProfile}
          onNavigate={navigate}
        />

        <main className="flex-1">{renderPage()}</main>

        <Footer settings={settings} onNavigate={navigate} />

        {toast && (
          <div
            role="status"
            className="fixed bottom-6 right-6 z-50 px-5 py-3 text-sm font-medium text-white bg-[#14532D] rounded-xl shadow-lg"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
