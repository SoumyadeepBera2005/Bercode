import { ProductLookupResponse, SearchProductItem } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  const data = await res.json();
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code || 'API_ERROR',
      data?.error?.message || `Request failed (${res.status})`
    );
  }
  return data as T;
}

export const api = {
  lookupBarcode(barcode: string) {
    return request<ProductLookupResponse>(
      `/products/${encodeURIComponent(barcode.trim())}`
    );
  },

  searchProducts(query: string, page = 1) {
    return request<{
      items: SearchProductItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/products/search?q=${encodeURIComponent(query.trim())}&page=${page}`);
  },
};
