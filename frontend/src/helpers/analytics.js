/**
 * Analytics Helper: Google Analytics 4 (GA4) + Meta Pixel
 */

let initializedGaId = null;
let initializedPixelId = null;
let skipNextPixelPageView = false;

export const initGA = (measurementId) => {
  if (!measurementId || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  if (initializedGaId === measurementId) {
    return;
  }

  initializedGaId = measurementId;

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  if (!document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: false,
  });
};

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

export const trackPageView = (path, title) => {
  if (typeof window === 'undefined') return;

  if (initializedGaId && typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: title || document.title,
    });
  }

  if (initializedPixelId && typeof window.fbq === 'function') {
    if (skipNextPixelPageView) {
      skipNextPixelPageView = false;
    } else {
      window.fbq('track', 'PageView');
    }
  }
};

export const trackEvent = (eventName, params = {}) => {
  if (initializedGaId && typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
};

export const trackAddToCart = ({ id, name, variant, price, quantity = 1 }) => {
  const value = Number(price || 0) * Number(quantity || 1);

  trackEvent('add_to_cart', {
    currency: 'INR',
    value,
    items: [
      {
        item_id: String(id),
        item_name: name,
        item_variant: variant,
        price: Number(price || 0),
        quantity: Number(quantity || 1),
      },
    ],
  });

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

export const trackPurchase = ({ orderNumber, total, shippingFee = 0, items = [] }) => {
  const value = Number(total || 0);

  trackEvent('purchase', {
    transaction_id: orderNumber,
    value,
    currency: 'INR',
    shipping: Number(shippingFee || 0),
    items: items.map((item) => ({
      item_id: String(item.productId || item.name),
      item_name: item.name,
      item_variant: item.weight,
      price: Number(item.price || 0),
      quantity: Number(item.quantity || 1),
    })),
  });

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
