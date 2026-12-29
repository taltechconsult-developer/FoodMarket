import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import {
  LAGOS_DELIVERY_ZONES,
  ORDER_PHONE_PRIMARY,
  ORDER_PHONE_SECONDARY,
  WHATSAPP_CHANNEL_URL,
  formatNaira,
} from '../lib/constants.ts';
import type { PlatformSettings, Product, PromoCode } from '../types/marketplace.ts';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface SupportChatWidgetProps {
  settings: PlatformSettings;
  products: Product[];
  promoCodes: PromoCode[];
}

const STARTER_QUESTIONS = [
  'What does the Stone-Free Ofada Rice contain?',
  'How much is delivery to Lekki or Ikeja?',
  'Do you offer bulk prices or promo codes?',
  'How can I order directly by phone?',
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with', 'at', 'by', 'from',
  'is', 'are', 'was', 'were', 'be', 'do', 'does', 'did', 'can', 'could', 'would', 'should',
  'will', 'what', 'which', 'who', 'where', 'when', 'how', 'why', 'much', 'many', 'cost',
  'price', 'prices', 'contain', 'contains', 'ingredients', 'about', 'tell', 'me', 'you',
  'your', 'have', 'sell', 'stock', 'available', 'buy', 'get', 'want', 'need', 'order',
  'please', 'pls', 'kindly', 'hi', 'hello', 'hey', 'good', 'there', 'this', 'that', 'it',
]);

