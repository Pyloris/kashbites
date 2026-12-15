import React from 'react';
import { Mountain, Sun, Sparkles, Utensils, Coffee, Cookie, IceCream, Salad, Blend } from 'lucide-react';

const DEFAULT_HIGHLIGHTS = [
  {
    title: 'Glacier-fed valleys',
    description: 'Orchards in Shopian and Pulwama, about 1,800 m above sea level.',
  },
  {
    title: 'Cured in the sun',
    description: 'Dried slowly in autumn sunshine, with no artificial dehydrators.',
  },
  {
    title: 'Never bleached',
    description: 'The natural colour of the harvest, left exactly as nature grew it.',
  },
];

const DEFAULT_USAGE_WAYS = [
  { title: 'Snacks', description: 'Straight from the pouch' },
  { title: 'Breakfast', description: 'Over oats or muesli' },
  { title: 'Smoothies', description: 'Blended in with fruit' },
  { title: 'Baking', description: 'In cakes and cookies' },
  { title: 'Desserts', description: 'On kheer or ice cream' },
  { title: 'Cooking', description: 'In salads and curries' },
];

const HIGHLIGHT_ICONS = [Mountain, Sun, Sparkles];
const USAGE_ICONS = [Utensils, Coffee, Blend, Cookie, IceCream, Salad];

export const ProductHighlights = ({ product }) => {
  const highlights =
    Array.isArray(product?.highlights) && product.highlights.length > 0
      ? product.highlights
      : DEFAULT_HIGHLIGHTS;

  const usageWays =
    Array.isArray(product?.usageWays) && product.usageWays.length > 0
      ? product.usageWays
      : DEFAULT_USAGE_WAYS;

  return (
    <>
      {/* What makes it different */}
      <section className="mt-12 pt-10 border-t border-brand-sand">
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display mb-6">
          What makes {product?.name || 'our Kashmir harvest'} different
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {highlights.map((item, idx) => {
            const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
            return (
              <div
                key={`${item.title}-${idx}`}
                className="bg-white rounded-2xl border border-brand-sand p-5 space-y-2.5 shadow-2xs"
              >
                <div className="w-9 h-9 rounded-xl bg-brand-emerald-tint flex items-center justify-center text-brand-emerald">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
                  {item.title}
                </h3>
                <p className="text-xs text-brand-text-muted leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* One pouch, six easy ways to enjoy it */}
      <section className="mt-12 pt-10 border-t border-brand-sand">
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display mb-6">
          One pouch, {usageWays.length} easy ways to enjoy it
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {usageWays.map((way, idx) => {
            const Icon = USAGE_ICONS[idx % USAGE_ICONS.length];
            return (
              <div
                key={`${way.title}-${idx}`}
                className="bg-white rounded-xl border border-brand-sand p-4 space-y-2 shadow-2xs"
              >
                <div className="w-8 h-8 rounded-lg bg-brand-gold-tint flex items-center justify-center text-brand-gold-dark">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold text-brand-text-display">{way.title}</h3>
                <p className="text-[11px] text-brand-text-muted leading-snug">
                  {way.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
};

export default ProductHighlights;
