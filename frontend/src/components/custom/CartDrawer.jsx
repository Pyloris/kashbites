import React, { useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { Drawer, Button, QuantityStepper, OptimizedImage } from '../ui/index.js';
import { ShoppingBag, ArrowRight, Trash2, Tag, Truck, X, Image as ImageIcon } from 'lucide-react';

export const CartDrawer = ({ onProceedToCheckout }) => {
  const {
    items,
    removeFromCart,
    updateQuantity,
    subtotal,
    discount,
    shippingFee,
    total,
    totalItemsCount,
    couponCode,
    applyCoupon,
    removeCoupon,
    isCartOpen,
    setIsCartOpen,
    setIsCheckoutOpen,
    openCartCheckout,
  } = useCart();

  const [inputCoupon, setInputCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    if (!inputCoupon.trim()) return;
    setIsApplyingCoupon(true);
    try {
      const res = await applyCoupon(inputCoupon);
      if (res?.success) {
        setInputCoupon('');
      } else {
        setCouponError(res?.message || 'Invalid or expired promo code.');
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const { settings } = useSettings();
  const freeShippingThreshold = Number(settings?.freeShippingThreshold ?? 999);
  const promoCode = settings?.firstOrderPromoCode || 'FIRST10';
  const currencySymbol = settings?.currencySymbol || '₹';

  const freeShippingRemaining = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingPct = freeShippingThreshold > 0 ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100)) : 100;

  return (
    <Drawer
      isOpen={isCartOpen}
      onClose={() => setIsCartOpen(false)}
      title="Your Harvest Box"
      badge={totalItemsCount > 0 ? `${totalItemsCount} ${totalItemsCount === 1 ? 'item' : 'items'}` : undefined}
      footer={
        items.length > 0 && (
          <div className="space-y-4 w-full">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-brand-gold absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={`Promo code (e.g. ${promoCode})`}
                  value={inputCoupon}
                  onChange={(e) => setInputCoupon(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-brand-sand bg-white uppercase placeholder:normal-case focus:outline-none focus:border-brand-emerald"
                />
              </div>
              <Button type="submit" variant="outline" size="sm" loading={isApplyingCoupon} disabled={isApplyingCoupon}>
                Apply
              </Button>
            </form>

            {couponError && (
              <span className="text-[11px] text-red-600 block">{couponError}</span>
            )}
            {couponCode && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-brand-emerald-tint text-[11px] text-brand-emerald font-semibold">
                <span>Coupon &quot;{couponCode}&quot; applied!</span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="hover:text-red-600 cursor-pointer"
                  aria-label="Remove coupon"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-2 text-xs border-t border-brand-sand pt-3">
              <div className="flex justify-between text-brand-text-muted">
                <span>Subtotal:</span>
                <span className="font-mono text-brand-text-display">₹{subtotal}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-brand-emerald font-medium">
                  <span>Harvest Privilege Discount:</span>
                  <span className="font-mono">-₹{discount}</span>
                </div>
              )}

              <div className="flex justify-between text-brand-text-muted">
                <span>Standard Shipping:</span>
                <span className="font-mono text-brand-emerald font-semibold">
                  {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                </span>
              </div>

              <div className="flex justify-between text-sm font-bold text-brand-text-display border-t border-brand-sand pt-2">
                <span>Total Amount:</span>
                <span className="font-mono text-base text-brand-emerald">₹{total}</span>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full btn-gloss"
              onClick={() => {
                if (openCartCheckout) {
                  openCartCheckout();
                } else {
                  setIsCartOpen(false);
                  setIsCheckoutOpen(true);
                }
                onProceedToCheckout?.();
              }}
              rightIcon={<ArrowRight className="w-4 h-4 text-brand-gold" />}
            >
              Proceed to Checkout · ₹{total}
            </Button>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-brand-emerald-tint flex items-center justify-center text-brand-emerald">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div>
            <h4 className="font-serif-brand text-xl font-bold text-brand-text-display">
              Your Harvest Box is Empty
            </h4>
            <p className="text-xs text-brand-text-muted mt-1 max-w-xs">
              Explore our freshly cracked walnuts, sweet Mamra almonds, and saffron collections.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setIsCartOpen(false)}>
            Browse Harvest Collections
          </Button>
        </div>
      ) : (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Free Shipping Progress */}
          <div className="p-3 rounded-xl bg-brand-emerald-tint/60 border border-brand-emerald/20 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-emerald">
              <Truck className="w-4 h-4 shrink-0" />
              <span>
                {freeShippingRemaining === 0
                  ? 'You unlocked FREE Standard Shipping!'
                  : `Add ${currencySymbol}${freeShippingRemaining} more for FREE Standard Shipping`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
              <div
                className="h-full bg-brand-emerald transition-all duration-300"
                style={{ width: `${freeShippingPct}%` }}
              />
            </div>
          </div>

          {/* Cart Items */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.weight}`}
                className="p-3.5 rounded-xl bg-white border border-brand-sand shadow-2xs flex gap-3.5"
              >
                {item.image ? (
                  <OptimizedImage
                    src={item.image}
                    alt={item.name}
                    variant="thumb"
                    className="w-20 h-20 object-cover rounded-xl border border-brand-sand shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl border border-brand-sand bg-brand-canvas flex items-center justify-center text-brand-text-subtle shrink-0">
                    <ImageIcon className="w-6 h-6 opacity-40" />
                  </div>
                )}

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="font-serif-brand text-sm font-bold text-brand-text-display leading-snug line-clamp-2">
                        {item.name}
                      </h5>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.weight)}
                        className="text-brand-text-subtle hover:text-red-600 transition-colors cursor-pointer shrink-0"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-[11px] text-brand-gold-dark font-medium block mt-0.5">
                      {item.purchaseVariantId ? item.weight : `Sealed ${item.weight} Pouch`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <QuantityStepper
                      value={item.quantity}
                      onChange={(q) => updateQuantity(item.productId, item.weight, q)}
                      size="sm"
                    />
                    <div className="flex items-center gap-1.5">
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="font-mono text-[11px] text-brand-text-subtle line-through">
                          ₹{item.originalPrice * item.quantity}
                        </span>
                      )}
                      <span className="font-mono text-xs font-bold text-brand-emerald">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default CartDrawer;
