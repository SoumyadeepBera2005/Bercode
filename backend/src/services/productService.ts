import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { validateBarcode } from '../utils/barcode';
import { lookupExternalProviders, searchExternalProducts } from './providers';
import { ExternalProductData } from './providers/types';

export interface NormalizedProduct {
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
  product: NormalizedProduct | null;
  missingFields: string[];
}

function computeMissingFields(p: NormalizedProduct): string[] {
  const missing: string[] = [];
  if (!p.brand) missing.push('brand');
  if (!p.category) missing.push('category');
  if (p.packQuantity.value === null) missing.push('packQuantity');
  if (p.mrp === null) missing.push('mrp');
  if (p.sellingPrice === null) missing.push('sellingPrice');
  if (!p.manufacturer) missing.push('manufacturer');
  if (p.ingredients.length === 0) missing.push('ingredients');
  return missing;
}

function fromExternal(ext: ExternalProductData): NormalizedProduct {
  return {
    name: ext.name,
    brand: ext.brand,
    category: ext.category,
    description: ext.description,
    imageUrl: ext.imageUrl,
    packQuantity: {
      value: ext.packQuantityValue,
      unit: ext.packQuantityUnit,
    },
    mrp: null,
    sellingPrice: null,
    currency: 'INR',
    manufacturer: ext.manufacturer,
    countryOfOrigin: ext.countryOfOrigin,
    ingredients: ext.ingredients,
    allergens: ext.allergens,
    nutrition: ext.nutrition,
    dietaryLabels: ext.dietaryLabels,
    source: ext.source,
    lastUpdated: ext.fetchedAt.toISOString(),
  };
}

type DbProduct = Prisma.ProductGetPayload<{ include: { prices: true } }>;

function fromDb(row: DbProduct): NormalizedProduct {
  const mrpRow = row.prices.find((p) => p.priceType === 'MRP');
  const sellingRow = row.prices.find((p) => p.priceType === 'SELLING');

  return {
    name: row.name,
    brand: row.brand,
    category: row.category,
    description: row.description,
    imageUrl: row.imageUrl,
    packQuantity: {
      value: row.packQuantityValue !== null ? Number(row.packQuantityValue) : null,
      unit: row.packQuantityUnit,
    },
    mrp: mrpRow ? Number(mrpRow.amount) : null,
    sellingPrice: sellingRow ? Number(sellingRow.amount) : null,
    currency: mrpRow?.currency ?? sellingRow?.currency ?? 'INR',
    manufacturer: row.manufacturer,
    countryOfOrigin: row.countryOfOrigin,
    ingredients: Array.isArray(row.ingredients) ? (row.ingredients as string[]) : [],
    allergens: Array.isArray(row.allergens) ? (row.allergens as string[]) : [],
    nutrition:
      row.nutrition && typeof row.nutrition === 'object'
        ? (row.nutrition as Record<string, unknown>)
        : null,
    dietaryLabels: Array.isArray(row.dietaryLabels)
      ? (row.dietaryLabels as string[])
      : [],
    source: row.source,
    lastUpdated: row.updatedAt.toISOString(),
  };
}

