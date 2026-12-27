import { Router } from 'express';
import {
  createProduct,
  createProductPrice,
  getProductByBarcode,
  searchProducts,
} from '../controllers/productController';

const router = Router();

router.get('/products/search', searchProducts);
router.get('/products/:barcode', getProductByBarcode);
router.post('/products', createProduct);
router.post('/products/:barcode/prices', createProductPrice);

export default router;
