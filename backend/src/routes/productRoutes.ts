import { Router } from 'express';
import {
  getProductByBarcode,
  searchProducts,
} from '../controllers/productController';

const router = Router();

router.get('/products/search', searchProducts);
router.get('/products/:barcode', getProductByBarcode);

export default router;
