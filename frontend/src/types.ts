export interface Product {
  name: string;
  brand: string | null;
  category: string | null;
  description: string | null;
  imageUrl: string | null;
  packQuantity: {
    value: number | null;
    unit: string | null;
  };
  mrp: number | null;
  sellingPrice: number | null;
  currency: string;
  manufacturer: string | null;
  countryOfOrigin: string | null;
  ingredients: string[];
  allergens: string[];
  nutrition: Record<string, unknown> | null;
  dietaryLabels: string[];
  source: string;
  lastUpdated: string | null;
}

export interface ProductLookupResponse {
  barcode: string;
  found: boolean;
  product: Product | null;
  missingFields: string[];
}

export interface SearchProductItem extends Product {
  barcode: string;
}

export interface RecentScanItem {
  barcode: string;
  name: string | null;
  brand: string | null;
  scannedAt: string;
}
