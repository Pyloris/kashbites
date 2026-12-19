import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { appConfig } from '../config/app-config.js';
import {
  getAdminToken,
  setAdminAuth,
  clearAdminAuth,
  getAdminSession,
  handleUnauthorizedResponse,
} from '../helpers/helpers.js';

// Re-export token & session helpers so existing modules importing from admin.api.js continue working
export {
  getAdminToken,
  getAdminSession,
  setAdminAuth,
  clearAdminAuth,
  getStoreToken,
  setStoreToken,
  clearStoreToken,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
} from '../helpers/helpers.js';

let _store = null;
export const setAdminStore = (storeInstance) => {
  _store = storeInstance;
};

const rawAdminBaseQuery = fetchBaseQuery({
  baseUrl: appConfig.api.baseUrl,
  prepareHeaders: (headers) => {
    const token = getAdminToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const adminBaseQueryWithAuthCheck = async (args, api, extraOptions) => {
  const result = await rawAdminBaseQuery(args, api, extraOptions);
  const url = typeof args === 'string' ? args : args?.url || '';
  const isLoginEndpoint = url.includes('/admin/auth/login');

  if (result.error?.status === 401 && !isLoginEndpoint) {
    handleUnauthorizedResponse({ isAdmin: true });
  }

  return result;
};

/**
 * RTK Query API for Admin functionalities
 */
export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: adminBaseQueryWithAuthCheck,
  tagTypes: [
    'AdminStats',
    'AdminProducts',
    'AdminCategories',
    'AdminCoupons',
    'AdminOffers',
    'AdminOrders',
    'AdminUsers',
    'AdminWebhooks',
    'AdminLeads',
  ],
  endpoints: (builder) => ({
    // Auth
    adminLogin: builder.mutation({
      query: (credentials) => ({
        url: '/admin/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),

    // Dashboard Stats
    getAdminStats: builder.query({
      query: () => '/admin/stats',
      providesTags: ['AdminStats'],
    }),

    // Products / Inventory
    getAdminProducts: builder.query({
      query: () => '/admin/products',
      providesTags: (result) =>
        result?.data && Array.isArray(result.data)
          ? [
              ...result.data.map(({ _id }) => ({ type: 'AdminProducts', id: _id })),
              { type: 'AdminProducts', id: 'LIST' },
            ]
          : [{ type: 'AdminProducts', id: 'LIST' }],
    }),
    createAdminProduct: builder.mutation({
      query: (productData) => ({
        url: '/admin/products',
        method: 'POST',
        body: productData,
      }),
      invalidatesTags: [{ type: 'AdminProducts', id: 'LIST' }, 'AdminStats'],
    }),
    updateAdminProduct: builder.mutation({
      query: ({ id, ...updates }) => ({
        url: `/admin/products/${id}`,
        method: 'PUT',
        body: updates,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'AdminProducts', id },
        { type: 'AdminProducts', id: 'LIST' },
      ],
    }),
    deleteAdminProduct: builder.mutation({
      query: (id) => ({
        url: `/admin/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'AdminProducts', id },
        { type: 'AdminProducts', id: 'LIST' },
        'AdminStats',
      ],
    }),
    toggleAdminProductStock: builder.mutation({
      query: (id) => ({
        url: `/admin/products/${id}/stock`,
        method: 'PATCH',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'AdminProducts', id },
        { type: 'AdminProducts', id: 'LIST' },
      ],
    }),
    bulkAdjustAdminPrices: builder.mutation({
      query: ({ percentage, category }) => ({
        url: '/admin/products/bulk-price',
        method: 'PUT',
        body: { percentage, category },
      }),
      invalidatesTags: [{ type: 'AdminProducts', id: 'LIST' }],
    }),

    // Categories
    getAdminCategories: builder.query({
      query: () => '/admin/categories',
      providesTags: ['AdminCategories'],
    }),
    createAdminCategory: builder.mutation({
      query: (categoryData) => ({
        url: '/admin/categories',
        method: 'POST',
        body: categoryData,
      }),
      invalidatesTags: ['AdminCategories'],
    }),
    updateAdminCategory: builder.mutation({
      query: ({ id, ...categoryData }) => ({
        url: `/admin/categories/${encodeURIComponent(id)}`,
        method: 'PUT',
        body: categoryData,
      }),
      invalidatesTags: ['AdminCategories'],
    }),
    deleteAdminCategory: builder.mutation({
      query: (id) => ({
        url: `/admin/categories/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminCategories'],
    }),

    // Coupons
    getAdminCoupons: builder.query({
      query: () => '/admin/coupons',
      providesTags: ['AdminCoupons'],
    }),
    createAdminCoupon: builder.mutation({
      query: (couponData) => ({
        url: '/admin/coupons',
        method: 'POST',
        body: couponData,
      }),
      invalidatesTags: ['AdminCoupons'],
    }),
    updateAdminCoupon: builder.mutation({
      query: ({ id, ...couponData }) => ({
        url: `/admin/coupons/${id}`,
        method: 'PUT',
        body: couponData,
      }),
      invalidatesTags: ['AdminCoupons'],
    }),
    deleteAdminCoupon: builder.mutation({
      query: (id) => ({
        url: `/admin/coupons/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminCoupons'],
    }),

    // Promotional Offers
    getAdminOffers: builder.query({
      query: () => '/admin/offers',
      providesTags: ['AdminOffers'],
    }),
    createAdminOffer: builder.mutation({
      query: (offerData) => ({
        url: '/admin/offers',
        method: 'POST',
        body: offerData,
      }),
      invalidatesTags: ['AdminOffers'],
    }),
    deleteAdminOffer: builder.mutation({
      query: (id) => ({
        url: `/admin/offers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminOffers'],
    }),

    // Shipping & Webhooks
    getAdminShippingConfig: builder.query({
      query: () => '/admin/shipping-config',
      providesTags: ['AdminWebhooks'],
    }),
    updateAdminShippingConfig: builder.mutation({
      query: (configData) => ({
        url: '/admin/shipping-config',
        method: 'PUT',
        body: configData,
      }),
      invalidatesTags: ['AdminWebhooks'],
    }),
    pushOrderWebhook: builder.mutation({
      query: (orderId) => ({
        url: `/admin/shipping-config/push/${orderId}`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminOrders', 'AdminWebhooks'],
    }),

    // Orders
    getAdminOrders: builder.query({
      query: () => '/admin/orders',
      providesTags: ['AdminOrders'],
    }),
    updateAdminOrderStatus: builder.mutation({
      query: ({ id, status, note }) => ({
        url: `/admin/orders/${id}/status`,
        method: 'PATCH',
        body: { status, note },
      }),
      invalidatesTags: ['AdminOrders', 'AdminStats'],
    }),
    cancelAdminOrder: builder.mutation({
      query: ({ id, reason }) => ({
        url: `/admin/orders/${id}/cancel`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['AdminOrders', 'AdminStats'],
    }),

    // Users
    getAdminUsers: builder.query({
      query: () => '/admin/users',
      providesTags: ['AdminUsers'],
    }),
    updateAdminUserPassword: builder.mutation({
      query: ({ id, newPassword }) => ({
        url: `/admin/users/${id}/password`,
        method: 'PUT',
        body: { newPassword },
      }),
      invalidatesTags: ['AdminUsers'],
    }),

    // Media Upload
    uploadAdminMedia: builder.mutation({
      query: ({ file, folder = 'products' }) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', folder);
        return {
          url: '/media/upload',
          method: 'POST',
          body: formData,
        };
      },
    }),

    // Prelaunch VIP Leads
    getAdminLeads: builder.query({
      query: (params = {}) => ({
        url: '/prelaunch/leads',
        params,
      }),
      providesTags: ['AdminLeads'],
    }),
    updateAdminLeadStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/prelaunch/leads/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['AdminLeads', 'AdminStats'],
    }),
    deleteAdminLead: builder.mutation({
      query: (id) => ({
        url: `/prelaunch/leads/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminLeads', 'AdminStats'],
    }),
  }),
});

// Export auto-generated hooks
export const {
  useAdminLoginMutation,
  useGetAdminStatsQuery,
  useGetAdminProductsQuery,
  useCreateAdminProductMutation,
  useUpdateAdminProductMutation,
  useDeleteAdminProductMutation,
  useToggleAdminProductStockMutation,
  useBulkAdjustAdminPricesMutation,
  useGetAdminCategoriesQuery,
  useCreateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminCouponsQuery,
  useCreateAdminCouponMutation,
  useUpdateAdminCouponMutation,
  useDeleteAdminCouponMutation,
  useGetAdminOffersQuery,
  useCreateAdminOfferMutation,
  useDeleteAdminOfferMutation,
  useGetAdminShippingConfigQuery,
  useUpdateAdminShippingConfigMutation,
  usePushOrderWebhookMutation,
  useGetAdminOrdersQuery,
  useUpdateAdminOrderStatusMutation,
  useCancelAdminOrderMutation,
  useGetAdminUsersQuery,
  useUpdateAdminUserPasswordMutation,
  useUploadAdminMediaMutation,
  useGetAdminLeadsQuery,
  useUpdateAdminLeadStatusMutation,
  useDeleteAdminLeadMutation,
} = adminApi;

// Safe JSON parser helper to prevent "Unexpected token '<' ..." HTML errors
const parseJsonResponse = async (res) => {
  if (res.status === 401 && !String(res.url || '').includes('/admin/auth/login')) {
    handleUnauthorizedResponse({ isAdmin: true });
  }

  const text = await res.text();
  const retryAfterHeader = res.headers.get('Retry-After');
  const parsedRetryHeader = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : null;
  try {
    const json = JSON.parse(text);
    const retryAfterSeconds =
      json?.data?.retryAfterSeconds ??
      (Number.isFinite(parsedRetryHeader) && parsedRetryHeader > 0 ? parsedRetryHeader : null);
    return {
      ...json,
      statusCode: res.status,
      ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
    };
  } catch {
    const stripped = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      success: false,
      status: 0,
      statusCode: res.status,
      ...(Number.isFinite(parsedRetryHeader) && parsedRetryHeader > 0
        ? { retryAfterSeconds: parsedRetryHeader }
        : {}),
      message: stripped.slice(0, 150) || `Server error (${res.status}: ${res.statusText || 'Non-JSON response'})`,
    };
  }
};

// Internal fetch helper for direct async method invocations
const adminFetch = async (endpoint, options = {}) => {
  const token = getAdminToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const url = `${appConfig.api.baseUrl}${endpoint}`;
  try {
    const res = await fetch(url, { ...options, headers });
    return await parseJsonResponse(res);
  } catch (err) {
    console.error(`adminFetch error on ${endpoint}:`, err);
    return { success: false, message: err?.message || 'Network error' };
  }
};

// Convenience direct async methods attached directly to adminApi
adminApi.login = (username, password) =>
  adminFetch('/admin/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
adminApi.getStats = () => adminFetch('/admin/stats');
adminApi.getProducts = () => adminFetch('/admin/products');
adminApi.createProduct = (data) =>
  adminFetch('/admin/products', { method: 'POST', body: JSON.stringify(data) });
adminApi.updateProduct = (id, data) =>
  adminFetch(`/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) });
adminApi.deleteProduct = (id) =>
  adminFetch(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
adminApi.toggleProductStock = (id, data) =>
  adminFetch(`/admin/products/${encodeURIComponent(id)}/stock`, { method: 'PATCH', body: JSON.stringify(data || {}) });
adminApi.bulkAdjustPrices = (percentage, category) =>
  adminFetch('/admin/products/bulk-price', { method: 'PUT', body: JSON.stringify({ percentage, category }) });
adminApi.getCategories = () => adminFetch('/admin/categories');
adminApi.createCategory = (data) =>
  adminFetch('/admin/categories', { method: 'POST', body: JSON.stringify(data) });
adminApi.updateCategory = (id, data) =>
  adminFetch(`/admin/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) });
adminApi.deleteCategory = (id) =>
  adminFetch(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
adminApi.getCoupons = () => adminFetch('/admin/coupons');
adminApi.createCoupon = (data) =>
  adminFetch('/admin/coupons', { method: 'POST', body: JSON.stringify(data) });
adminApi.updateCoupon = (id, data) =>
  adminFetch(`/admin/coupons/${id}`, { method: 'PUT', body: JSON.stringify(data) });
adminApi.deleteCoupon = (id) =>
  adminFetch(`/admin/coupons/${id}`, { method: 'DELETE' });
adminApi.getOffers = () => adminFetch('/admin/offers');
adminApi.createOffer = (data) =>
  adminFetch('/admin/offers', { method: 'POST', body: JSON.stringify(data) });
adminApi.deleteOffer = (id) =>
  adminFetch(`/admin/offers/${id}`, { method: 'DELETE' });
adminApi.getOrders = () => adminFetch('/admin/orders');
adminApi.syncOrderToRehbarPost = (orderId) =>
  adminFetch(`/admin/orders/${orderId}/rehbarpost`, { method: 'POST' });
adminApi.syncAllOrdersToRehbarPost = () =>
  adminFetch('/admin/orders/rehbarpost/sync-all', { method: 'POST' });
adminApi.syncRehbarPostStatuses = () =>
  adminFetch('/admin/orders/rehbarpost/sync-statuses', { method: 'POST' });
adminApi.updateOrderStatus = (id, status, note) =>
  adminFetch(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) });
adminApi.cancelOrder = (id, reason) =>
  adminFetch(`/admin/orders/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) });
adminApi.deleteOrder = (id) =>
  adminFetch(`/admin/orders/${id}`, { method: 'DELETE' });
adminApi.getUsers = () => adminFetch('/admin/users');
adminApi.updateUserPassword = (id, newPassword) =>
  adminFetch(`/admin/users/${id}/password`, { method: 'PUT', body: JSON.stringify({ newPassword }) });
adminApi.getShippingConfig = () => adminFetch('/admin/shipping-config');
adminApi.updateShippingConfig = (data) =>
  adminFetch('/admin/shipping-config', { method: 'PUT', body: JSON.stringify(data) });
adminApi.pushOrderWebhook = (orderId) =>
  adminFetch(`/admin/shipping-config/push/${orderId}`, { method: 'POST' });
adminApi.uploadMedia = async (file, folder = 'products') => {
  const token = getAdminToken();
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);
  try {
    const res = await fetch(`${appConfig.api.baseUrl}/media/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    return await parseJsonResponse(res);
  } catch (err) {
    return { success: false, message: err?.message || 'Media upload error' };
  }
};
adminApi.uploadMultipleMedia = async (files, folder = 'products') => {
  const token = getAdminToken();
  const formData = new FormData();
  const fileArray = Array.from(files || []);
  fileArray.forEach((file) => {
    formData.append('files', file);
  });
  formData.append('folder', folder);
  try {
    const res = await fetch(`${appConfig.api.baseUrl}/media/upload-multiple`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    return await parseJsonResponse(res);
  } catch (err) {
    return { success: false, message: err?.message || 'Media upload error' };
  }
};
adminApi.getLeads = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return adminFetch(`/prelaunch/leads${qs ? `?${qs}` : ''}`);
};
adminApi.updateLeadStatus = (id, status) =>
  adminFetch(`/prelaunch/leads/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
adminApi.deleteLead = (id) =>
  adminFetch(`/prelaunch/leads/${id}`, { method: 'DELETE' });
adminApi.getReviews = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return adminFetch(`/admin/reviews${qs ? `?${qs}` : ''}`);
};
adminApi.updateReview = (id, data) =>
  adminFetch(`/admin/reviews/${id}`, { method: 'PUT', body: JSON.stringify(data) });
adminApi.deleteReview = (id) =>
  adminFetch(`/admin/reviews/${id}`, { method: 'DELETE' });
adminApi.getReels = () => adminFetch('/admin/reels');
adminApi.createReel = (data) =>
  adminFetch('/admin/reels', { method: 'POST', body: JSON.stringify(data) });
adminApi.updateReel = (id, data) =>
  adminFetch(`/admin/reels/${id}`, { method: 'PUT', body: JSON.stringify(data) });
adminApi.deleteReel = (id) =>
  adminFetch(`/admin/reels/${id}`, { method: 'DELETE' });

export default adminApi;
