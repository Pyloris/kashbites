/**
 * Analytics Helper: Meta Pixel
 */

let initializedPixelId = null;
let lastTrackedPath = null;
const trackedPurchaseOrderIds = new Set();

const getCurrentPath = () =>
  typeof window !== 'undefined'
    ? `${window.location.pathname}${window.location.search}`
    : '';

const ensureFbqLoaded = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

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

  return typeof window.fbq === 'function';
};

const canTrack = () =>
  Boolean(initializedPixelId && typeof window !== 'undefined' && typeof window.fbq === 'function');

export const initMetaPixel = (pixelId) => {
  if (!pixelId || !ensureFbqLoaded()) return;

  const normalizedId = String(pixelId).trim();
  if (!normalizedId || initializedPixelId === normalizedId) return;

  initializedPixelId = normalizedId;
  lastTrackedPath = getCurrentPath();

  window.fbq('init', normalizedId);
  window.fbq('track', 'PageView');
};

export const trackPageView = (path) => {
  if (!canTrack()) return;

  const nextPath = path || getCurrentPath();
  if (nextPath && nextPath === lastTrackedPath) {
    return;
  }

  lastTrackedPath = nextPath;
  window.fbq('track', 'PageView');
};

export const trackViewContent = ({ id, name, category, price }) => {
  if (!canTrack() || !id) return;

  const value = Number(price || 0);
  window.fbq('track', 'ViewContent', {
    content_ids: [String(id)],
    content_name: name || '',
    content_category: category || '',
    content_type: 'product',
    value,
    currency: 'INR',
  });
};

export const trackAddToCart = ({ id, name, price, quantity = 1, variant }) => {
  if (!canTrack()) return;

  const qty = Number(quantity || 1);
  const unitPrice = Number(price || 0);
  const value = unitPrice * qty;
  const contentId = String(id || name || 'unknown');

  window.fbq('track', 'AddToCart', {
    content_ids: [contentId],
    content_name: variant ? `${name} (${variant})` : name || '',
    content_type: 'product',
    contents: [
      {
        id: contentId,
        quantity: qty,
        item_price: unitPrice,
      },
    ],
    num_items: qty,
    value,
    currency: 'INR',
  });
};

export const trackInitiateCheckout = ({ total, items = [] }) => {
  if (!canTrack() || items.length === 0) return;

  const value = Number(total || 0);
  const contents = items.map((item) => ({
    id: String(item.productId || item.id || item.name),
    quantity: Number(item.quantity || 1),
    item_price: Number(item.price || 0),
  }));

  window.fbq('track', 'InitiateCheckout', {
    content_ids: contents.map((item) => item.id),
    contents,
    content_type: 'product',
    num_items: contents.reduce((sum, item) => sum + item.quantity, 0),
    value,
    currency: 'INR',
  });
};

export const trackPurchase = ({ orderNumber, total, items = [] }) => {
  if (!canTrack()) return;

  const orderId = orderNumber ? String(orderNumber) : null;
  if (orderId && trackedPurchaseOrderIds.has(orderId)) {
    return;
  }
  if (orderId) {
    trackedPurchaseOrderIds.add(orderId);
  }

  const value = Number(total || 0);
  const contents = items.map((item) => ({
    id: String(item.productId || item.id || item.name),
    quantity: Number(item.quantity || 1),
    item_price: Number(item.price || 0),
  }));

  const payload = {
    content_ids: contents.map((item) => item.id),
    contents,
    content_type: 'product',
    num_items: contents.reduce((sum, item) => sum + item.quantity, 0),
    value,
    currency: 'INR',
    ...(orderId ? { order_id: orderId } : {}),
  };

  if (orderId) {
    window.fbq('track', 'Purchase', payload, { eventID: orderId });
  } else {
    window.fbq('track', 'Purchase', payload);
  }
};
