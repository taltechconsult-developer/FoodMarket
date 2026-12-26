import React from 'react';
import { Printer, X } from 'lucide-react';
import { ORDER_PHONE_PRIMARY, ORDER_PHONE_SECONDARY, formatDate, formatNaira } from '../lib/constants.ts';
import type { Order, PlatformSettings, SubOrder } from '../types/marketplace.ts';

interface OrderReceiptModalProps {
  order: Order;
  subOrders: SubOrder[];
  settings: PlatformSettings;
  onClose: () => void;
}

const PAYMENT_METHOD_LABEL: Record<Order['paymentMethod'], string> = {
  bank_transfer: 'Direct Bank Transfer',
  paystack: 'Paystack Online',
  card: 'Card Payment',
};

export function OrderReceiptModal({
  order,
  subOrders,
  settings,
  onClose,
}: OrderReceiptModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt for order ${order.orderNumber}`}
    >
      <div
        id="fm-printable-receipt"
        className="w-full max-w-2xl bg-white rounded-2xl border border-[#E4E7E2] shadow-xl overflow-hidden my-auto"
      >
        <div className="fm-no-print flex items-center justify-between gap-3 px-6 py-3.5 bg-[#F8F9F7] border-b border-[#E4E7E2]">
          <p className="text-xs font-semibold text-[#526056]">Order Receipt Preview</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D]"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-1.5 text-[#526056] hover:text-[#142018] rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6 text-[#142018]">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E4E7E2]">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#14532D]">
                {settings.brandName}
              </h2>
              <p className="text-xs text-[#526056] mt-0.5">{settings.tagline}</p>
              <p className="text-xs text-[#526056] mt-1 font-mono tabular-nums">
                {ORDER_PHONE_PRIMARY} · {ORDER_PHONE_SECONDARY}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B776F]">
                Official Order Receipt
              </p>
              <p className="font-mono text-base font-bold text-[#142018] mt-0.5">
                {order.orderNumber}
              </p>
              <p className="text-xs text-[#526056] mt-0.5">
                Issued: {formatDate(order.createdAt)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B776F] mb-1">
                Deliver To
              </p>
              <p className="font-semibold text-[#142018]">{order.customerName}</p>
              <p className="text-[#3F4D43]">{order.deliveryAddress}</p>
              <p className="text-[#3F4D43]">
                {order.city}, {order.state}
              </p>
              <p className="font-mono text-[#526056] tabular-nums">{order.customerPhone}</p>
              {order.deliveryDate && (
                <p className="pt-1 text-[#14532D] font-medium">
                  Scheduled: {order.deliveryDate}
                  {order.deliverySlot ? ` · ${order.deliverySlot}` : ''}
                </p>
              )}
            </div>

            <div className="bg-[#F8F9F7] border border-[#E4E7E2] rounded-xl p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B776F] mb-1">
                Payment Details
              </p>
              <p>
                Method: <strong className="text-[#142018]">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</strong>
              </p>
              <p>
                Reference: <strong className="font-mono text-[#142018]">{order.paymentReference}</strong>
              </p>
              <p>
                Payment status:{' '}
                <strong className={order.paymentStatus === 'paid' ? 'text-[#166534] uppercase' : 'text-[#B45309] uppercase'}>
                  {order.paymentStatus}
                </strong>
              </p>
              <p>
                Order status: <strong className="uppercase text-[#142018]">{order.status}</strong>
              </p>
              {order.senderName && (
                <p className="text-[#526056]">Sender: {order.senderName}</p>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-[#E4E7E2] rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-[#F8F9F7] text-[#526056] text-left border-b border-[#E4E7E2]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Item</th>
                  <th className="px-3 py-2.5 font-medium">Vendor</th>
                  <th className="px-3 py-2.5 font-medium text-right">Qty</th>
                  <th className="px-3 py-2.5 font-medium text-right">Unit</th>
                  <th className="px-4 py-2.5 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFE9]">
                {subOrders.flatMap((sub) =>
                  sub.items.map((item, idx) => (
                    <tr key={`${sub.id}-${idx}`}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-[#142018]">{item.name}</p>
                        <p className="text-[11px] text-[#6B776F]">{item.unit}</p>
                      </td>
                      <td className="px-3 py-2.5 text-[#526056]">{sub.sellerName}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{item.quantity}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatNaira(item.price)}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums">
                        {formatNaira(item.lineTotal)}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <dl className="w-full sm:w-72 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#526056]">Items subtotal</dt>
                <dd className="font-mono tabular-nums">{formatNaira(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#526056]">
                  Delivery{order.deliveryZone ? ` (${order.deliveryZone})` : ''}
                </dt>
                <dd className="font-mono tabular-nums">{formatNaira(order.deliveryFee)}</dd>
              </div>
              {order.discountAmount && order.discountAmount > 0 ? (
                <div className="flex justify-between text-[#166534]">
                  <dt>Discount{order.promoCode ? ` (${order.promoCode})` : ''}</dt>
                  <dd className="font-mono tabular-nums">−{formatNaira(order.discountAmount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between pt-2.5 border-t border-[#E4E7E2] text-sm font-bold text-[#142018]">
                <dt>Total</dt>
                <dd className="font-mono tabular-nums">{formatNaira(order.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-[#ECEFE9] text-[11px] text-[#6B776F] flex flex-wrap justify-between gap-2">
            <span>Thank you for shopping with {settings.brandName}.</span>
            <span>Support: {settings.supportEmail}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
