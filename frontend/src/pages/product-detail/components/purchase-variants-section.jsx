import React, { useMemo } from 'react';
import { ShoppingBag, Plus, Check, Image as ImageIcon } from 'lucide-react';
import { Button, Badge } from '../../../components/ui/index.js';
import { useCart } from '../../../context/CartContext.jsx';
import { useGetProductsQuery } from '../../../services/products.api.js';

const PurchaseVariantCard = ({ parentProduct, variant, productImageMap }) => {
  const { addPurchaseVariantToCart } = useCart();

  const items = useMemo(() => {
    if (Array.isArray(variant.linkedProducts) && variant.linkedProducts.length > 0) {
      return variant.linkedProducts;
    }
    return [];
  }, [variant.linkedProducts]);

  const originalPrice = Number(variant.originalPrice || 0);
  const discountedPrice = Number(variant.discountedPrice ?? originalPrice);
  const savings = Math.max(0, originalPrice - discountedPrice);
  const itemCount = items.length || 1;
  const ctaLabel =
    itemCount === 2
      ? `Add both to cart · ₹${discountedPrice}`
      : `Add ${itemCount} ${itemCount === 1 ? 'item' : 'items'} to cart · ₹${discountedPrice}`;

  return (
    <div className="bg-white rounded-2xl border border-brand-sand p-5 sm:p-7 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left: Product images separated by + */}
        <div className="lg:col-span-6 flex items-center justify-center gap-2 sm:gap-4 overflow-x-auto no-scrollbar">
          {items.map((lp, idx) => {
            const resolvedImage =
              lp.image || productImageMap.get(String(lp.productId)) || '';
            return (
              <React.Fragment key={`${lp.productId}-${idx}`}>
                <div className="w-28 h-28 sm:w-40 sm:h-40 lg:w-44 lg:h-44 rounded-2xl overflow-hidden border border-brand-sand bg-brand-canvas/60 shrink-0 flex items-center justify-center">
                  {resolvedImage ? (
                    <img
                      src={resolvedImage}
                      alt={lp.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-brand-text-subtle opacity-40" />
                  )}
                </div>
                {idx < items.length - 1 && (
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-brand-canvas border border-brand-sand flex items-center justify-center text-brand-text-muted shrink-0">
                    <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Right: Title, Included items list, and Add to cart CTA */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-serif-brand text-2xl sm:text-3xl font-bold text-brand-text-display">
                {variant.name || 'Goes well together'}
              </h3>
              <p className="text-xs text-brand-text-muted mt-0.5">
                {variant.description || 'Two Kashmiri favourites in one order.'}
              </p>
            </div>
            {savings > 0 && (
              <Badge variant="gold" size="sm">
                Save ₹{savings}
              </Badge>
            )}
          </div>

          <div className="space-y-2">
            {items.map((lp, idx) => (
              <div
                key={`${lp.productId}-row-${idx}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-brand-canvas/70 border border-brand-sand/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-5 h-5 rounded bg-brand-emerald text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brand-text-display truncate">
                      {lp.name}
                    </div>
                    <div className="text-[11px] text-brand-text-muted">
                      {lp.weight || '500g'}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-brand-text-display shrink-0">
                  ₹{Number(lp.regularPrice || 0)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-1">
            {originalPrice > discountedPrice && (
              <div className="flex items-baseline justify-between text-xs px-1">
                <span className="text-brand-text-muted">Combo total:</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-sm font-bold text-brand-emerald">
                    Now ₹{discountedPrice}
                  </span>
                  <span className="font-mono text-xs text-brand-text-subtle line-through">
                    ₹{originalPrice}
                  </span>
                </div>
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              className="w-full btn-gloss"
              leftIcon={<ShoppingBag className="w-4 h-4" />}
              onClick={() => addPurchaseVariantToCart(parentProduct, variant)}
            >
              <span>{ctaLabel}</span>
              {savings > 0 && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-brand-gold text-brand-emerald-darker text-[11px] font-extrabold uppercase tracking-wide">
                  Save ₹{savings}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PurchaseVariantsSection = ({ product, isLoading = false }) => {
  const { data: allProducts = [] } = useGetProductsQuery();

  const productImageMap = useMemo(() => {
    const map = new Map();
    for (const p of allProducts) {
      const img = p.primaryImage || (Array.isArray(p.images) && p.images[0]) || '';
      if (p._id) map.set(String(p._id), img);
      if (p.slug) map.set(String(p.slug), img);
    }
    return map;
  }, [allProducts]);

  if (isLoading) {
    return (
      <section className="mt-12 pt-10 border-t border-brand-sand">
        <div className="h-64 rounded-2xl bg-white border border-brand-sand animate-pulse" />
      </section>
    );
  }

  const variants = Array.isArray(product?.purchaseVariants)
    ? product.purchaseVariants.filter((pv) => pv && pv.isActive !== false)
    : [];

  if (variants.length === 0) {
    return null;
  }

  return (
    <section className="mt-12 pt-10 border-t border-brand-sand space-y-5">
      {variants.map((variant, idx) => (
        <PurchaseVariantCard
          key={variant._id || `pv-${idx}`}
          parentProduct={product}
          variant={variant}
          productImageMap={productImageMap}
        />
      ))}
    </section>
  );
};

export default PurchaseVariantsSection;
