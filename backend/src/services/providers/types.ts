export interface ExternalProductData {
  barcode: string;
  name: string;
  brand: string | null;
  category: string | null;
  description: string | null;
  imageUrl: string | null;
  packQuantityValue: number | null;
  packQuantityUnit: string | null;
  manufacturer: string | null;
  countryOfOrigin: string | null;
  ingredients: string[];
  allergens: string[];
  nutrition: Record<string, unknown> | null;
  dietaryLabels: string[];
  source: string;
  fetchedAt: Date;
}

export class ProviderUnavailableError extends Error {
  constructor(
    public provider: string,
    message: string
  ) {
    super(message);
    this.name = 'ProviderUnavailableError';
  }
}

export interface ProductProvider {
  name: string;
  lookupByBarcode(barcode: string): Promise<ExternalProductData | null>;
}
