import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  addProductPrice,
  lookupProductByBarcode,
  searchCachedProducts,
} from '../services/productService';

const addPriceSchema = z.object({
  priceType: z.enum(['MRP', 'SELLING']),
  amount: z.number().positive().max(10000000),
  currency: z.string().trim().length(3).default('INR'),
  seller: z.string().trim().max(150).optional().nullable(),
  source: z.string().trim().max(100).optional(),
});

export async function getProductByBarcode(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const barcode = String(req.params.barcode || '');
    const result = await lookupProductByBarcode(barcode);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function searchProducts(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const result = await searchCachedProducts(q, page, limit);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createProductPrice(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const barcode = String(req.params.barcode || '');
    const body = addPriceSchema.parse(req.body);
    const updated = await addProductPrice(barcode, body);
    return res.status(201).json(updated);
  } catch (err) {
    return next(err);
  }
}
