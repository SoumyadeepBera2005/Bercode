import { env } from '../../config/env';
import { OpenFactsProvider } from './openFactsProvider';
import { OpenFdaProvider } from './openFdaProvider';
import { ExternalProductData, ProductProvider, ProviderUnavailableError } from './types';
import { UpcItemDbProvider } from './upcItemDbProvider';

const openFoodFacts = new OpenFactsProvider(
  'Open Food Facts',
  env.openFoodFactsBaseUrl,
  'Grocery & Food'
);

const openBeautyFacts = new OpenFactsProvider(
  'Open Beauty Facts',
  env.openBeautyFactsBaseUrl,
  'Personal Care & Cosmetics'
);

const openProductsFacts = new OpenFactsProvider(
  'Open Products Facts',
  env.openProductsFactsBaseUrl,
  'Household & General'
);

const providers: ProductProvider[] = [
  openFoodFacts,
  openProductsFacts,
  openBeautyFacts,
  new UpcItemDbProvider(),
  new OpenFdaProvider(),
];

export async function searchExternalProducts(
  query: string,
  limit = 15
): Promise<ExternalProductData[]> {
  const settled = await Promise.allSettled([
    openFoodFacts.searchByText(query, limit),
    openProductsFacts.searchByText(query, Math.ceil(limit / 2)),
    openBeautyFacts.searchByText(query, Math.ceil(limit / 2)),
  ]);

  const seen = new Set<string>();
  const combined: ExternalProductData[] = [];

  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      if (!seen.has(item.barcode)) {
        seen.add(item.barcode);
        combined.push(item);
      }
    }
  }

  return combined.slice(0, limit);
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
