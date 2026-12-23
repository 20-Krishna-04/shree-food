"use client";

import React, { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import {
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
  Banknote,
  Smartphone,
} from "lucide-react";

interface QRPaymentModalProps {
  orderId: string;
  amount: number;
  customerName: string;
  isRazorpayConfigured: boolean;
  onVerifyPayment: (payload: {
    order_id: string;
    provider_payment_id?: string;
    provider_order_id?: string;
    signature?: string;
    is_simulation?: boolean;
    payment_method?: "upi" | "cod" | "razorpay";
  }) => Promise<void>;
  isVerifying: boolean;
}

export default function QRPaymentModal({
  orderId,
  amount,
  customerName,
  onVerifyPayment,
  isVerifying,
}: QRPaymentModalProps) {
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [paymentMode, setPaymentMode] = useState<"upi" | "cod">("upi");
  const [utrNumber, setUtrNumber] = useState("");

  const upiId = process.env.NEXT_PUBLIC_UPI_ID || "shreefood@upi";
  const upiName = process.env.NEXT_PUBLIC_UPI_NAME || "Shree Food";
  const whatsappNumber = "919284366544";

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  // Dynamic UPI URI with exact payable amount and order reference
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    upiName
  )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order_${orderId.slice(0, 12)}`)}`;

  const qrSvgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    upiUri
  )}&margin=10`;

  const whatsappMessage = encodeURIComponent(
    `Hello ${upiName}, I have placed Order #${orderId.slice(0, 16)} for ${formatCurrency(
      amount
    )} (${customerName}).${
      paymentMode === "upi"
        ? ` Payment via UPI${utrNumber.trim() ? ` (UTR: ${utrNumber.trim()})` : ""}. Sharing screenshot here.`
        : " Payment mode: Cash on Delivery."
    }`
  );

  return (
    <div className="bg-white rounded-3xl border border-orange-200/80 shadow-2xl p-6 sm:p-8 max-w-lg mx-auto overflow-hidden">
      {/* Header */}
      <div className="text-center pb-5 border-b border-slate-100">
        <span className="inline-block px-3 py-1 bg-orange-100 text-orange-800 text-xs font-bold rounded-full uppercase tracking-wider mb-2">
          Confirm Your Order
        </span>
        <h2 className="font-display font-extrabold text-2xl text-navy">
          Choose Payment Method
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Pay directly via any UPI app or choose Cash on Delivery
        </p>
      </div>

      {/* Amount Display */}
      <div className="my-5 bg-cream/70 border border-orange-200/60 rounded-2xl p-4 text-center">
        <span className="text-xs uppercase tracking-wider font-semibold text-slate-500">
          Total Amount Payable
        </span>
        <div className="text-3xl sm:text-4xl font-extrabold text-navy font-display mt-0.5">
          {formatCurrency(amount)}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          Order ID: <span className="font-mono font-semibold">{orderId.slice(0, 16)}</span>
        </p>
      </div>

      {/* Method Tabs: UPI vs Cash on Delivery */}
      <div className="grid grid-cols-2 gap-2.5 p-1.5 bg-slate-100 rounded-2xl mb-5">
        <button
          type="button"
          onClick={() => setPaymentMode("upi")}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            paymentMode === "upi"
              ? "bg-white text-navy shadow-sm"
              : "text-slate-500 hover:text-navy"
          }`}
        >
          <QrCode className="w-4 h-4 text-primary" />
          <span>UPI QR / App</span>
        </button>
        <button
          type="button"
          onClick={() => setPaymentMode("cod")}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            paymentMode === "cod"
              ? "bg-white text-navy shadow-sm"
              : "text-slate-500 hover:text-navy"
          }`}
        >
          <Banknote className="w-4 h-4 text-emerald-600" />
          <span>Cash on Delivery</span>
        </button>
      </div>

      {paymentMode === "upi" ? (
        <>
          {/* Real PhonePe QR Code */}
          <div className="flex flex-col items-center justify-center py-4 bg-slate-50/70 rounded-2xl border border-slate-200/80 mb-5">
            <div className="relative p-2 bg-white rounded-2xl shadow-md border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/phonepe-qr.jpg"
                alt={`PhonePe QR Code — ${upiName}`}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = qrSvgUrl;
                }}
                className="w-56 sm:w-64 h-auto object-contain rounded-xl"
              />
            </div>

            <p className="mt-2.5 text-[11px] font-semibold text-slate-500">
              Pay exactly <strong className="text-navy">{formatCurrency(amount)}</strong> via PhonePe, GPay, Paytm, or BHIM
            </p>

            {/* UPI ID copy row */}
            <div className="mt-3 flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
              <span>UPI ID:</span>
              <span className="font-mono text-primary font-bold">{upiId}</span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="text-slate-400 hover:text-slate-700 ml-1"
                title="Copy UPI ID"
              >
                {copiedUpi ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Direct mobile UPI app button */}
            <a
              href={upiUri}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Open GPay / PhonePe / Paytm App</span>
            </a>
          </div>

          {/* Optional UTR input */}
          <div className="mb-4">
            <label
              htmlFor="upi-utr-input"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              UPI Transaction / UTR Number <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="upi-utr-input"
              type="text"
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value)}
              placeholder="e.g. 435612345678"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Confirm UPI payment button */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() =>
                onVerifyPayment({
                  order_id: orderId,
                  payment_method: "upi",
                  provider_payment_id: utrNumber.trim() || undefined,
                })
              }
              disabled={isVerifying}
              id="done-paid-btn"
              className="w-full py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary-hover text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isVerifying ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Confirming Order...</span>
                </div>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>I Have Paid — Confirm Order</span>
                </>
              )}
            </button>

            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Payment Screenshot on WhatsApp</span>
            </a>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 text-xs sm:text-sm text-emerald-900 space-y-1.5">
            <p className="font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Pay on Delivery
            </p>
            <p className="text-emerald-800/90 text-xs leading-relaxed">
              Please keep <strong>{formatCurrency(amount)}</strong> ready in cash or UPI when your hot food arrives. Our kitchen will start preparing your order as soon as you confirm.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onVerifyPayment({
                order_id: orderId,
                payment_method: "cod",
              })
            }
            disabled={isVerifying}
            id="confirm-cod-btn"
            className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/20 active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isVerifying ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Confirming Order...</span>
              </div>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                <span>Confirm Cash on Delivery Order</span>
              </>
            )}
          </button>

          <a
            href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>Also Notify Kitchen on WhatsApp</span>
          </a>
        </div>
      )}

      <p className="text-[11px] text-center text-slate-400 mt-5">
        Need help? Call or WhatsApp <strong className="text-slate-600">9284366544</strong>
      </p>
    </div>
  );
}
