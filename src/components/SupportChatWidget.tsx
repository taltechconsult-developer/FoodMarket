import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import { ORDER_PHONE_PRIMARY, ORDER_PHONE_SECONDARY, WHATSAPP_CHANNEL_URL, formatNaira } from '../lib/constants.ts';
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

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            `Could not reach support right now. Please call ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY}.`,
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to send message right now. Please call ${ORDER_PHONE_PRIMARY} or ${ORDER_PHONE_SECONDARY}.`,
      );
    } finally {
      setLoading(false);
    }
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
