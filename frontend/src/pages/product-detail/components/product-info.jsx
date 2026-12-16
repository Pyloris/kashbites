import React, { useState } from 'react';
import { useCart } from '../../../context/CartContext.jsx';
import { useSettings } from '../../../context/SettingsContext.jsx';
import { useLazyCheckDeliveryQuery } from '../../../services/products.api.js';
import {
  PriceTag,
  RatingStars,
  QuantityStepper,
  Button,
  OptimizedImage,
} from '../../../components/ui/index.js';
import { BuyNow } from '../../../components/custom/index.js';
import { ShoppingBag, Truck, RotateCcw, Copy, Check, Tag, MapPin, Image as ImageIcon, BadgeCheck } from 'lucide-react';

const PAYMENT_BADGES = [
  {
    id: 'upi',
    label: 'UPI',
    icon: (
      <svg viewBox="0 0 48 20" className="h-4 w-auto" aria-hidden="true">
        <text x="2" y="15" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="13" fill="#4B5563" letterSpacing="-0.5">UPI</text>
        <polygon points="31,4 37,10 31,16" fill="#097939" />
        <polygon points="36,4 42,10 36,16" fill="#F47920" />
      </svg>
    ),
  },
  {
    id: 'visa',
    label: 'Visa',
    icon: (
      <svg viewBox="0 0 48 20" className="h-4 w-auto" aria-hidden="true">
        <text x="3" y="15" fontFamily="system-ui, sans-serif" fontWeight="900" fontStyle="italic" fontSize="14" fill="#1A1F71" letterSpacing="-0.5">VISA</text>
      </svg>
    ),
  },
  {
    id: 'mastercard',
    label: 'Mastercard',
    icon: (
      <svg viewBox="0 0 36 22" className="h-4 w-auto" aria-hidden="true">
        <circle cx="13" cy="11" r="8" fill="#EB001B" />
        <circle cx="23" cy="11" r="8" fill="#F79E1B" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    id: 'rupay',
    label: 'RuPay',
    icon: (
      <svg viewBox="0 0 58 20" className="h-4 w-auto" aria-hidden="true">
        <text x="2" y="14" fontFamily="system-ui, sans-serif" fontWeight="800" fontStyle="italic" fontSize="12" fill="#094A8E">RuPay</text>
        <polygon points="46,5 52,10 46,15" fill="#F37021" />
        <polygon points="50,5 56,10 50,15" fill="#008941" />
      </svg>
    ),
  },
  {
    id: 'paytm',
    label: 'Paytm',
    icon: (
      <svg viewBox="0 0 54 20" className="h-4 w-auto" aria-hidden="true">
        <text x="2" y="14" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="12" fill="#002970">Pay</text>
        <text x="24" y="14" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="12" fill="#00BAF2">tm</text>
      </svg>
    ),
  },
  {
    id: 'cod',
    label: 'Cash on Delivery',
    icon: (
      <svg viewBox="0 0 28 20" className="h-4 w-auto" aria-hidden="true">
        <rect x="2" y="3" width="24" height="14" rx="2.5" fill="#ECFDF5" stroke="#065F46" strokeWidth="1.6" />
        <circle cx="14" cy="10" r="3" fill="#065F46" />
        <path d="M5 6h2M21 14h2" stroke="#065F46" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

export const ProductInfo = ({
  product,
  selectedWeight,
  onSelectWeight,
  quantity,
  onQuantityChange,
  avgRating,
  reviewsCount,
}) => {
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 999);
  const promoCode = settings?.firstOrderPromoCode || 'FIRST10';
  const promoDiscountPct = Number(settings?.firstOrderDiscountPercent ?? 10);
  const currencySymbol = settings?.currencySymbol || '₹';
  const [copiedCode, setCopiedCode] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pinError, setPinError] = useState('');
  const [checkDelivery, { data: deliveryInfo, isFetching: isCheckingPin }] =
    useLazyCheckDeliveryQuery();

  const currentWeightObj =
    product.netWeights?.find((w) => w.weight === selectedWeight) ||
    product.netWeights?.[0];
  const isOutOfStock =
    product.inStock === false ||
    currentWeightObj?.inStock === false ||
    currentWeightObj?.stockQuantity === 0;
  const unitPrice = Number(currentWeightObj?.price || product.price || 0);
  const unitOriginal = Number(currentWeightObj?.originalPrice || Math.round(unitPrice * 1.25));
  const currentPrice = unitPrice * quantity;
  const originalPriceCalculated = unitOriginal * quantity;
  const firstOrderPrice = Math.round(currentPrice * (1 - promoDiscountPct / 100));

  const handleCopyFirst10 = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(promoCode).catch(() => {});
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    setPinError('');
    const clean = pincode.replace(/[^0-9]/g, '');
    if (clean.length !== 6) {
      setPinError('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    try {
      await checkDelivery(clean).unwrap();
    } catch (err) {
      setPinError(err?.data?.message || 'Unable to check delivery for this PIN code.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        {product.tagline && (
          <div className="mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold-tint border border-brand-gold/40 text-brand-emerald-darker text-[11px] font-bold uppercase tracking-wider">
              <BadgeCheck className="w-3.5 h-3.5 text-brand-emerald shrink-0" />
              <span>{product.tagline}</span>
            </span>
          </div>
        )}
        <h1 className="font-serif-brand text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-text-display leading-tight">
          {product.name}
        </h1>

        <div className="flex items-center gap-3 mt-3">
          <RatingStars rating={avgRating} count={reviewsCount} size="sm" showScore />
          <span className="text-xs text-brand-text-muted">
            ({reviewsCount} certified customer reviews)
          </span>
        </div>
      </div>

      <div className="p-4 bg-white rounded-xl border border-brand-sand shadow-2xs">
        <PriceTag
          currentPrice={currentPrice}
          originalPrice={originalPriceCalculated}
          size="lg"
          taxesNote={`Taxes Included · Free Delivery over ${currencySymbol}${freeShippingThreshold}`}
        />
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-brand-emerald block mb-2.5">
          Choose your pack:
        </label>
        <div className="space-y-2.5">
          {product.netWeights?.map((nw) => {
            const isSelected = selectedWeight === nw.weight;
            const thumb =
              (Array.isArray(nw.images) && nw.images[0]) ||
              product.primaryImage ||
              (Array.isArray(product.images) && product.images[0]) ||
              '';
            const origPrice = Number(nw.originalPrice || Math.round(Number(nw.price || 0) * 1.25));
            const packs = Math.max(1, Number(nw.packs ?? 1));
            const unitPerPack = Math.round(Number(nw.price || 0) / packs);
            const discountVal = Number(nw.discountValue ?? 0);
            const discountBadge =
              discountVal > 0
                ? nw.discountType === 'AMOUNT'
                  ? `Save ${currencySymbol}${discountVal}`
                  : `Save ${discountVal}%`
                : origPrice > Number(nw.price)
                ? `Save ${Math.round(((origPrice - Number(nw.price)) / origPrice) * 100)}%`
                : '';

            return (
              <button
                key={nw.weight}
                type="button"
                onClick={() => onSelectWeight(nw.weight)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'border-brand-emerald bg-brand-emerald-tint/50 shadow-2xs'
                    : 'border-brand-sand bg-white hover:border-brand-gold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Radio indicator */}
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-brand-emerald' : 'border-brand-sand-dark'
                    }`}
                  >
                    {isSelected && <span className="w-2 h-2 rounded-full bg-brand-emerald" />}
                  </span>

                  {/* Variation Thumbnail or Fallback */}
                  {thumb ? (
                    <OptimizedImage
                      src={thumb}
                      alt={nw.weight}
                      variant="thumb"
                      className="w-11 h-11 rounded-lg object-cover border border-brand-sand shrink-0 bg-white"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg border border-brand-sand bg-brand-canvas flex items-center justify-center text-brand-text-subtle shrink-0">
                      <ImageIcon className="w-4 h-4 opacity-50" />
                    </div>
                  )}

                  {/* Pack Label, Discount, Tag & Per-Pack Breakdown */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-brand-text-display">
                        {nw.weight}
                      </span>
                      {(nw.inStock === false || nw.stockQuantity === 0) && (
                        <span className="text-[10px] font-bold text-red-700 bg-red-50 px-1.5 py-0.5 rounded">
                          Out of stock
                        </span>
                      )}
                      {discountBadge && (
                        <span className="text-[10px] font-bold text-brand-emerald-darker bg-brand-gold/40 px-1.5 py-0.5 rounded">
                          {discountBadge}
                        </span>
                      )}
                      {nw.tag && (
                        <span className="text-[10px] font-bold text-brand-emerald bg-brand-emerald-tint px-1.5 py-0.5 rounded">
                          {nw.tag}
                        </span>
                      )}
                      {!nw.tag && Number(nw.price) >= freeShippingThreshold && (
                        <span className="text-[10px] font-bold text-brand-emerald">
                          With free shipping
                        </span>
                      )}
                    </div>
                    <span className="block text-[11px] text-brand-text-muted mt-0.5">
                      {product.packetWeight || product.packWeight
                        ? `${packs} x ${product.packetWeight || product.packWeight}, ${currencySymbol}${unitPerPack} per packet`
                        : `${packs} ${packs === 1 ? 'packet' : 'packets'}, ${currencySymbol}${unitPerPack} per packet`}
                    </span>
                  </div>
                </div>

                {/* Price & MRP */}
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm font-bold text-brand-text-display">
                    ₹{nw.price}
                  </div>
                  {origPrice > Number(nw.price) && (
                    <div className="font-mono text-[11px] text-brand-text-subtle line-through">
                      ₹{origPrice}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center gap-3">
          <QuantityStepper
            value={quantity}
            onChange={onQuantityChange}
            min={1}
            max={20}
            size="md"
          />

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => addToCart(product, selectedWeight, quantity)}
            className={`btn-gloss flex-1 h-12 rounded-xl font-bold text-sm transition-colors shadow-xs ${
              isOutOfStock
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                : 'bg-[#C59432] hover:bg-[#b58529] text-[#0A2416] cursor-pointer'
            }`}
          >
            {isOutOfStock ? 'Out of stock' : `Add to cart, ₹${currentPrice}`}
          </button>
        </div>

        {!isOutOfStock && (
          <BuyNow
            product={product}
            selectedWeight={selectedWeight}
            quantity={quantity}
            showIcon={false}
            label="Buy now"
            className="w-full !h-12 !rounded-xl !bg-[#0E331E] hover:!bg-[#0A2416] !text-white font-bold text-sm"
          />
        )}

        <div className="px-3.5 py-2 rounded-xl bg-brand-emerald-tint/60 border border-brand-emerald/20 flex items-center gap-2 text-xs text-brand-emerald font-medium">
          <Truck className="w-4 h-4 shrink-0" />
          <span>
            {currentPrice >= freeShippingThreshold
              ? 'This order qualifies for FREE Standard Shipping!'
              : `Only ${currencySymbol}${freeShippingThreshold - currentPrice} more for free delivery.`}
          </span>
        </div>
      </div>

      {/* First Order FIRST10 Promo Callout */}
      <div className="p-3.5 rounded-xl bg-brand-gold-tint border border-brand-gold/40 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <Tag className="w-4 h-4 text-brand-gold-dark shrink-0" />
          <div>
            <span className="font-bold text-brand-text-display">
              First order? Pay ₹{firstOrderPrice}
            </span>
            <span className="text-brand-text-muted block text-[11px]">
              Get {promoDiscountPct}% off with code <strong className="text-brand-emerald">{promoCode}</strong>
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyFirst10}
          className="btn-gloss-subtle inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-brand-sand text-[11px] font-bold text-brand-emerald hover:bg-brand-emerald-tint transition-colors cursor-pointer shrink-0"
        >
          {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedCode ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {/* Delivery PIN Code Checker */}
      <div className="p-3.5 rounded-xl bg-white border border-brand-sand space-y-2">
        <label className="text-xs font-bold text-brand-text-display block">
          When will it reach you?
        </label>
        <form onSubmit={handleCheckPincode} className="flex gap-2">
          <div className="relative flex-1">
            <MapPin className="w-3.5 h-3.5 text-brand-text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Enter 6-digit PIN code (e.g. 110001)"
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-brand-sand text-xs focus:outline-none focus:border-brand-emerald"
            />
          </div>
          <Button type="submit" variant="outline" size="sm" loading={isCheckingPin}>
            Check
          </Button>
        </form>
        {pinError && <p className="text-[11px] text-red-600">{pinError}</p>}
        {deliveryInfo && !pinError && (
          <p className="text-[11px] text-brand-emerald font-semibold">
            {deliveryInfo.message}
          </p>
        )}
      </div>

      {/* Payment Method Badges */}
      <div className="flex flex-wrap gap-1.5">
        {PAYMENT_BADGES.map((badge) => (
          <span
            key={badge.id}
            title={badge.label}
            aria-label={badge.label}
            className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-md border border-brand-sand bg-white shadow-2xs"
          >
            {badge.icon}
          </span>
        ))}
      </div>

      {/* Product Details Spec Table */}
      <div className="p-4 rounded-xl bg-white border border-brand-sand space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-emerald">
          Product details
        </h3>
        <dl className="divide-y divide-brand-sand/60 text-xs">
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-brand-text-muted">Net weight</dt>
            <dd className="font-semibold text-brand-text-display text-right">
              {selectedWeight} in every pouch
            </dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-brand-text-muted">Ingredients</dt>
            <dd className="font-semibold text-brand-text-display text-right">
              {product.ingredients || `100% pure ${product.name}, nothing else`}
            </dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-brand-text-muted">Origin</dt>
            <dd className="font-semibold text-brand-text-display text-right">
              {product.origin || 'Kashmir, bought direct from growers'}
            </dd>
          </div>
          <div className="py-2 flex justify-between gap-4">
            <dt className="text-brand-text-muted">Allergen</dt>
            <dd className="font-semibold text-brand-text-display text-right">
              {product.allergenInfo || 'Packed in a facility handling tree nuts'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-brand-sand">
        <div className="flex items-center gap-2 text-xs text-brand-text-muted">
          <Truck className="w-4 h-4 text-brand-gold shrink-0" />
          <span>Standard Shipping (3-15 Days)</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-brand-text-muted">
          <RotateCcw className="w-4 h-4 text-brand-gold shrink-0" />
          <span>100% Purity Replacement Guarantee</span>
        </div>
      </div>

      <div className="pt-1">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-emerald mb-1">
          Valley Heritage &amp; Nutrition
        </h3>
        <p className="text-xs text-brand-text-muted leading-relaxed">
          {product.description}
        </p>
      </div>
    </div>
  );
};

export default ProductInfo;
