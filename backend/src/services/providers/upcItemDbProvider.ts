import { env } from '../../config/env';
import { ExternalProductData, ProductProvider } from './types';

/**
 * Best-effort fallback provider for electronics, accessories, and general retail items
 * via UPCitemdb's public trial lookup endpoint (no API key required).
 */
export class UpcItemDbProvider implements ProductProvider {
  public readonly name = 'UPCitemdb';

  async lookupByBarcode(barcode: string): Promise<ExternalProductData | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.externalLookupTimeoutMs);

    try {
      const url = `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(barcode)}`;
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'UniversalBarcodeScannerWeb/1.1',
        },
      });

      if (!response.ok) {
        return null;
      }

      const payload = (await response.json()) as {
        code?: string;
        items?: Array<{
          title?: string;
          brand?: string;
          category?: string;
          description?: string;
          images?: string[];
          model?: string;
        }>;
      };

      const item = payload.items?.[0];
      const title = item?.title?.trim();
      if (!item || !title) {
        return null;
      }

      return {
        barcode,
        name: title,
        brand: item.brand?.trim() || null,
        category: item.category?.trim() || 'General Retail & Electronics',
        description: item.description?.trim() || (item.model ? `Model: ${item.model}` : null),
        imageUrl: item.images?.[0] || null,
        packQuantityValue: null,
        packQuantityUnit: null,
        manufacturer: item.brand?.trim() || null,
        countryOfOrigin: null,
        ingredients: [],
        allergens: [],
        nutrition: null,
        dietaryLabels: [],
        source: this.name,
        fetchedAt: new Date(),
      };
    } catch {
      // Non-fatal fallback: do not block other providers or return 503 for trial rate limits
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
