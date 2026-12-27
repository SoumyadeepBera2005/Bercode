import { env } from '../../config/env';
import { ExternalProductData, ProductProvider } from './types';

/**
 * Best-effort fallback provider for medicine / healthcare UPCs via OpenFDA Drug NDC API.
 */
export class OpenFdaProvider implements ProductProvider {
  public readonly name = 'OpenFDA';

  async lookupByBarcode(barcode: string): Promise<ExternalProductData | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.externalLookupTimeoutMs);

    try {
      const url = `https://api.fda.gov/drug/ndc.json?search=openfda.upc:"${encodeURIComponent(barcode)}"&limit=1`;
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
        results?: Array<{
          brand_name?: string;
          generic_name?: string;
          labeler_name?: string;
          dosage_form?: string;
          route?: string[];
          active_ingredients?: Array<{ name?: string; strength?: string }>;
        }>;
      };

      const item = payload.results?.[0];
      const name = item?.brand_name?.trim() || item?.generic_name?.trim();
      if (!item || !name) {
        return null;
      }

      const ingredients = Array.isArray(item.active_ingredients)
        ? item.active_ingredients
            .map((ing) => [ing.name, ing.strength].filter(Boolean).join(' ').trim())
            .filter(Boolean)
        : [];

      const descParts = [item.generic_name, item.dosage_form, item.route?.join(', ')].filter(
        Boolean
      );

      return {
        barcode,
        name,
        brand: item.labeler_name?.trim() || null,
        category: 'Medicine & Healthcare',
        description: descParts.length > 0 ? descParts.join(' • ') : null,
        imageUrl: null,
        packQuantityValue: null,
        packQuantityUnit: null,
        manufacturer: item.labeler_name?.trim() || null,
        countryOfOrigin: null,
        ingredients,
        allergens: [],
        nutrition: null,
        dietaryLabels: [],
        source: this.name,
        fetchedAt: new Date(),
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
