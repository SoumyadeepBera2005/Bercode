import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import * as providers from '../src/services/providers';
import { ProviderUnavailableError } from '../src/services/providers/types';

jest.mock('../src/config/prisma', () => ({
  prisma: {
    product: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

const app = createApp();

describe('Universal Barcode Scanner API (spec v1.1)', () => {
  it('returns 200 ok on /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns 400 for malformed barcode or QR URL', async () => {
    const badCheckDigit = await request(app).get('/api/v1/products/8901058851239');
    expect(badCheckDigit.status).toBe(400);
    expect(badCheckDigit.body.error.code).toBe('INVALID_BARCODE');

    const qrUrl = await request(app).get(
      `/api/v1/products/${encodeURIComponent('https://example.com')}`
    );
    expect(qrUrl.status).toBe(400);
  });

  it('returns 200 with found: false when no provider has the barcode', async () => {
    (prisma.product.findUnique as jest.Mock).mockResolvedValueOnce(null);
    jest.spyOn(providers, 'lookupExternalProviders').mockResolvedValueOnce({
      result: null,
      providerError: null,
    });

    const res = await request(app).get('/api/v1/products/96385074');
    expect(res.status).toBe(200);
    expect(res.body.found).toBe(false);
    expect(res.body.product).toBeNull();
    expect(res.body.barcode).toBe('96385074');
  });

  it('returns 200 with normalized product and missingFields from external provider', async () => {
    (prisma.product.findUnique as jest.Mock).mockResolvedValueOnce(null);
    (prisma.product.upsert as jest.Mock).mockResolvedValueOnce({});
    jest.spyOn(providers, 'lookupExternalProviders').mockResolvedValueOnce({
      result: {
        barcode: '0049000028904',
        name: 'Coca-Cola Classic',
        brand: 'Coca-Cola',
        category: 'Beverages',
        description: null,
        imageUrl: null,
        packQuantityValue: 330,
        packQuantityUnit: 'ml',
        manufacturer: null,
        countryOfOrigin: 'United States',
        ingredients: ['Carbonated Water', 'Sugar'],
        allergens: [],
        nutrition: null,
        dietaryLabels: [],
        source: 'Open Food Facts',
        fetchedAt: new Date('2026-12-27T00:00:00.000Z'),
      },
      providerError: null,
    });

    const res = await request(app).get('/api/v1/products/0049000028904');
    expect(res.status).toBe(200);
    expect(res.body.found).toBe(true);
    expect(res.body.barcode).toBe('0049000028904');
    expect(res.body.product.packQuantity).toEqual({ value: 330, unit: 'ml' });
    expect(res.body.product.mrp).toBeNull();
    expect(res.body.missingFields).toContain('mrp');
    expect(res.body.missingFields).toContain('manufacturer');
  });

  it('returns 503 when external providers fail and nothing is cached', async () => {
    (prisma.product.findUnique as jest.Mock).mockResolvedValueOnce(null);
    jest.spyOn(providers, 'lookupExternalProviders').mockResolvedValueOnce({
      result: null,
      providerError: new ProviderUnavailableError('Open Food Facts', 'Timed out'),
    });

    const res = await request(app).get('/api/v1/products/96385074');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('PROVIDER_UNAVAILABLE');
  });
});
