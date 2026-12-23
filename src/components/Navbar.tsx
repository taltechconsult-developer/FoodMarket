import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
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

  const navLinkClass = (active: boolean) =>
    `relative text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 ${
      active
        ? 'text-[#166534] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#166534] after:rounded-full'
        : 'text-[#526056] hover:text-[#142018]'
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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E7E2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => go({ page: 'home' })}
          className="inline-flex items-center gap-2.5 font-display text-[1.3rem] font-bold tracking-[-0.02em] text-[#14532D] whitespace-nowrap shrink-0"
        >
          {logoUrl && isSafeUrl(logoUrl) && (
            <span className="w-8 h-8 rounded-lg overflow-hidden bg-[#14532D] shrink-0 block">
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

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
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
            onClick={() => go(accountRoute)}
            className={navLinkClass(
              route.page === 'auth' ||
                route.page === 'customer-dashboard' ||
                route.page === 'admin-dashboard',
            )}
          >
            {accountLabel}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532D] active:scale-[0.99] transition-all duration-150 whitespace-nowrap shrink-0 tabular-nums"
          >
            {cartCount > 0 ? `Cart (${cartCount})` : 'Cart'}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#142018] rounded-lg hover:bg-[#F2F4F0] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-[#E4E7E2] bg-white px-4 py-3 flex flex-col gap-1 animate-fm-fade-in" aria-label="Mobile">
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
            onClick={() => go(accountRoute)}
            className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#142018] rounded-lg hover:bg-[#F2F4F0]"
          >
            {accountLabel}
          </button>
          {userProfile && (
            <button
              type="button"
              onClick={() => go({ page: 'customer-dashboard', tab: 'orders' })}
              className="w-full text-left py-2.5 px-3 text-sm font-medium text-[#526056] rounded-lg hover:bg-[#F2F4F0]"
            >
              My orders
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
