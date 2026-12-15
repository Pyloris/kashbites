import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { Button } from '../../../components/ui/index.js';
import { useCart } from '../../../context/CartContext.jsx';

export const StickyCartBar = ({ product, selectedWeight, quantity = 1 }) => {
  const { addToCart } = useCart();

  if (!product) return null;

  const currentWeightObj =
    product.netWeights?.find((w) => w.weight === selectedWeight) ||
    product.netWeights?.[0];
  const unitPrice = Number(currentWeightObj?.price ?? product.price ?? 0);
  const total = unitPrice * Number(quantity || 1);

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-brand-sand px-4 py-2.5 shadow-[0_-6px_20px_rgba(10,36,22,0.12)] flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[11px] text-brand-text-muted truncate">
          {product.name} · {selectedWeight}
        </div>
        <div className="font-mono text-base font-bold text-brand-emerald">
          ₹{total}
        </div>
      </div>

      <Button
        variant="primary"
        size="md"
        leftIcon={<ShoppingBag className="w-4 h-4" />}
        onClick={() => addToCart(product, selectedWeight, quantity)}
        className="shrink-0 btn-gloss"
      >
        Add to Cart
      </Button>
    </div>
  );
};

export default StickyCartBar;
