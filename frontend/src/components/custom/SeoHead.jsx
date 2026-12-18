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
}) => {
  useEffect(() => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${SITE_URL}${cleanPath === '/' ? '/' : cleanPath}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    if (image) {
      upsertMeta('property', 'og:image', image);
    }
    upsertCanonical(canonicalUrl);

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
  }, [title, description, path, image, noIndex, jsonLd]);

  return null;
};

export default SeoHead;
