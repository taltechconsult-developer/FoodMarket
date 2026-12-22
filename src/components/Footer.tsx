import React from 'react';
import type { AppRoute, PlatformSettings } from '../types/marketplace.ts';

interface FooterProps {
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="bg-white border-t border-[#E4E7E2] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <p className="font-display text-lg font-bold text-[#14532D] mb-3">
              {settings.brandName}
            </p>
            <p className="text-sm text-[#526056] leading-relaxed mb-4">
              {settings.tagline}
            </p>
            <p className="text-xs text-[#6B776F]">
              {settings.supportEmail}
            </p>
            <p className="text-xs text-[#6B776F] mt-1 tabular-nums">
              {settings.supportPhone}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#142018] mb-3">Marketplace</p>
            <ul className="space-y-2 text-sm text-[#526056]">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'shop' })} className="hover:text-[#166534] transition-colors">
                  Shop all foodstuff
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'categories' })} className="hover:text-[#166534] transition-colors">
                  Browse categories
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'shop', filter: 'offers' })} className="hover:text-[#166534] transition-colors">
                  Special offers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'seller-register' })} className="hover:text-[#166534] transition-colors">
                  Become a seller
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#142018] mb-3">Customer Care</p>
            <ul className="space-y-2 text-sm text-[#526056]">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'customer-dashboard', tab: 'orders' })} className="hover:text-[#166534] transition-colors">
                  Track my orders
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'about' })} className="hover:text-[#166534] transition-colors">
                  About us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'contact' })} className="hover:text-[#166534] transition-colors">
                  Contact us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'faq' })} className="hover:text-[#166534] transition-colors">
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#142018] mb-3">Policies</p>
            <ul className="space-y-2 text-sm text-[#526056]">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'terms' })} className="hover:text-[#166534] transition-colors">
                  Terms and conditions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'privacy' })} className="hover:text-[#166534] transition-colors">
                  Privacy policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'refund-policy' })} className="hover:text-[#166534] transition-colors">
                  Refund policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#ECEFE9] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6B776F]">
          <p>© {new Date().getFullYear()} {settings.brandName}. Lagos, Nigeria.</p>
          <p>Prices shown in Nigerian Naira (₦). Payments secured with Paystack.</p>
        </div>
      </div>
    </footer>
  );
}
