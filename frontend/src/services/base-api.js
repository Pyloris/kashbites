import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { appConfig } from '../config/app-config.js';
import { getStoreToken, handleUnauthorizedResponse } from '../helpers/helpers.js';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: appConfig.api.baseUrl,
  prepareHeaders: (headers) => {
    try {
      const token = getStoreToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    } catch {
      // Ignore localStorage errors in restricted environments
    }
    return headers;
  },
});

const baseQueryWithAuthCheck = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  const url = typeof args === 'string' ? args : args?.url || '';
  const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

  if (result.error?.status === 401 && !isAuthEndpoint) {
    handleUnauthorizedResponse({ isAdmin: false });
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithAuthCheck,
  tagTypes: ['Product', 'Category', 'Order', 'User', 'Review', 'Reel'],
  endpoints: () => ({}),
});