function buildLocalSupportReply(
  rawQuery: string,
  settings: PlatformSettings,
  products: Product[],
  promoCodes: PromoCode[],
): string {
  const q = rawQuery.toLowerCase().trim();
  const brand = settings.brandName || 'FoodMarkets';
  const phoneLine = `Call or WhatsApp us on ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY}`;

  // Greeting only
  if (/^(hi|hello|hey|good\s+(morning|afternoon|evening)|howdy|sannu|eku\s+\w+)[!. ]*$/i.test(q)) {
    return `Hello! Welcome to ${brand}. I can help with product prices and details, Lagos delivery fees, active promo codes, bulk pricing, or bank transfer info. What would you like to know?\n\n${phoneLine}.`;
  }

  // Contact / phone / WhatsApp / channel
  if (/(phone|call|number|whatsapp|channel|contact|reach|speak|human|agent|support line|direct)/i.test(q)) {
    return `You can reach ${brand} directly on:\n• Primary line / WhatsApp: ${ORDER_PHONE_PRIMARY}\n• Secondary line: ${ORDER_PHONE_SECONDARY}\n• Email: ${settings.supportEmail}\n• WhatsApp Channel (fresh drops & deals): ${WHATSAPP_CHANNEL_URL}`;
  }

  // Delivery fees & Lagos zones
  if (/(deliver|delivery|shipping|dispatch|lekki|ajah|ikeja|yaba|surulere|gbagada|ogba|maryland|magodo|festac|ikorodu|badagry|victoria island|\bvi\b|ikoyi|mainland|island|interstate|outside lagos|abuja|ogun|ibadan)/i.test(q)) {
    const matchedZones = LAGOS_DELIVERY_ZONES.filter((z) => {
      if (z.cities.some((c) => q.includes(c.toLowerCase()))) return true;
      if (z.id === 'island' && (q.includes(' vi') || q.startsWith('vi') || q.includes('island'))) return true;
      if (z.id === 'mainland' && q.includes('mainland')) return true;
      if (z.id === 'lekki-ajah' && (q.includes('lekki') || q.includes('ajah'))) return true;
      if (z.id === 'ikorodu' && q.includes('ikorodu')) return true;
      if (z.id === 'outskirts' && q.includes('badagry')) return true;
      if (z.id === 'interstate' && /(interstate|outside lagos|abuja|ogun|ibadan|port harcourt|kano)/i.test(q)) return true;
      return false;
    });

    const zonesToShow = matchedZones.length > 0 ? matchedZones : LAGOS_DELIVERY_ZONES;
    const zoneLines = zonesToShow
      .map((z) => {
        const areas = z.cities.length > 0 ? ` (${z.cities.slice(0, 4).join(', ')}${z.cities.length > 4 ? '...' : ''})` : '';
        return `• ${z.label}${areas}: ${formatNaira(z.fee)}`;
      })
      .join('\n');

    return `Here are ${brand}'s delivery rates:\n${zoneLines}\n\nOrders from ${formatNaira(settings.freeDeliveryThreshold)} and above qualify for FREE Lagos delivery. ${settings.deliveryPolicy ? `\n${settings.deliveryPolicy}` : ''}\n\n${phoneLine} to arrange urgent delivery.`;
  }

  // Promo codes / discounts
  if (/(promo|code|coupon|discount|welcome5|offer|deal|save)/i.test(q) && !/(bulk|wholesale|event|party|cater)/i.test(q)) {
    const activePromos = promoCodes.filter((p) => p.active);
    if (activePromos.length > 0) {
      const promoLines = activePromos
        .slice(0, 5)
        .map((p) => `• ${p.code}: ${p.description}`)
        .join('\n');
      return `Active promo codes on ${brand}:\n${promoLines}\n\nEnter your code at checkout before making payment. Also follow our WhatsApp Channel for flash deals: ${WHATSAPP_CHANNEL_URL}`;
    }
    return `You can check our Special Offers section in the shop for current discounts, or follow our WhatsApp Channel for fresh weekly deals: ${WHATSAPP_CHANNEL_URL}`;
  }

  // Bulk / wholesale / event orders
  if (/(bulk|wholesale|event|wedding|party|cater|restaurant|bag|bags|resell|quote)/i.test(q)) {
    const bulkItems = products.filter((p) => p.bulkMinQty && p.bulkPrice).slice(0, 4);
    const bulkLines = bulkItems
      .map((p) => `• ${p.name}: ${formatNaira(p.bulkPrice!)} each (min ${p.bulkMinQty} ${p.unit}s)`)
      .join('\n');
    return `Yes! ${brand} offers bulk and wholesale discounts for homes, events, restaurants, and caterers.\n${bulkLines ? `\nSample bulk tiers:\n${bulkLines}\n` : ''}\nSubmit your list on our Bulk & Event Quotes page, or ${phoneLine} for a custom quote.`;
  }

  // Payment / bank transfer / Paystack
  if (/(pay|payment|transfer|bank|account|paystack|card|proof|receipt|pos|cash|cod)/i.test(q)) {
    const hasBank = settings.bankName && settings.accountNumber && settings.accountName;
    const bankDetails = hasBank
      ? `\n\nDirect Bank Transfer details:\n• Bank: ${settings.bankName}\n• Account Name: ${settings.accountName}\n• Account Number: ${settings.accountNumber}`
      : '';
    return `We accept Direct Bank Transfer (upload your transfer proof right after checkout for fast confirmation) and Paystack online checkout.${bankDetails}\n\nNeed help confirming a transfer? ${phoneLine}.`;
  }

  // Order tracking
  if (/(track|where is my order|status|my order|receipt|fm-)/i.test(q)) {
    return `To track your order, open the "Track an order" page from the menu and enter your order number (e.g., FM-2026-XXXXXX) — or sign in to view your full order history and printable receipt.\n\nFor live dispatch updates, ${phoneLine}.`;
  }

  // Product catalog search
  const tokens = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  if (tokens.length > 0) {
    const scored = products
      .map((p) => {
        const nameL = p.name.toLowerCase();
        const categoryL = (p.categoryName || '').toLowerCase();
        const unitL = (p.unit || '').toLowerCase();
        const descL = (p.description || '').toLowerCase();
        const sellerL = (p.sellerName || '').toLowerCase();
        let score = 0;

        for (const t of tokens) {
          if (nameL.includes(t)) score += 6;
          else if (categoryL.includes(t)) score += 3;
          else if (descL.includes(t)) score += 2;
          else if (unitL.includes(t) || sellerL.includes(t)) score += 1;
        }
        return { product: p, score };
      })
      .filter((entry) => entry.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (scored.length > 0) {
      const itemsText = scored
        .map(({ product: p }) => {
          const bulkNote =
            p.bulkMinQty && p.bulkPrice
              ? ` | Bulk: ${formatNaira(p.bulkPrice)} (min ${p.bulkMinQty})`
              : '';
          const stockNote = p.stock > 0 ? 'In stock' : 'Currently out of stock';
          const shortDesc = (p.description || '').trim().slice(0, 180);
          return `• ${p.name} — ${formatNaira(p.price)} (${p.unit})${bulkNote}\n  Seller: ${p.sellerName} · ${stockNote}${shortDesc ? `\n  ${shortDesc}${p.description && p.description.length > 180 ? '...' : ''}` : ''}`;
        })
        .join('\n\n');

      return `Here is what I found in our ${brand} catalog:\n\n${itemsText}\n\nReady to order? Add to cart on the site or ${phoneLine}.`;
    }
  }

  // Fallback mentioning bulk/promo if both were in the query
  if (/(promo|code|discount|offer)/i.test(q)) {
    const activePromos = promoCodes.filter((p) => p.active);
    const promoText = activePromos.length
      ? activePromos.map((p) => `${p.code} (${p.description})`).join(', ')
      : 'check our Special Offers section';
    return `We offer bulk pricing on selected bags/packs as well as promo codes: ${promoText}.\n\nAsk about a specific item (like Ofada rice, catfish, honey beans, or palm oil) or ${phoneLine}.`;
  }

  // Friendly general fallback
  const popular = products.slice(0, 4).map((p) => `${p.name} (${formatNaira(p.price)})`).join(', ');
  return `I'm happy to help! You can ask me about:\n• Any product price or details (e.g., ${popular})\n• Lagos delivery fees (free over ${formatNaira(settings.freeDeliveryThreshold)})\n• Promo codes, bulk quotes & bank transfer instructions\n• Order tracking\n\nFor direct orders or quick help, ${phoneLine} or follow our WhatsApp Channel: ${WHATSAPP_CHANNEL_URL}`;
}

export function SupportChatWidget({ settings, products, promoCodes }: SupportChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! Welcome to ${settings.brandName}. Ask me about foodstuff items, what each product contains, Lagos delivery fees, promo codes, or bulk pricing — and whenever you're ready to order directly, I'll connect you to our phone lines.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [
            {
              ...prev[0],
              text: `Hello! Welcome to ${settings.brandName}. Ask me about foodstuff items, what each product contains, Lagos delivery fees, promo codes, or bulk pricing — and whenever you're ready to order directly, I'll connect you to our phone lines.`,
            },
          ]
        : prev,
    );
  }, [settings.brandName]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = scrollRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError('');
    setLoading(true);

    let replyText = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.slice(-16).map((m) => ({
            role: m.role,
            text: m.text.slice(0, 1200),
          })),
          context: {
            brandName: settings.brandName,
            freeDeliveryThreshold: settings.freeDeliveryThreshold,
            deliveryPolicy: settings.deliveryPolicy,
            promoCodes: promoCodes
              .filter((p) => p.active)
              .slice(0, 6)
              .map((p) => ({
                code: p.code,
                description: p.description,
              })),
            catalog: products.slice(0, 30).map((p) => ({
              name: p.name,
              unit: p.unit,
              price: p.price,
              ...(p.bulkMinQty ? { bulkMinQty: p.bulkMinQty } : {}),
              ...(p.bulkPrice ? { bulkPrice: p.bulkPrice } : {}),
              sellerName: p.sellerName,
              stock: p.stock,
              description: (p.description || '').slice(0, 360),
            })),
          },
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = (await response.json()) as { reply?: string };
        if (data.reply) {
          replyText = data.reply;
        }
      }
    } catch {
      // Static hosts (e.g. Netlify) or offline mode fall back to the local catalog responder below.
    }

    if (!replyText) {
      replyText = buildLocalSupportReply(text, settings, products, promoCodes);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: replyText,
      },
    ]);
    setLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open customer support chat"
          className="fixed bottom-5 lg:bottom-6 right-4 sm:right-6 z-40 inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#14532D] rounded-full shadow-lg hover:bg-[#166534] hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Ask support</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label={`${settings.brandName} customer support chat`}
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:w-[390px] max-h-[82vh] h-[540px] bg-white border border-[#D4DAD0] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fm-chat-in"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-[#14532D] text-white flex items-start justify-between gap-3 shrink-0">
            <div>
              <h2 className="font-display text-base font-semibold leading-tight">
                {settings.brandName} Support
              </h2>
              <p className="text-xs text-white/80 mt-0.5">
                Instant answers · Orders & delivery help
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#F8F9F7]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#166534] text-white rounded-br-md'
                      : 'bg-white border border-[#E4E7E2] text-[#142018] rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-medium text-[#6B776F]">Quick questions</p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="text-left text-xs px-3 py-1.5 bg-white border border-[#D4DAD0] rounded-lg text-[#142018] hover:border-[#166534] hover:text-[#166534] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E4E7E2] text-[#526056] text-xs rounded-2xl rounded-bl-md px-3.5 py-2.5">
                  Checking {settings.brandName} catalog...
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs rounded-xl p-3 leading-relaxed"
              >
                {error}
              </div>
            )}
          </div>

          {/* Persistent direct order phone lines & WhatsApp channel */}
          <div className="px-4 py-2.5 bg-[#ECFDF3] border-t border-[#BBF7D0] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#14532D] font-medium inline-flex items-center gap-1">
                <Phone className="w-3 h-3 shrink-0" />
                Order:
              </span>
              <div className="flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                <a
                  href={`tel:${ORDER_PHONE_PRIMARY}`}
                  className="text-[#14532D] hover:underline"
                >
                  {ORDER_PHONE_PRIMARY}
                </a>
                <span className="text-[#86EFAC]" aria-hidden="true">|</span>
                <a
                  href={`tel:${ORDER_PHONE_SECONDARY}`}
                  className="text-[#14532D] hover:underline"
                >
                  {ORDER_PHONE_SECONDARY}
                </a>
              </div>
            </div>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#166534] hover:text-[#14532D] hover:underline whitespace-nowrap"
            >
              <MessageCircle className="w-3 h-3 shrink-0" />
              Join channel
            </a>
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#E4E7E2] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about prices, items, delivery over ${formatNaira(settings.freeDeliveryThreshold)}...`}
              aria-label="Type your inquiry"
              maxLength={1200}
              disabled={loading}
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#F8F9F7] border border-[#D4DAD0] rounded-xl text-[#142018] placeholder:text-[#7B877E] focus:outline-none focus:border-[#166534] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2.5 bg-[#166534] text-white rounded-xl hover:bg-[#14532D] transition-colors disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
