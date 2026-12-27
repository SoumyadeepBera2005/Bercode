import { env } from '../../config/env';
import { OpenFactsProvider } from './openFactsProvider';
import { ExternalProductData, ProductProvider, ProviderUnavailableError } from './types';

const openFoodFacts = new OpenFactsProvider(
  'Open Food Facts',
  env.openFoodFactsBaseUrl,
  'Grocery & Food'
);

const providers: ProductProvider[] = [
  openFoodFacts,
  new OpenFactsProvider('Open Beauty Facts', env.openBeautyFactsBaseUrl, 'Personal Care & Cosmetics'),
  new OpenFactsProvider('Open Products Facts', env.openProductsFactsBaseUrl, 'Household & General'),
];

export async function searchExternalProducts(
  query: string,
  limit = 15
): Promise<ExternalProductData[]> {
  return openFoodFacts.searchByText(query, limit);
}

export async function lookupExternalProviders(barcode: string): Promise<{
  result: ExternalProductData | null;
  providerError: ProviderUnavailableError | null;
}> {
  let lastError: ProviderUnavailableError | null = null;

  for (const provider of providers) {
    try {
      const result = await provider.lookupByBarcode(barcode);
      if (result) {
        return { result, providerError: null };
      }
    } catch (err) {
      lastError =
        err instanceof ProviderUnavailableError
          ? err
          : new ProviderUnavailableError(provider.name, 'Unexpected provider error.');
    }
  }

  return { result: null, providerError: lastError };
}
