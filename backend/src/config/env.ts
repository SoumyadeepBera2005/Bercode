import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  externalLookupTimeoutMs: Number(process.env.EXTERNAL_LOOKUP_TIMEOUT_MS || 5000),
  openFoodFactsBaseUrl:
    process.env.OPEN_FOOD_FACTS_BASE_URL || 'https://world.openfoodfacts.org/api/v2',
  openBeautyFactsBaseUrl:
    process.env.OPEN_BEAUTY_FACTS_BASE_URL || 'https://world.openbeautyfacts.org/api/v2',
  openProductsFactsBaseUrl:
    process.env.OPEN_PRODUCTS_FACTS_BASE_URL || 'https://world.openproductsfacts.org/api/v2',
};
