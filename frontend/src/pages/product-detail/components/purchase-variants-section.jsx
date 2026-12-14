import React, { useMemo } from 'react';
import { ShoppingBag, Plus, Sparkles, Image as ImageIcon } from 'lucide-react';
import { Button, Badge } from '../../../components/ui/index.js';
import { useCart } from '../../../context/CartContext.jsx';
import { useGetProductsQuery } from '../../../services/products.api.js';

const ComboProductTile = ({ item, resolvedImage }) => {
  return (
    <div className="w-40 sm:w-44 shrink-0 bg-white rounded-xl border border-brand-sand/80 p-3 flex flex-col justify-between">
      <div className="aspect-square rounded-lg bg-brand-canvas/60 overflow-hidden mb-2.5 flex items-center justify-center border border-brand-sand/50">
        {resolvedImage ? (
          <img
            src={resolvedImage}
            alt={item.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon className="w-7 h-7 text-brand-text-subtle opacity-40" />
        )}
      </div>

      <div className="space-y-1">
        <div className="font-mono text-sm font-bold text-brand-text-display">
          ₹{Number(item.regularPrice || 0)}
        </div>
        <h4 className="text-xs font-semibold text-brand-text-display line-clamp-2 leading-snug">
          {item.name}
        </h4>
        {item.weight && (
          <span className="text-[10px] text-brand-text-muted block">
            {item.weight}
          </span>
        )}
      </div>
    </div>
  );
};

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

  return (
    <div className="bg-white rounded-2xl border border-brand-sand p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-brand text-lg font-bold text-brand-text-display">
            {variant.name}
          </h3>
          {variant.description && (
            <p className="text-xs text-brand-text-muted mt-0.5">
              {variant.description}
            </p>
          )}
        </div>
        {savings > 0 && (
          <Badge variant="gold" size="sm">
            Save ₹{savings}
          </Badge>
        )}
      </div>

      {/* Horizontal products row with + icons */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        {items.map((lp, idx) => {
          const resolvedImage =
            lp.image ||
            productImageMap.get(String(lp.productId)) ||
            '';
          return (
            <React.Fragment key={`${lp.productId}-${idx}`}>
              <ComboProductTile item={lp} resolvedImage={resolvedImage} />
              {idx < items.length - 1 && (
                <div className="w-7 h-7 rounded-full bg-brand-canvas border border-brand-sand flex items-center justify-center text-brand-text-muted shrink-0">
                  <Plus className="w-4 h-4" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Bottom Total & Add to Cart */}
      <div className="pt-4 border-t border-brand-sand flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <span className="text-base sm:text-lg font-bold text-brand-emerald font-mono">
            Now ₹{discountedPrice}
          </span>
          {originalPrice > discountedPrice && (
            <span className="font-mono text-sm text-brand-text-subtle line-through">
              ₹{originalPrice}
            </span>
          )}
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<ShoppingBag className="w-4 h-4" />}
          onClick={() => addPurchaseVariantToCart(parentProduct, variant)}
        >
          Add {itemCount} {itemCount === 1 ? 'item' : 'items'} to cart
        </Button>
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
        <div className="h-6 w-56 bg-brand-sand/50 rounded-lg animate-pulse mb-2" />
        <div className="h-4 w-80 bg-brand-sand/40 rounded-lg animate-pulse mb-6" />
        <div className="h-72 rounded-2xl bg-white border border-brand-sand animate-pulse" />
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
    <section className="mt-12 pt-10 border-t border-brand-sand">
      <div className="mb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-gold-dark mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Frequently bought together</span>
        </span>
        <h2 className="font-serif-brand text-2xl font-bold text-brand-text-display">
          Recommended Harvest Combos
        </h2>
      </div>

      <div className="space-y-5">
        {variants.map((variant, idx) => (
          <PurchaseVariantCard
            key={variant._id || `pv-${idx}`}
            parentProduct={product}
            variant={variant}
            productImageMap={productImageMap}
          />
        ))}
      </div>
    </section>
  );
};

export default PurchaseVariantsSection;
