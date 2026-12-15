import React from 'react';
import { Check, Minus } from 'lucide-react';

const DEFAULT_COMPARISON_POINTS = [
  { feature: 'Grown in Kashmir', kashbites: true, marketBrand: false },
  { feature: 'Bought direct from growers', kashbites: true, marketBrand: false },
  { feature: 'No chemical bleach', kashbites: true, marketBrand: false },
  { feature: 'No added preservatives', kashbites: true, marketBrand: false },
  { feature: 'Packed at source in Kashmir', kashbites: true, marketBrand: false },
];

export const ComparisonTable = ({ product }) => {
  const rows =
    Array.isArray(product?.comparisonPoints) && product.comparisonPoints.length > 0
      ? product.comparisonPoints
      : DEFAULT_COMPARISON_POINTS;

  return (
    <section className="mt-12 pt-10 border-t border-brand-sand">
      <div className="mb-6">
        <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
          Why people switch to KashBites
        </h2>
        <p className="text-xs text-brand-text-muted mt-1">
          The same name on the label, a very different harvest inside.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-brand-sand overflow-hidden shadow-2xs">
        <div className="grid grid-cols-12 bg-brand-canvas/60 border-b border-brand-sand text-[11px] font-bold uppercase tracking-wider text-brand-text-muted px-4 sm:px-6 py-3">
          <div className="col-span-6 sm:col-span-8">Standard</div>
          <div className="col-span-3 sm:col-span-2 text-center text-brand-emerald">KashBites</div>
          <div className="col-span-3 sm:col-span-2 text-center">Typical Brand</div>
        </div>

        <div className="divide-y divide-brand-sand/60">
          {rows.map((row, idx) => (
            <div
              key={`${row.feature}-${idx}`}
              className="grid grid-cols-12 items-center px-4 sm:px-6 py-3.5 text-xs"
            >
              <div className="col-span-6 sm:col-span-8 font-semibold text-brand-text-display">
                {row.feature}
              </div>
              <div className="col-span-3 sm:col-span-2 flex justify-center">
                {row.kashbites !== false ? (
                  <span className="w-6 h-6 rounded-full bg-brand-emerald text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <Minus className="w-4 h-4 text-brand-text-subtle" />
                )}
              </div>
              <div className="col-span-3 sm:col-span-2 flex justify-center">
                {row.marketBrand ? (
                  <span className="w-6 h-6 rounded-full bg-brand-sand text-brand-text-display flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <Minus className="w-4 h-4 text-brand-text-subtle" />
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 sm:px-6 py-2.5 bg-brand-canvas/40 border-t border-brand-sand text-[11px] text-brand-text-subtle">
          A dash means it is not always the case or not stated on the pack.
        </div>
      </div>
    </section>
  );
};

export default ComparisonTable;
