import React from 'react';

const VARIANT_SUFFIX_RE = /\/(thumb|card|full)\.webp(\?.*)?$/i;
const ABSOLUTE_MEDIA_RE = /^https?:\/\/(?!localhost\b|127\.0\.0\.1\b)[^/]+(\/kashbites-media\/.+)$/i;

/**
 * Normalizes absolute non-localhost media URLs (e.g. http://kashbites.com/kashbites-media/...)
 * to same-origin relative paths (/kashbites-media/...) to prevent mixed-content issues on HTTPS.
 */
export const normalizeMediaUrl = (src) => {
  if (!src || typeof src !== 'string') return src;
  const match = src.match(ABSOLUTE_MEDIA_RE);
  return match ? match[1] : src;
};

/**
 * Resolves a stored MinIO media URL to the requested responsive WebP variant
 * ('thumb' | 'card' | 'full'). External or legacy non-variant URLs pass through unchanged.
 */
export const resolveImageVariant = (src, variant = 'full') => {
  const normalized = normalizeMediaUrl(src);
  if (!normalized || typeof normalized !== 'string') return normalized;
  if (!VARIANT_SUFFIX_RE.test(normalized)) return normalized;
  return normalized.replace(VARIANT_SUFFIX_RE, `/${variant}.webp$2`);
};

/**
 * Builds a responsive srcSet string when the source follows our WebP variant convention.
 */
export const buildImageSrcSet = (src) => {
  const normalized = normalizeMediaUrl(src);
  if (!normalized || typeof normalized !== 'string' || !VARIANT_SUFFIX_RE.test(normalized)) {
    return undefined;
  }
  const thumb = resolveImageVariant(normalized, 'thumb');
  const card = resolveImageVariant(normalized, 'card');
  const full = resolveImageVariant(normalized, 'full');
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
  sizes: _sizes,
  priority = false,
  className = '',
  ...rest
}) => {
  const resolvedSrc = resolveImageVariant(src, variant);

  return (
    <img
      src={resolvedSrc}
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
