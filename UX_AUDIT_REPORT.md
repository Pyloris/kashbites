# Baymard E-Commerce UX Audit Report — KashBites

- **Methodology**: Baymard Institute Full-Funnel E-Commerce UX Audit (`https://baymard.com/blog/ecommerce-ux-audit`)
- **Audit Date**: 2026-12-16
- **Scope**: Checkout, Cart Drawer, Product Detail Page (PDP), Product Discovery (Catalog/Search/Filter/Sort), Homepage & Global Navigation

---

## Executive Summary

| Severity | Count | Funnel Tiers Affected | Action Routing |
| :--- | :---: | :--- | :--- |
| **Severity 1 (Critical)** | 3 | Cart, PDP, Discovery | **Fix Now** |
| **Severity 2 (Major)** | 4 | Checkout, PDP, Discovery, Navigation | **Fix Now** |
| **Severity 3 (Minor)** | 2 | Cart, PDP | **Polish / Instrument** |

---

## Prioritized Findings (Bottom-of-Funnel First)

### 1. [Severity 1 · Critical · Zone 2 Cart] Promo Coupon Errors Silently Swallowed
- **Files**: `frontend/src/context/CartContext.jsx` (L178–L201), `frontend/src/components/custom/CartDrawer.jsx` (L24–L30)
- **Issue**: `applyCoupon` fires `validateCouponMutation` asynchronously, swallows errors with `.catch(() => {})`, and returns `true` synchronously. It also passes `Math.max(currentCheckoutSubtotal, 500)`, masking minimum-order validation.
- **User Impact**: Customers entering an invalid, expired, or ineligible promo code receive no feedback in the Cart Drawer.
- **Action**: **Fix Now** — Make `applyCoupon` `async`, pass the true subtotal, and return `{ success, message }` so `CartDrawer` displays inline error/loading states.

### 2. [Severity 1 · Critical · Zone 3 PDP & Zone 5 Cards] Out-of-Stock Variations Can Be Added to Cart
- **Files**: `frontend/src/pages/product-detail/components/product-info.jsx`, `frontend/src/components/custom/ProductCard.jsx`
- **Issue**: Neither component checks `nw.inStock === false` / `product.inStock === false`. Users can add unavailable items to their cart and only discover the stock error at the final checkout submission.
- **Action**: **Fix Now** — Render clear `Out of stock` states on unavailable variations and disable **Add to cart** / **Buy now** when out of stock.

### 3. [Severity 1 · Critical · Zone 4 Discovery] Price Sorting Broken Due to Parameter Mismatch
- **Files**: `frontend/src/pages/home/components/category-bar.jsx` (L20–L21), `frontend/src/pages/catalog/catalog-page.jsx` (L69–L70), `backend/src/services/product.service.js` (L30–L31)
- **Issue**: Frontend sends `sort=price-asc` and `sort=price-desc`, while `ProductService.list` only checks `price-low` and `price-high`.
- **User Impact**: Sorting products by price on both Home and Catalog silently returns unsorted results.
- **Action**: **Fix Now** — Support both `price-asc`/`price-low` and `price-desc`/`price-high` in `ProductService.list`.

### 4. [Severity 2 · Major · Zone 1 Checkout] Missing Inline Field Validation & Error Indicators
- **File**: `frontend/src/pages/checkout/checkout-page.jsx`
- **Issue**: Address form validation only runs on submit and displays a single top `<Alert>` banner without highlighting the offending field or clearing errors as the user corrects inputs.
- **Action**: **Fix Now** — Add per-field validation feedback on blur/submit for email, 10-digit phone, 6-digit PIN code, and required address fields.

### 5. [Severity 2 · Major · Zone 4 Discovery] Duplicate "All Dry Fruits" Tab on Catalog Page
- **File**: `frontend/src/pages/catalog/catalog-page.jsx` (L59–L65)
- **Issue**: `ProductService.getCategories()` already prepends `{ id: 'all', name: 'All Dry Fruits' }`, and `CatalogPage` prepends it a second time.
- **Action**: **Fix Now** — Deduplicate category tabs in `CatalogPage`.

### 6. [Severity 2 · Major · Zone 5 Navigation] Global Search Non-Functional Outside Home Page
- **File**: `frontend/src/layouts/components/Navbar.jsx` (L136–L168)
- **Issue**: Typing in the navbar search input only filters `HomePage`; on `/product/:id`, `/catalog`, `/checkout`, or `/about`, entering a search query and pressing Enter does not navigate to search results.
- **Action**: **Fix Now** — Submit navbar search to `/catalog?search=<query>` from any route.

### 7. [Severity 2 · Major · Zone 3 PDP] Product Gallery Lacks Next/Prev Controls & Zoom Lightbox
- **File**: `frontend/src/pages/product-detail/components/product-gallery.jsx`
- **Issue**: Users on mobile or desktop cannot step through images with prev/next arrows or click to zoom into product photography.
- **Action**: **Fix Now** — Add prev/next navigation arrows and a click-to-zoom modal lightbox.

### 8. [Severity 3 · Minor · Zone 2 Cart] Coupon Validation Loading Indicator
- **File**: `frontend/src/components/custom/CartDrawer.jsx`
- **Issue**: The **Apply** coupon button does not show a loading state while `validateCouponMutation` is in flight.
- **Action**: **Fix Now** alongside Finding #1.
