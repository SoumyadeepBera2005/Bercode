import { env } from '../../config/env';
import {
  ExternalProductData,
  ProductProvider,
  ProviderUnavailableError,
} from './types';

function parseQuantity(quantityRaw?: string): { value: number | null; unit: string | null } {
  if (!quantityRaw) return { value: null, unit: null };
  const match = quantityRaw.trim().match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/);
  if (!match) return { value: null, unit: null };
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return { value: null, unit: null };
  return { value, unit: match[2].toLowerCase() };
}

function cleanTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => t.replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim())
    .filter(Boolean);
}

function normalizeRawProduct(
  p: {
    code?: string;
    product_name?: string;
    brands?: string;
    categories?: string;
    generic_name?: string;
    image_front_url?: string;
    image_url?: string;
    quantity?: string;
    manufacturing_places?: string;
    countries?: string;
    ingredients_text?: string;
    allergens_tags?: string[];
    labels_tags?: string[];
    nutriments?: Record<string, unknown>;
  },
  barcode: string,
  sourceName: string,
  defaultCategory: string
): ExternalProductData | null {
  const productName = p.product_name?.trim();
  if (!productName) return null;

  const qty = parseQuantity(p.quantity);
  const ingredients = p.ingredients_text
    ? p.ingredients_text
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const category = p.categories
    ? p.categories.split(',')[0].trim() || defaultCategory
    : defaultCategory;

  return {
    barcode,
    name: productName,
    brand: p.brands ? p.brands.split(',')[0].trim() || null : null,
    category,
    description: p.generic_name?.trim() || null,
    imageUrl: p.image_front_url || p.image_url || null,
    packQuantityValue: qty.value,
    packQuantityUnit: qty.unit,
    manufacturer: p.manufacturing_places?.trim() || null,
    countryOfOrigin: p.countries ? p.countries.split(',')[0].trim() || null : null,
    ingredients,
    allergens: cleanTags(p.allergens_tags),
    nutrition: p.nutriments || null,
    dietaryLabels: cleanTags(p.labels_tags),
    source: sourceName,
    fetchedAt: new Date(),
  };
}

/**
 * Shared adapter for Open Food Facts, Open Beauty Facts, and Open Products Facts.
 */
export class OpenFactsProvider implements ProductProvider {
  constructor(
    public readonly name: string,
    private readonly baseUrl: string,
    private readonly defaultCategory: string
  ) {}

  async searchByText(query: string, limit = 15): Promise<ExternalProductData[]> {
    const controller = new AbortController();
    const timeoutMs = Math.max(env.externalLookupTimeoutMs, 10000);
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const origin = new URL(this.baseUrl).origin;
      const url = `${origin}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=${limit}`;
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'UniversalBarcodeScannerWeb/1.1',
          Accept: 'application/json',
        },
      });
      if (!response.ok) return [];

      const payload = (await response.json()) as {
        products?: Array<Parameters<typeof normalizeRawProduct>[0]>;
      };

      if (!Array.isArray(payload.products)) return [];

      return payload.products
        .map((raw) =>
          raw.code
            ? normalizeRawProduct(raw, raw.code, this.name, this.defaultCategory)
            : null
        )
        .filter((item): item is ExternalProductData => item !== null);
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  async lookupByBarcode(barcode: string): Promise<ExternalProductData | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.externalLookupTimeoutMs);

    try {
      const url = `${this.baseUrl}/product/${encodeURIComponent(barcode)}.json`;
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'UniversalBarcodeScannerWeb/1.1',
          Accept: 'application/json',
        },
      });

      if (response.status === 404) {
        return null;
      }

      if (response.status === 429 || response.status >= 500) {
        throw new ProviderUnavailableError(
          this.name,
          `${this.name} returned HTTP ${response.status}`
        );
      }

      if (!response.ok) {
        return null;
      }

      const payload = (await response.json()) as {
        status?: number;
        product?: {
          code?: string;
          product_name?: string;
          brands?: string;
          categories?: string;
          generic_name?: string;
          image_front_url?: string;
          image_url?: string;
          quantity?: string;
          manufacturing_places?: string;
          countries?: string;
          ingredients_text?: string;
          allergens_tags?: string[];
          labels_tags?: string[];
          nutriments?: Record<string, unknown>;
        };
      };

      const productName = payload.product?.product_name?.trim();
      if (payload.status !== 1 || !payload.product || !productName) {
        return null;
      }

      const p = payload.product;
      const qty = parseQuantity(p.quantity);
      const ingredients = p.ingredients_text
        ? p.ingredients_text
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const category = p.categories
        ? p.categories.split(',')[0].trim() || this.defaultCategory
        : this.defaultCategory;

      return {
        barcode,
        name: productName,
        brand: p.brands ? p.brands.split(',')[0].trim() || null : null,
        category,
        description: p.generic_name?.trim() || null,
        imageUrl: p.image_front_url || p.image_url || null,
        packQuantityValue: qty.value,
        packQuantityUnit: qty.unit,
        manufacturer: p.manufacturing_places?.trim() || null,
        countryOfOrigin: p.countries ? p.countries.split(',')[0].trim() || null : null,
        ingredients,
        allergens: cleanTags(p.allergens_tags),
        nutrition: p.nutriments || null,
        dietaryLabels: cleanTags(p.labels_tags),
        source: this.name,
        fetchedAt: new Date(),
      };
    } catch (err) {
      if (err instanceof ProviderUnavailableError) {
        throw err;
      }
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'External provider request timed out.'
          : 'Unable to reach external provider.';
      throw new ProviderUnavailableError(this.name, message);
    } finally {
      clearTimeout(timer);
    }
  }
}
