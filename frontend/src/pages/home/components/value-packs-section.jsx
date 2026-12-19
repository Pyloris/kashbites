import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBag, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button } from '../../../components/ui/index.js';
import { useCart } from '../../../context/CartContext.jsx';
import { useSettings } from '../../../context/SettingsContext.jsx';
import { getProductSlug } from '../../../helpers/helpers.js';

export const ValuePacksSection = ({ products = [], onSelectProduct }) => {
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 999);
  const currencySymbol = settings?.currencySymbol || '₹';
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const packCards = useMemo(() => {
    return products.slice(0, 3).map((p) => {
      const weights = Array.isArray(p.netWeights) ? p.netWeights : [];
      const selectedWeight =
        weights.find(
          (nw) =>
            nw.tag ||
            Number(nw.price) >= freeShippingThreshold ||
            /1kg|2kg|family|value|bulk|combo/i.test(String(nw.weight))
        ) || weights[0];

      const price = Number(selectedWeight?.price ?? p.price ?? 0);
      const orig = Number(
        selectedWeight?.originalPrice ?? p.originalPrice ?? Math.round(price * 1.25)
      );
      const pct = orig > price ? Math.round(((orig - price) / orig) * 100) : 0;
      const savingsAmount = Math.max(0, orig - price);
      const packs = Math.max(1, Number(selectedWeight?.packs ?? 1));
      const perPack = Math.round(price / packs);
      const weightLabel = selectedWeight?.weight;

      return {
        key: `${p._id}-${weightLabel || 'default'}`,
        product: p,
        weightObj: selectedWeight,
        title: weightLabel ? `${p.name} · ${weightLabel}` : p.name,
        subtitle:
          packs > 1
            ? `${packs} packs · ${currencySymbol}${perPack} per pack${price >= freeShippingThreshold ? ' · Free Shipping' : ''}`
            : price >= freeShippingThreshold
            ? 'Ships free via Standard Shipping'
            : p.tagline,
        tag: selectedWeight?.tag || (pct > 0 ? `${pct}% off` : 'Value Pack'),
        price,
        originalPrice: orig,
        savingsAmount,
        savingsPct: pct,
        image:
          (Array.isArray(selectedWeight?.images) && selectedWeight.images[0]) ||
          p.primaryImage ||
          p.images?.[0],
      };
    });
  }, [products, freeShippingThreshold, currencySymbol]);

  const syncActiveSlide = () => {
    const el = trackRef.current;
    if (!el || packCards.length <= 1) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const progress = Math.min(1, Math.max(0, el.scrollLeft / maxScroll));
    setActiveIndex(Math.round(progress * (packCards.length - 1)));
  };

  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [packCards.length]);

  const scrollToSlide = (idx) => {
    const el = trackRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(packCards.length - 1, idx));
    const cardEl = el.children[clamped];
    if (cardEl) {
      el.scrollTo({ left: cardEl.offsetLeft, behavior: 'smooth' });
    }
    setActiveIndex(clamped);
  };

  if (packCards.length === 0) return null;

  return (
    <section id="packs" className="py-14 bg-brand-emerald-deep text-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-gold-bright mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Value Harvest Packs</span>
            </span>
            <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold text-white">
              Buy more, pay less
            </h2>
            <p className="text-xs text-brand-sand-light mt-1">
              Larger harvest packs with lower per-gram pricing and free Standard Shipping over {currencySymbol}{freeShippingThreshold}.
            </p>
          </div>

          {packCards.length > 1 && (
            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => scrollToSlide(activeIndex - 1)}
                disabled={activeIndex <= 0}
                aria-label="Previous pack"
                className="w-8 h-8 rounded-full border border-white/25 bg-white/10 text-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSlide(activeIndex + 1)}
                disabled={activeIndex >= packCards.length - 1}
                aria-label="Next pack"
                className="w-8 h-8 rounded-full border border-white/25 bg-white/10 text-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div
          ref={trackRef}
          onScroll={syncActiveSlide}
          className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 md:pb-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {packCards.map((card) => (
            <div
              key={card.key}
              className="w-[84%] sm:w-[60%] md:w-auto shrink-0 snap-start bg-white text-brand-text-display rounded-2xl border border-brand-gold/30 overflow-hidden shadow-lg hover:shadow-xl transition-shadow flex flex-col justify-between"
            >
              <div
                onClick={() => onSelectProduct?.(getProductSlug(card.product))}
                className="cursor-pointer"
              >
                <div className="relative aspect-square bg-brand-canvas/60 overflow-hidden border-b border-brand-sand">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <Badge variant="gold" size="sm">
                      {card.tag}
                    </Badge>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-2">
                  <h3 className="font-serif-brand text-lg font-bold text-brand-text-display leading-snug line-clamp-1">
                    {card.title}
                  </h3>
                  <p className="text-xs text-brand-text-muted line-clamp-2">{card.subtitle}</p>
                  {card.savingsAmount > 0 && (
                    <div className="pt-0.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-gold-tint border border-brand-gold/40 text-brand-emerald-darker text-[11px] font-bold">
                        You save {currencySymbol}{card.savingsAmount} ({card.savingsPct}% off)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-brand-sand flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-lg font-bold text-brand-emerald">
                    ₹{card.price}
                  </span>
                  {card.originalPrice > card.price && (
                    <span className="font-mono text-xs text-brand-text-subtle line-through ml-2">
                      ₹{card.originalPrice}
                    </span>
                  )}
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  className="btn-gloss"
                  leftIcon={<ShoppingBag className="w-4 h-4" />}
                  onClick={() => addToCart(card.product, card.weightObj?.weight, 1)}
                >
                  Add to cart
                </Button>
              </div>
            </div>
          ))}
        </div>

        {packCards.length > 1 && (
          <div className="flex md:hidden items-center justify-center gap-1.5 mt-4">
            {packCards.map((card, idx) => (
              <button
                key={`dot-${card.key}`}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`View pack ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  activeIndex === idx ? 'w-6 bg-brand-gold-bright' : 'w-1.5 bg-white/35'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ValuePacksSection;
