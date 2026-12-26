import React, { useEffect, useState } from 'react';
import { Menu, Search, ShoppingCart, User, X } from 'lucide-react';
import { isSafeUrl } from '../lib/constants.ts';
import type { AppRoute, UserProfile } from '../types/marketplace.ts';

interface NavbarProps {
  brandName: string;
  logoUrl?: string;
  route: AppRoute;
  cartCount: number;
  userProfile: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
}

export function Navbar({
  brandName,
  logoUrl,
  route,
  cartCount,
  userProfile,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const go = (next: AppRoute) => {
    setMobileOpen(false);
    onNavigate(next);
  };

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate({ page: 'shop', search: headerSearch.trim() || undefined });
  };

  const navLinkClass = (active: boolean) =>
    `relative text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 ${
      active
        ? 'text-[#166534] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#166534] after:rounded-full'
        : 'text-[#3F4E44] hover:text-[#166534]'
    }`;

  const accountRoute: AppRoute = !userProfile
    ? { page: 'auth' }
    : userProfile.role === 'admin'
      ? { page: 'admin-dashboard' }
      : userProfile.role === 'seller'
        ? { page: 'seller-dashboard' }
        : { page: 'customer-dashboard' };

  const accountLabel = !userProfile
    ? 'Sign in'
    : userProfile.role === 'admin'
      ? 'Admin'
      : userProfile.role === 'seller'
        ? 'Seller'
        : 'Account';

  return (
    <header className="sticky top-0 z-40 bg-[#FCFDF9]/95 backdrop-blur-md border-b border-[#E6EBE1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-3 lg:gap-4 xl:gap-6">
        <button
          type="button"
          onClick={() => go({ page: 'home' })}
          className="inline-flex items-center gap-2.5 font-display text-[1.25rem] font-bold tracking-[-0.02em] text-[#14532D] whitespace-nowrap shrink-0"
        >
          {logoUrl && isSafeUrl(logoUrl) && (
            <span className="w-8 h-8 rounded-full overflow-hidden bg-[#14532D] shrink-0 block ring-1 ring-[#D4E2CE]">
              <img
                src={logoUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className={`w-full h-full ${logoUrl.includes('foodmarket_logo_') ? 'object-cover scale-[1.24]' : 'object-contain'}`}
              />
            </span>
          )}
          <span>{brandName}</span>
        </button>

        <nav className="hidden lg:flex items-center gap-4 xl:gap-7" aria-label="Primary">
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className={navLinkClass(route.page === 'home')}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'shop' })}
            className={navLinkClass(route.page === 'shop' || route.page === 'product')}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'categories' })}
            className={navLinkClass(route.page === 'categories')}
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() =>
              go(userProfile?.role === 'seller' ? { page: 'seller-dashboard' } : { page: 'seller-register' })
            }
            className={navLinkClass(
              route.page === 'seller-register' || route.page === 'seller-dashboard',
            )}
          >
            Sell
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'info', slug: 'about' })}
            className={navLinkClass(route.page === 'info' && route.slug === 'about')}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'info', slug: 'contact' })}
            className={navLinkClass(route.page === 'info' && route.slug === 'contact')}
          >
            Contact
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <form
            onSubmit={handleHeaderSearch}
            className="hidden sm:flex items-center bg-[#F1F4EC] border border-[#E3E8DC] rounded-full px-3.5 py-1.5 w-40 md:w-48 lg:w-40 xl:w-52 focus-within:bg-white focus-within:border-[#166534] transition-colors"
          >
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full text-xs bg-transparent text-[#142018] placeholder:text-[#6E7A71] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="text-[#526056] hover:text-[#166534] ml-1.5 shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => go(accountRoute)}
            aria-label={accountLabel}
            title={accountLabel}
            className={`hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors ${
              route.page === 'auth' ||
              route.page === 'customer-dashboard' ||
              route.page === 'admin-dashboard'
                ? 'border-[#166534] bg-[#ECFDF3] text-[#166534]'
                : 'border-[#E0E6DA] bg-white text-[#3F4E44] hover:border-[#166534] hover:text-[#166534]'
            }`}
          >
            <User className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#166534] rounded-full hover:bg-[#14532D] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 tabular-nums shadow-[0_6px_16px_-8px_rgba(22,101,52,0.65)]"
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Cart ({cartCount})</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 text-[#142018] rounded-full hover:bg-[#EEF2E8] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="lg:hidden border-t border-[#E6EBE1] bg-white px-4 py-3 flex flex-col gap-1 animate-fm-fade-in" aria-label="Mobile">
          <form
            onSubmit={handleHeaderSearch}
            className="sm:hidden flex items-center bg-[#F1F4EC] border border-[#E3E8DC] rounded-full px-3.5 py-2 mb-2"
          >
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search Ofada rice, palm oil, crayfish..."
              aria-label="Search products"
              className="w-full text-xs bg-transparent text-[#142018] placeholder:text-[#6E7A71] focus:outline-none"
            />
            <button type="submit" aria-label="Submit search" className="text-[#166534] ml-2">
              <Search className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'shop' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Shop all foodstuff
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'categories' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() =>
              go(userProfile?.role === 'seller' ? { page: 'seller-dashboard' } : { page: 'seller-register' })
            }
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Sell on {brandName}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'bulk-orders' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Bulk &amp; event quotes
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'track-order' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Track an order
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'info', slug: 'about' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'info', slug: 'contact' })}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => go(accountRoute)}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            {accountLabel}
          </button>
          {userProfile && (
            <button
              type="button"
              onClick={() => go({ page: 'customer-dashboard', tab: 'orders' })}
              className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
            >
              My orders
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
