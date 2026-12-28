import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { ORDER_PHONE_PRIMARY, ORDER_PHONE_SECONDARY, WHATSAPP_CHANNEL_URL, isSafeUrl } from '../lib/constants.ts';
import type { AppRoute, PlatformSettings } from '../types/marketplace.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface FooterProps {
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#142018] text-white/90 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-1">
            <div className="inline-flex items-center gap-2.5 mb-3">
              {settings.logoUrl && isSafeUrl(settings.logoUrl) && (
                <span className="w-8 h-8 rounded-lg overflow-hidden bg-[#14532D] border border-white/15 shrink-0 block">
                  <img
                    src={settings.logoUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${settings.logoUrl.includes('foodmarket_logo_') ? 'object-cover scale-[1.24]' : 'object-contain'}`}
                  />
                </span>
              )}
              <p className="font-display text-xl font-bold tracking-tight text-white">
                {settings.brandName}
              </p>
            </div>
            <p className="text-sm text-white/70 leading-relaxed mb-5 max-w-xs">
              {settings.tagline}
            </p>
            <div className="space-y-1.5 text-xs text-white/70">
              <p>{settings.supportEmail}</p>
              <p className="text-[11px] uppercase tracking-wider text-white/50 pt-2">Order by phone</p>
              <div className="flex flex-col gap-1">
                <a
                  href={`tel:${ORDER_PHONE_PRIMARY}`}
                  className="inline-flex items-center gap-1.5 font-mono text-sm text-white hover:text-[#86EFAC] transition-colors tabular-nums w-fit"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  {ORDER_PHONE_PRIMARY}
                </a>
                <a
                  href={`tel:${ORDER_PHONE_SECONDARY}`}
                  className="inline-flex items-center gap-1.5 font-mono text-sm text-white hover:text-[#86EFAC] transition-colors tabular-nums w-fit"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  {ORDER_PHONE_SECONDARY}
                </a>
              </div>
              <div className="pt-3 flex flex-col gap-2">
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#ECFDF3] rounded-lg hover:bg-[#DCFCE7] transition-colors w-fit"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  Follow WhatsApp Channel
                </a>
                <PWAInstallButton brandName={settings.brandName} variant="footer" />
              </div>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-white tracking-[0.01em] mb-4">Marketplace</p>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'shop' })} className="hover:text-white transition-colors">
                  Shop all foodstuff
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'categories' })} className="hover:text-white transition-colors">
                  Browse categories
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'shop', filter: 'offers' })} className="hover:text-white transition-colors">
                  Special offers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'bulk-orders' })} className="hover:text-white transition-colors">
                  Bulk &amp; event quotes
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'seller-register' })} className="hover:text-white transition-colors">
                  Become a seller
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white tracking-[0.01em] mb-4">Customer Care</p>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'track-order' })} className="hover:text-white transition-colors">
                  Track an order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'customer-dashboard', tab: 'orders' })} className="hover:text-white transition-colors">
                  My order history
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'about' })} className="hover:text-white transition-colors">
                  About us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'contact' })} className="hover:text-white transition-colors">
                  Contact us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'faq' })} className="hover:text-white transition-colors">
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-white tracking-[0.01em] mb-4">Policies</p>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'terms' })} className="hover:text-white transition-colors">
                  Terms and conditions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'privacy' })} className="hover:text-white transition-colors">
                  Privacy policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ page: 'info', slug: 'refund-policy' })} className="hover:text-white transition-colors">
                  Refund policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/55">
          <p>© {new Date().getFullYear()} {settings.brandName}. Lagos, Nigeria.</p>
          <p>Prices shown in Nigerian Naira (₦) · Direct Bank Transfer &amp; Paystack accepted.</p>
        </div>
      </div>
    </footer>
  );
}
