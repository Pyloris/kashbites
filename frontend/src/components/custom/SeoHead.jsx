import { useEffect } from 'react';

const SITE_URL = 'https://kashbites.com';
const DEFAULT_TITLE = 'KashBites - Best Kashmiri Dryfruits Brand | Buy Dryfruits Online';
const DEFAULT_DESCRIPTION =
  'Buy authentic Kashmir-origin dryfruits online from KashBites. Explore our dryfruits mix, dryfruits combo, dryfruits gift box, walnuts, Mamra almonds, and premium dryfruits and nuts in nitrogen-flushed packing.';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (!href) return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export const SeoHead = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  image,
  noIndex = false,
  jsonLd = null,
  productMeta = null,
}) => {
  useEffect(() => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${SITE_URL}${cleanPath === '/' ? '/' : cleanPath}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:type', productMeta ? 'product' : 'website');
    if (image) {
      const absoluteImage = /^https?:\/\//i.test(image)
        ? image
        : `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`;
      upsertMeta('property', 'og:image', absoluteImage);
    }
    upsertCanonical(canonicalUrl);

    if (productMeta) {
      upsertMeta('property', 'product:brand', productMeta.brand || 'KashBites');
      upsertMeta('property', 'product:availability', productMeta.availability || 'in stock');
      upsertMeta('property', 'product:condition', productMeta.condition || 'new');
      upsertMeta('property', 'product:price:amount', String(Number(productMeta.price || 0).toFixed(2)));
      upsertMeta('property', 'product:price:currency', productMeta.currency || 'INR');
      if (productMeta.id) {
        upsertMeta('property', 'product:retailer_item_id', String(productMeta.id));
      }
      if (productMeta.category) {
        upsertMeta('property', 'product:category', productMeta.category);
      }
    }

    const existingRobots = document.head.querySelector('meta[name="robots"]');
    if (noIndex) {
      upsertMeta('name', 'robots', 'noindex, nofollow');
    } else if (existingRobots) {
      existingRobots.remove();
    }

    const scriptId = 'kashbites-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const scriptEl = existingScript || document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      scriptEl.textContent = JSON.stringify(jsonLd);
      if (!existingScript) {
        document.head.appendChild(scriptEl);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, path, image, noIndex, jsonLd, productMeta]);

  return null;
};

export default SeoHead;
