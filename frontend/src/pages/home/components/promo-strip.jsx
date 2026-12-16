import React, { useState } from 'react';
import { Tag, Truck, Banknote, Copy, Check } from 'lucide-react';
import { useSettings } from '../../../context/SettingsContext.jsx';

export const PromoStrip = () => {
  const { settings } = useSettings();
  const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 999);
  const promoCode = settings?.firstOrderPromoCode || 'FIRST10';
  const promoDiscountPct = Number(settings?.firstOrderDiscountPercent ?? 10);
  const currencySymbol = settings?.currencySymbol || '₹';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(promoCode).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-brand-gold-tint border border-brand-gold/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-brand-gold-dark shrink-0 shadow-2xs">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-brand-text-display">{promoDiscountPct}% off</h3>
              <p className="text-xs text-brand-text-muted">
                Your first order with <strong className="text-brand-emerald">{promoCode}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-gloss-subtle inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-brand-sand text-xs font-bold text-brand-emerald hover:bg-brand-emerald-tint transition-colors cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-brand-sand flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-brand-emerald-tint flex items-center justify-center text-brand-emerald shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-text-display">Free delivery</h3>
            <p className="text-xs text-brand-text-muted">On every order over {currencySymbol}{freeShippingThreshold}</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-brand-sand flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-brand-emerald-tint flex items-center justify-center text-brand-emerald shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-text-display">Pay on delivery</h3>
            <p className="text-xs text-brand-text-muted">Cash on Delivery is available</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PromoStrip;
