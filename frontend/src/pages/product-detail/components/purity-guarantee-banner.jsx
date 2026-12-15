import React from 'react';
import { ShieldCheck, ArrowUp } from 'lucide-react';
import { Button } from '../../../components/ui/index.js';

export const PurityGuaranteeBanner = () => {
  const scrollToBuy = () => {
    const el = document.getElementById('buy');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="mt-12 rounded-2xl bg-brand-emerald text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm">
      <div className="flex items-start sm:items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-brand-gold-bright shrink-0">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-serif-brand text-xl sm:text-2xl font-bold">
            Not pure? We replace it.
          </h2>
          <p className="text-xs text-brand-sand-light mt-1">
            Every order is covered by our 100% purity replacement guarantee.
          </p>
        </div>
      </div>

      <Button
        variant="secondary"
        size="md"
        leftIcon={<ArrowUp className="w-4 h-4" />}
        onClick={scrollToBuy}
        className="shrink-0 bg-brand-gold text-brand-emerald-darker hover:bg-brand-gold-bright border-0 font-bold"
      >
        Choose your pack
      </Button>
    </section>
  );
};

export default PurityGuaranteeBanner;
