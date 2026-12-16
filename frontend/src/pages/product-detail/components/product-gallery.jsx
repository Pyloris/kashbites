import React, { useState } from 'react';
import { Badge, OptimizedImage } from '../../../components/ui/index.js';
import { ChevronLeft, ChevronRight, ZoomIn, X } from 'lucide-react';

export const ProductGallery = ({
  product,
  selectedImageIndex,
  onSelectImage,
  discountPercent = 0,
}) => {
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : [product.primaryImage].filter(Boolean);
  const activeSrc = images[selectedImageIndex] || images[0] || product.primaryImage;

  const handlePrev = (e) => {
    e.stopPropagation();
    onSelectImage((selectedImageIndex - 1 + images.length) % images.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    onSelectImage((selectedImageIndex + 1) % images.length);
  };

  return (
    <div className="space-y-4">
      <div
        onClick={() => activeSrc && setIsZoomOpen(true)}
        className="relative aspect-square rounded-2xl overflow-hidden bg-white border border-brand-sand shadow-sm group cursor-zoom-in"
      >
        <OptimizedImage
          src={activeSrc}
          alt={product.name}
          variant="full"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <Badge variant="origin">{product.origin}</Badge>
          {discountPercent > 0 && (
            <Badge variant="gold">{discountPercent}% OFF</Badge>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsZoomOpen(true);
          }}
          aria-label="Zoom product image"
          className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/90 border border-brand-sand text-brand-emerald flex items-center justify-center shadow-xs opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-brand-sand text-brand-emerald flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-brand-sand text-brand-emerald flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectImage(idx)}
              aria-label={`View image ${idx + 1}`}
              className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                selectedImageIndex === idx
                  ? 'border-brand-emerald shadow-md scale-102'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <OptimizedImage src={img} alt={`View ${idx + 1}`} variant="thumb" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {isZoomOpen && activeSrc && (
        <div
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            aria-label="Close zoom preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <OptimizedImage
            src={activeSrc}
            alt={product.name}
            variant="full"
            priority
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
