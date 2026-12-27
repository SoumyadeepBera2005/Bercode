-- CreateTable
CREATE TABLE `products` (
    `id` VARCHAR(191) NOT NULL,
    `barcode` VARCHAR(32) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `brand` VARCHAR(150) NULL,
    `category` VARCHAR(150) NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(512) NULL,
    `pack_quantity_value` DECIMAL(12, 3) NULL,
    `pack_quantity_unit` VARCHAR(32) NULL,
    `manufacturer` VARCHAR(255) NULL,
    `country_of_origin` VARCHAR(150) NULL,
    `ingredients` JSON NULL,
    `allergens` JSON NULL,
    `nutrition` JSON NULL,
    `dietary_labels` JSON NULL,
    `source` VARCHAR(100) NOT NULL,
    `verification_status` VARCHAR(50) NOT NULL DEFAULT 'provider',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `products_barcode_key`(`barcode`),
    INDEX `products_name_idx`(`name`),
    INDEX `products_brand_idx`(`brand`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_prices` (
    `id` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NOT NULL,
    `price_type` ENUM('MRP', 'SELLING') NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
    `seller` VARCHAR(150) NULL,
    `source` VARCHAR(100) NOT NULL,
    `observed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `product_prices_product_id_price_type_idx`(`product_id`, `price_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `product_prices` ADD CONSTRAINT `product_prices_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
