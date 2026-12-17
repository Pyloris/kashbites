import React, { useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { Card, Badge, PriceTag, RatingStars, Button, OptimizedImage } from '../ui/index.js';
import { BuyNow } from './BuyNow.jsx';
import { ShoppingBag } from 'lucide-react';
import { getProductSlug } from '../../helpers/helpers.js';

export const ProductCard = ({ product, onSelect }) => {
  const { addToCart } = useCart();
  const [selectedWeight, setSelectedWeight] = useState(
    product.netWeights?.[0]?.weight || '500g'
  );

  const currentWeightObj =
    product.netWeights?.find((w) => w.weight === selectedWeight) ||
    product.netWeights?.[0];
  const currentPrice = currentWeightObj?.price ?? product.price ?? 0;
  const originalPrice = currentWeightObj?.originalPrice ||
    (currentPrice === product.price && product.originalPrice
      ? product.originalPrice
      : Math.round(currentPrice * 1.25));
  const isOutOfStock =
    product.inStock === false ||
    currentWeightObj?.inStock === false ||
    currentWeightObj?.stockQuantity === 0;

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(getProductSlug(product));
    }
  };

  const handleWeightClick = (e, weight) => {
    e.stopPropagation();
    setSelectedWeight(weight);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    addToCart(product, selectedWeight, 1);
  };

  return (
    <Card
      hoverable
      onClick={handleCardClick}
      className="flex flex-col justify-between overflow-hidden cursor-pointer group"
    >
      <div>
        <div className="relative aspect-square overflow-hidden bg-white border-b border-brand-sand">
          <OptimizedImage
            src={product.primaryImage}
            alt={product.name}
            variant="card"
            sizes="(max-width: 640px) 50vw, 25vw"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            referrerPolicy="no-referrer"
          />

          <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
            <Badge variant="origin" size="sm">
              {product.origin}
            </Badge>
          </div>

          {isOutOfStock ? (
            <div className="absolute top-3 right-3">
              <Badge variant="danger" size="sm">
                Out of Stock
              </Badge>
            </div>
          ) : product.isFeatured ? (
            <div className="absolute top-3 right-3">
              <Badge variant="gold" size="sm">
                Featured
              </Badge>
            </div>
          ) : null}
        </div>

        <Card.Body className="!p-3 sm:!p-4 space-y-2.5 sm:space-y-3">
          <div>
            <RatingStars
              rating={product.rating}
              count={product.reviewsCount}
              size="sm"
              showScore
            />
            <h3 className="font-serif-brand text-sm sm:text-lg font-bold text-brand-text-display group-hover:text-brand-emerald transition-colors line-clamp-2 leading-snug mt-1">
              {product.name}
            </h3>
            <p className="text-[11px] sm:text-xs text-brand-text-muted line-clamp-2 mt-0.5">
              {product.subtitle}
            </p>
          </div>

          {product.netWeights?.length > 1 && (
            <div className="flex gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
              {product.netWeights.map((nw) => (
                <button
                  key={nw.weight}
                  onClick={(e) => handleWeightClick(e, nw.weight)}
                  className={`px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] rounded-lg border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedWeight === nw.weight
                      ? 'border-brand-emerald bg-brand-emerald text-white font-bold'
                      : 'border-brand-sand bg-white text-brand-text-body hover:border-brand-gold'
                  }`}
                >
                  {nw.weight}
                </button>
              ))}
            </div>
          )}

          <PriceTag
            price={currentPrice}
            currentPrice={currentPrice}
            originalPrice={originalPrice}
            size="sm"
            showSavings
          />
        </Card.Body>
      </div>

      <Card.Footer className="!p-3 sm:!p-4 !pt-3 sm:!pt-3.5 gap-2 flex flex-col sm:flex-row">
        <Button
          variant="outline"
          size="sm"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className="flex-1 btn-gloss-subtle"
          leftIcon={<ShoppingBag className="w-3.5 h-3.5" />}
        >
          {isOutOfStock ? 'Unavailable' : 'Add'}
        </Button>

        {!isOutOfStock && (
          <BuyNow
            product={product}
            selectedWeight={selectedWeight}
            quantity={1}
            size="sm"
            variant="primary"
            className="flex-1"
            label="Buy Now"
            showIcon={false}
          />
        )}
      </Card.Footer>
    </Card>
  );
};

export default ProductCard;
