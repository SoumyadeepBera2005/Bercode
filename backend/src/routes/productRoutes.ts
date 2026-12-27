import { Router } from 'express';
import {
  createProductPrice,
  getProductByBarcode,
  searchProducts,
} from '../controllers/productController';

const router = Router();

router.get('/products/search', searchProducts);
router.get('/products/:barcode', getProductByBarcode);
router.post('/products/:barcode/prices', createProductPrice);

export default router;