export async function lookupProductByBarcode(
  rawBarcode: string
): Promise<ProductLookupResponse> {
  const validation = validateBarcode(rawBarcode);
  if (!validation.valid) {
    throw new AppError(400, 'INVALID_BARCODE', validation.reason || 'Invalid barcode.');
  }

  const barcode = validation.code;

  try {
    const cached = await prisma.product.findUnique({
      where: { barcode },
      include: { prices: { orderBy: { observedAt: 'desc' } } },
    });

    if (cached) {
      const normalized = fromDb(cached);
      return {
        barcode,
        found: true,
        product: normalized,
        missingFields: computeMissingFields(normalized),
      };
    }
  } catch {
    // Allow external lookup to proceed if database is not yet initialized
  }

  const { result, providerError } = await lookupExternalProviders(barcode);

  if (!result) {
    if (providerError) {
      throw new AppError(
        503,
        'PROVIDER_UNAVAILABLE',
        `${providerError.provider} is unavailable: ${providerError.message}`
      );
    }
    return {
      barcode,
      found: false,
      product: null,
      missingFields: [],
    };
  }

  // Cache provider result in PostgreSQL when available
  try {
    await prisma.product.upsert({
      where: { barcode },
      update: {
        name: result.name,
        brand: result.brand,
        category: result.category,
        description: result.description,
        imageUrl: result.imageUrl,
        packQuantityValue: result.packQuantityValue,
        packQuantityUnit: result.packQuantityUnit,
        manufacturer: result.manufacturer,
        countryOfOrigin: result.countryOfOrigin,
        ingredients: result.ingredients,
        allergens: result.allergens,
        nutrition: result.nutrition
          ? (result.nutrition as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        dietaryLabels: result.dietaryLabels,
        source: result.source,
      },
      create: {
        barcode,
        name: result.name,
        brand: result.brand,
        category: result.category,
        description: result.description,
        imageUrl: result.imageUrl,
        packQuantityValue: result.packQuantityValue,
        packQuantityUnit: result.packQuantityUnit,
        manufacturer: result.manufacturer,
        countryOfOrigin: result.countryOfOrigin,
        ingredients: result.ingredients,
        allergens: result.allergens,
        nutrition: result.nutrition
          ? (result.nutrition as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        dietaryLabels: result.dietaryLabels,
        source: result.source,
      },
    });
  } catch {
    // Non-fatal if DB cache write fails
  }

  const normalized = fromExternal(result);
  return {
    barcode,
    found: true,
    product: normalized,
    missingFields: computeMissingFields(normalized),
  };
}

export async function searchCachedProducts(query: string, page = 1, limit = 20) {
  const q = query.trim();
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = q
    ? {
        OR: [
          { name: { contains: q } },
          { brand: { contains: q } },
          { barcode: { contains: q } },
        ],
      }
    : {};

  let localItems: Array<{ barcode: string } & NormalizedProduct> = [];
  let localTotal = 0;

  try {
    const [rows, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { prices: { orderBy: { observedAt: 'desc' } } },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    localItems = rows.map((row) => ({
      barcode: row.barcode,
      ...fromDb(row),
    }));
    localTotal = total;
  } catch {
    localItems = [];
    localTotal = 0;
  }

  if (q && page === 1 && localItems.length < limit) {
    const external = await searchExternalProducts(q, limit - localItems.length);
    const seen = new Set(localItems.map((item) => item.barcode));
    const merged = [
      ...localItems,
      ...external
        .filter((ext) => !seen.has(ext.barcode))
        .map((ext) => ({ barcode: ext.barcode, ...fromExternal(ext) })),
    ];

    return {
      items: merged,
      pagination: {
        page,
        limit,
        total: Math.max(localTotal, merged.length),
        totalPages: 1,
      },
    };
  }

  return {
    items: localItems,
    pagination: {
      page,
      limit,
      total: localTotal,
      totalPages: Math.max(1, Math.ceil(localTotal / limit)),
    },
  };
}

export async function addProductPrice(
  rawBarcode: string,
  input: {
    priceType: 'MRP' | 'SELLING';
    amount: number;
    currency: string;
    seller?: string | null;
    source?: string;
  }
): Promise<ProductLookupResponse> {
  const validation = validateBarcode(rawBarcode);
  if (!validation.valid) {
    throw new AppError(400, 'INVALID_BARCODE', validation.reason || 'Invalid barcode.');
  }

  const barcode = validation.code;
  let product = await prisma.product.findUnique({ where: { barcode } });

  if (!product) {
    const lookup = await lookupProductByBarcode(barcode);
    if (!lookup.found) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found for this barcode.');
    }
    product = await prisma.product.findUnique({ where: { barcode } });
  }

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found in database.');
  }

  await prisma.productPrice.create({
    data: {
      productId: product.id,
      priceType: input.priceType,
      amount: input.amount,
      currency: input.currency.toUpperCase(),
      seller: input.seller?.trim() || null,
      source: input.source?.trim() || 'User observed',
    },
  });

  const updated = await prisma.product.findUnique({
    where: { barcode },
    include: { prices: { orderBy: { observedAt: 'desc' } } },
  });

  if (!updated) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const normalized = fromDb(updated);
  return {
    barcode,
    found: true,
    product: normalized,
    missingFields: computeMissingFields(normalized),
  };
}

export async function createOrUpdateProduct(input: {
  barcode: string;
  name: string;
  brand?: string | null;
  category?: string | null;
  description?: string | null;
  packQuantityValue?: number | null;
  packQuantityUnit?: string | null;
  manufacturer?: string | null;
  mrp?: number | null;
  currency?: string;
}): Promise<ProductLookupResponse> {
  const validation = validateBarcode(input.barcode);
  if (!validation.valid) {
    throw new AppError(400, 'INVALID_BARCODE', validation.reason || 'Invalid barcode.');
  }

  const barcode = validation.code;
  const saved = await prisma.product.upsert({
    where: { barcode },
    update: {
      name: input.name.trim(),
      brand: input.brand?.trim() || null,
      category: input.category?.trim() || null,
      description: input.description?.trim() || null,
      packQuantityValue: input.packQuantityValue ?? null,
      packQuantityUnit: input.packQuantityUnit?.trim() || null,
      manufacturer: input.manufacturer?.trim() || null,
      source: 'User contributed',
      verificationStatus: 'user_added',
    },
    create: {
      barcode,
      name: input.name.trim(),
      brand: input.brand?.trim() || null,
      category: input.category?.trim() || null,
      description: input.description?.trim() || null,
      packQuantityValue: input.packQuantityValue ?? null,
      packQuantityUnit: input.packQuantityUnit?.trim() || null,
      manufacturer: input.manufacturer?.trim() || null,
      source: 'User contributed',
      verificationStatus: 'user_added',
    },
  });

  if (typeof input.mrp === 'number' && input.mrp > 0) {
    await prisma.productPrice.create({
      data: {
        productId: saved.id,
        priceType: 'MRP',
        amount: input.mrp,
        currency: (input.currency || 'INR').toUpperCase(),
        source: 'User contributed',
      },
    });
  }

  const withPrices = await prisma.product.findUnique({
    where: { id: saved.id },
    include: { prices: { orderBy: { observedAt: 'desc' } } },
  });

  if (!withPrices) {
    throw new AppError(500, 'SAVE_FAILED', 'Failed to load saved product.');
  }

  const normalized = fromDb(withPrices);
  return {
    barcode,
    found: true,
    product: normalized,
    missingFields: computeMissingFields(normalized),
  };
}
