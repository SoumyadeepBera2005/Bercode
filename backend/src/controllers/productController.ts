import { NextFunction, Request, Response } from 'express';
import {
  lookupProductByBarcode,
  searchCachedProducts,
} from '../services/productService';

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
