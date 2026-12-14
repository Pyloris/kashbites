import React from 'react';
import { Plus, Trash2, X, Layers } from 'lucide-react';

const computeVariantPricing = (originalPrice, discountType, discountValue) => {
  const orig = Math.max(0, Number(originalPrice) || 0);
  const val = Math.max(0, Number(discountValue) || 0);
  const savings =
    discountType === 'FLAT'
      ? Math.min(orig, val)
      : Math.round((orig * Math.min(100, val)) / 100);
  return {
    savings,
    discountedPrice: Math.max(0, orig - savings),
  };
};

export const PurchaseVariantsEditor = ({
  purchaseVariants = [],
  onChange,
  availableProducts = [],
}) => {

  const handleAddVariant = () => {
    onChange([
      ...purchaseVariants,
      {
        name: '',
        description: '',
        images: [],
        linkedProducts: [],
        originalPrice: 0,
        discountType: 'PERCENTAGE',
        discountValue: 10,
        discountedPrice: 0,
        isActive: true,
      },
    ]);
  };

  const handleRemoveVariant = (idx) => {
    onChange(purchaseVariants.filter((_, i) => i !== idx));
  };

  const updateVariant = (idx, patch) => {
    const next = [...purchaseVariants];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const handleAddLinkedProduct = (variantIdx, productId) => {
    if (!productId) return;
    const prod = availableProducts.find((p) => String(p._id || p.id) === String(productId));
    if (!prod) return;

    const variant = purchaseVariants[variantIdx];
    const currentLinked = variant.linkedProducts || [];
    if (currentLinked.some((lp) => String(lp.productId) === String(prod._id || prod.id))) {
      return;
    }

    const defaultWeight = prod.netWeights?.[0]?.weight || '500g';
    const regularPrice = Number(prod.netWeights?.[0]?.price ?? prod.price ?? 0);
    const productImage = prod.primaryImage || (Array.isArray(prod.images) && prod.images[0]) || '';

    const nextLinked = [
      ...currentLinked,
      {
        productId: String(prod._id || prod.id),
        name: prod.name,
        weight: defaultWeight,
        image: productImage,
        regularPrice,
      },
    ];
    const nextOriginal = nextLinked.reduce((sum, lp) => sum + Number(lp.regularPrice || 0), 0);
    const nextName = variant.name || nextLinked.map((lp) => lp.name).join(' + ');
    const dType = variant.discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE';
    const dVal = variant.discountValue ?? 10;
    const { discountedPrice } = computeVariantPricing(nextOriginal, dType, dVal);

    updateVariant(variantIdx, {
      linkedProducts: nextLinked,
      originalPrice: nextOriginal,
      name: nextName,
      discountType: dType,
      discountValue: dVal,
      discountedPrice,
    });
  };

  const handleRemoveLinkedProduct = (variantIdx, productId) => {
    const variant = purchaseVariants[variantIdx];
    const nextLinked = (variant.linkedProducts || []).filter(
      (lp) => String(lp.productId) !== String(productId)
    );
    const nextOriginal = nextLinked.reduce((sum, lp) => sum + Number(lp.regularPrice || 0), 0);
    const dType = variant.discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE';
    const dVal = variant.discountValue ?? 10;
    const { discountedPrice } = computeVariantPricing(nextOriginal, dType, dVal);
    updateVariant(variantIdx, {
      linkedProducts: nextLinked,
      originalPrice: nextOriginal,
      discountedPrice,
    });
  };

  return (
    <div className="p-4 rounded-xl border border-brand-sand bg-brand-canvas/40 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <label className="font-bold text-brand-emerald uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Purchase Variants (Combo Products)</span>
            <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
              {purchaseVariants.length} {purchaseVariants.length === 1 ? 'combo' : 'combos'}
            </span>
          </label>
          <p className="text-[10px] text-brand-text-muted mt-0.5">
            Add products usually bought together with a discounted combo price. A hidden random internal coupon is auto-generated.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddVariant}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-brand-emerald text-brand-emerald hover:bg-brand-emerald hover:text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Combo Variant</span>
        </button>
      </div>

      {purchaseVariants.length === 0 ? (
        <div className="text-center py-4 border border-dashed border-brand-sand rounded-xl bg-white/70 text-[11px] text-brand-text-muted">
          No purchase variants added yet. Click &quot;Add Combo Variant&quot; to pair other products with a special discount.
        </div>
      ) : (
        <div className="space-y-3">
          {purchaseVariants.map((variant, idx) => {
            const dType = variant.discountType === 'FLAT' ? 'FLAT' : 'PERCENTAGE';
            const dVal =
              variant.discountValue !== undefined
                ? variant.discountValue
                : Math.max(0, Number(variant.originalPrice || 0) - Number(variant.discountedPrice || 0));
            const { savings, discountedPrice } = computeVariantPricing(
              variant.originalPrice,
              dType,
              dVal
            );
            return (
              <div
                key={variant._id || `pv-${idx}`}
                className="p-3.5 rounded-xl border border-brand-sand bg-white space-y-3"
              >
                <div className="flex items-center justify-between border-b border-brand-sand/60 pb-2">
                  <span className="text-[11px] font-bold text-brand-emerald uppercase tracking-wider">
                    Combo Variant #{idx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-text-display cursor-pointer">
                      <input
                        type="checkbox"
                        checked={variant.isActive !== false}
                        onChange={(e) => updateVariant(idx, { isActive: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-brand-emerald focus:ring-brand-emerald"
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      className="p-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove purchase variant"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Linked Products Selector */}
                <div>
                  <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                    Select Included Product(s) *
                  </label>
                  <select
                    value=""
                    onChange={(e) => handleAddLinkedProduct(idx, e.target.value)}
                    className="w-full p-2 rounded-lg border border-brand-sand text-xs bg-white focus:outline-none focus:border-brand-emerald"
                  >
                    <option value="">+ Choose a product from inventory to include...</option>
                    {availableProducts.map((prod) => {
                      const pid = String(prod._id || prod.id);
                      const basePrice = prod.netWeights?.[0]?.price ?? prod.price ?? 0;
                      const alreadyAdded = (variant.linkedProducts || []).some(
                        (lp) => String(lp.productId) === pid
                      );
                      return (
                        <option key={pid} value={pid} disabled={alreadyAdded}>
                          {prod.name} (₹{basePrice}){alreadyAdded ? ' — Added' : ''}
                        </option>
                      );
                    })}
                  </select>

                  {(variant.linkedProducts || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {variant.linkedProducts.map((lp) => (
                        <span
                          key={lp.productId}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-emerald-tint text-brand-emerald text-[11px] font-semibold"
                        >
                          <span>
                            {lp.name} (₹{lp.regularPrice})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLinkedProduct(idx, lp.productId)}
                            className="hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Variant Name, Regular Price & Discount Type/Value */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                      Variant Name *
                    </label>
                    <input
                      type="text"
                      value={variant.name || ''}
                      onChange={(e) => updateVariant(idx, { name: e.target.value })}
                      placeholder="e.g. Kashmiri Almonds & Saffron Pairing"
                      className="w-full p-2 rounded-lg border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                      Regular (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={variant.originalPrice ?? 0}
                      onChange={(e) => {
                        const nextOrig = Number(e.target.value);
                        const pricing = computeVariantPricing(nextOrig, dType, dVal);
                        updateVariant(idx, {
                          originalPrice: nextOrig,
                          discountedPrice: pricing.discountedPrice,
                        });
                      }}
                      placeholder="e.g. 999"
                      className="w-full p-2 rounded-lg border border-brand-sand text-xs font-mono bg-brand-canvas/40 focus:outline-none focus:border-brand-emerald"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                      Discount Type
                    </label>
                    <select
                      value={dType}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        const pricing = computeVariantPricing(variant.originalPrice, nextType, dVal);
                        updateVariant(idx, {
                          discountType: nextType,
                          discountedPrice: pricing.discountedPrice,
                        });
                      }}
                      className="w-full p-2 rounded-lg border border-brand-sand text-xs bg-white focus:outline-none focus:border-brand-emerald"
                    >
                      <option value="PERCENTAGE">% Percent</option>
                      <option value="FLAT">₹ Flat</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                      {dType === 'PERCENTAGE' ? 'Discount (%)' : 'Discount (₹)'} *
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={dType === 'PERCENTAGE' ? 100 : undefined}
                      value={dVal}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        const pricing = computeVariantPricing(variant.originalPrice, dType, nextVal);
                        updateVariant(idx, {
                          discountType: dType,
                          discountValue: nextVal,
                          discountedPrice: pricing.discountedPrice,
                        });
                      }}
                      placeholder={dType === 'PERCENTAGE' ? 'e.g. 15' : 'e.g. 200'}
                      className="w-full p-2 rounded-lg border border-brand-sand text-xs font-mono font-bold text-brand-emerald focus:outline-none focus:border-brand-emerald"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-brand-emerald-tint/60 text-[11px]">
                  <span className="text-brand-text-muted font-medium">
                    Final Combo Price:{' '}
                    <strong className="font-mono text-brand-emerald text-xs">₹{discountedPrice}</strong>
                  </span>
                  {savings > 0 && (
                    <span className="text-emerald-700 font-semibold">
                      Hidden coupon saves ₹{savings} ({dType === 'PERCENTAGE' ? `${dVal}%` : `₹${dVal}`})
                    </span>
                  )}
                </div>

                {/* Variant Description */}
                <div>
                  <label className="text-[10px] font-bold text-brand-text-muted uppercase tracking-wider block mb-1">
                    Variant Description
                  </label>
                  <textarea
                    rows={2}
                    value={variant.description || ''}
                    onChange={(e) => updateVariant(idx, { description: e.target.value })}
                    placeholder="Describe this combo pairing for customers..."
                    className="w-full p-2 rounded-lg border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PurchaseVariantsEditor;
