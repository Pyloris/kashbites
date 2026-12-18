import React from 'react';
import { Truck, Banknote, ShieldCheck, Clock } from 'lucide-react';
import { useSettings } from '../../../context/SettingsContext.jsx';

export const TrustSection = () => {
  const { settings } = useSettings();
  const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 999);
  const currencySymbol = settings?.currencySymbol || '₹';
  const estimatedDays = (settings?.estimatedDeliveryDays || '3-15 business days').replace(/2[-–]3/g, '3-15');

  const TRUST_BAR_ITEMS = [
    {
      icon: Truck,
      title: 'Free delivery',
      subtitle: `On orders over ${currencySymbol}${freeShippingThreshold}`,
    },
    {
      icon: Banknote,
      title: 'Cash on Delivery',
      subtitle: 'Pay when it arrives',
    },
    {
      icon: ShieldCheck,
      title: 'Purity guarantee',
      subtitle: 'Or we replace it',
    },
    {
      icon: Clock,
      title: `${estimatedDays.replace(' business days', '-day')} delivery`,
      subtitle: 'Standard Shipping',
    },
  ];
  return (
    <section className="bg-white border-b border-brand-sand py-5 sm:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {TRUST_BAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-emerald-tint flex items-center justify-center text-brand-emerald shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-brand-text-display leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-brand-text-muted mt-0.5 truncate">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrustSection;
