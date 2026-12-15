import React from 'react';
import { ShieldCheck, Banknote, Truck, Award } from 'lucide-react';
import { appConfig } from '../../../config/app-config.js';

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    title: 'Purity guarantee',
    subtitle: 'Not pure? We replace it',
  },
  {
    icon: Banknote,
    title: 'Cash on Delivery',
    subtitle: 'Pay when it arrives',
  },
  {
    icon: Truck,
    title: '2-3 day delivery',
    subtitle: 'Sent by express air',
  },
  {
    icon: Award,
    title: 'FSSAI licensed',
    subtitle: `No. ${appConfig.brand.fssai.licenseNumber}`,
  },
];

export const TrustStrip = () => {
  return (
    <section className="mt-10 bg-white rounded-2xl border border-brand-sand p-4 sm:p-5 shadow-2xs">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-emerald-tint flex items-center justify-center text-brand-emerald shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-brand-text-display leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11px] text-brand-text-muted mt-0.5">{item.subtitle}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default TrustStrip;
