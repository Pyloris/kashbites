import React from 'react';

const VARIANT_SUFFIX_RE = /\/(thumb|card|full)\.webp(\?.*)?$/i;

/**
 * Resolves a stored MinIO media URL to the requested responsive WebP variant
 * ('thumb' | 'card' | 'full'). External or legacy non-variant URLs pass through unchanged.
 */
export const resolveImageVariant = (src, variant = 'full') => {
  if (!src || typeof src !== 'string') return src;
  if (!VARIANT_SUFFIX_RE.test(src)) return src;
  return src.replace(VARIANT_SUFFIX_RE, `/${variant}.webp$2`);
};

/**
 * Builds a responsive srcSet string when the source follows our WebP variant convention.
 */
export const buildImageSrcSet = (src) => {
  if (!src || typeof src !== 'string' || !VARIANT_SUFFIX_RE.test(src)) {
    return undefined;
  }
  const thumb = resolveImageVariant(src, 'thumb');
  const card = resolveImageVariant(src, 'card');
  const full = resolveImageVariant(src, 'full');
  return `${thumb} 320w, ${card} 640w, ${full} 1400w`;
};

/**
 * Production image component with responsive WebP variant selection,
 * async decoding, lazy loading, and LCP fetchPriority support.
 */
export const OptimizedImage = ({
  src,
  alt = '',
  variant = 'full',
  sizes,
  priority = false,
  className = '',
  ...rest
}) => {
  const resolvedSrc = resolveImageVariant(src, variant);
  const srcSet = variant === 'thumb' ? undefined : buildImageSrcSet(src);

  return (
    <img
      src={resolvedSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      className={className}
      {...rest}
    />
  );
};

export default OptimizedImage;
