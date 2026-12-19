import { baseApi } from './base-api.js';

export const reelsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getReels: builder.query({
      query: (limit = 20) => `/reels?limit=${limit}`,
      transformResponse: (response) => response?.data || [],
      providesTags: ['Reel'],
    }),
  }),
  overrideExisting: false,
});

export const { useGetReelsQuery } = reelsApi;
