import React from 'react';
import { Mountain, CheckCircle2, PackageCheck, Plane } from 'lucide-react';

const JOURNEY_STEPS = [
  {
    icon: Mountain,
    title: 'Grown in the valley',
    description: 'Orchards in Shopian, Pulwama and Ganderbal.',
  },
  {
    icon: CheckCircle2,
    title: 'Chosen with care',
    description: 'Selected for quality, flavour and texture.',
  },
  {
    icon: PackageCheck,
    title: 'Sealed at source',
    description: 'Packed in Kashmir, so freshness stays in.',
  },
  {
    icon: Plane,
    title: 'At your door in 3-15 days',
    description: 'Sent out by express air.',
  },
];

export const OrchardJourney = () => {
  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-7">
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-gold-dark block mb-1">
          Direct Provenance
        </span>
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
          From our orchards to your kitchen
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {JOURNEY_STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="bg-white rounded-2xl border border-brand-sand p-5 space-y-3 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-brand-emerald-tint flex items-center justify-center text-brand-emerald">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-mono text-xs font-bold text-brand-gold-dark">
                  0{idx + 1}
                </span>
              </div>
              <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
                {step.title}
              </h3>
              <p className="text-xs text-brand-text-muted leading-relaxed">
                {step.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default OrchardJourney;
