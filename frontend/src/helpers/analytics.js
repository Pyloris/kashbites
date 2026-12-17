/**
 * Analytics Helper: Meta Pixel
 */

let initializedPixelId = null;
let skipNextPixelPageView = false;

export const initMetaPixel = (pixelId) => {
  if (!pixelId || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  if (initializedPixelId === pixelId) {
    return;
  }

  initializedPixelId = pixelId;
  skipNextPixelPageView = true;

  if (!window.fbq) {
    const n = (window.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    });
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript?.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }
  }

  window.fbq('init', String(pixelId));
  window.fbq('track', 'PageView');
};

export const trackPageView = () => {
  if (typeof window === 'undefined') return;

  if (initializedPixelId && typeof window.fbq === 'function') {
    if (skipNextPixelPageView) {
      skipNextPixelPageView = false;
    } else {
      window.fbq('track', 'PageView');
    }
  }
};

export const trackAddToCart = ({ id, name, price, quantity = 1 }) => {
  const value = Number(price || 0) * Number(quantity || 1);

  if (initializedPixelId && typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq('track', 'AddToCart', {
      content_ids: [String(id)],
      content_name: name,
      content_type: 'product',
      value,
      currency: 'INR',
    });
  }
};

export const trackPurchase = ({ total, items = [] }) => {
  const value = Number(total || 0);

  if (initializedPixelId && typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq('track', 'Purchase', {
      content_ids: items.map((item) => String(item.productId || item.name)),
      contents: items.map((item) => ({
        id: String(item.productId || item.name),
        quantity: Number(item.quantity || 1),
        item_price: Number(item.price || 0),
      })),
      content_type: 'product',
      num_items: items.reduce((sum, item) => sum + Number(item.quantity || 1), 0),
      value,
      currency: 'INR',
    });
  }
};
