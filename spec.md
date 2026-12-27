# Universal Barcode Scanner --- Web Application Specification

**Document version:** 1.1\
**Status:** Initial MVP specification\
**Platform:** Responsive web application (desktop, tablet, and mobile
browsers)

------------------------------------------------------------------------

## 1. Project Overview

Build a responsive web application that allows users to scan a product barcode using a device camera. The application automatically extracts the barcode and looks up the product across configured external product-data APIs. No administrator or staff member should need to enter barcode numbers or product details manually. An optional manual barcode field may be provided to ordinary users as a fallback when camera scanning is unavailable.

The application should support products across multiple categories,
including:

-   Grocery and packaged food
-   Personal care and cosmetics
-   Household products
-   Electronics and accessories
-   Other retail products with supported barcode formats

**Important product-data limitation:** A barcode usually identifies a
product; it does not itself contain all product details. The application
must retrieve details from external product databases or its own
database. Price, live stock, expiry date, and retailer-specific quantity
may not be available from a general barcode lookup. The UI must clearly
show unavailable or unverified information rather than inventing it.

## 2. Goals

1.  Provide a fast, easy-to-use barcode scanning experience in a web
    browser.
2.  Retrieve product details from multiple data sources where possible.
3.  Allow manual barcode entry when camera scanning is unavailable.
4.  Display the source and last-updated time for price and other
    changing information.
5.  Allow users to submit missing product information for review.
6.  Provide a foundation for future inventory and retailer features
    without making them mandatory for the first release.

## 3. User Roles and Administration

### 3.1 Public User
- Open the application and scan a barcode.
- Optionally enter a barcode manually if the camera cannot be used.
- View product information returned by connected data providers.
- Search for a product by name or barcode.

### 3.2 No Admin Portal / No Manual Product Entry
- The MVP must not include an admin dashboard or admin portal.
- No staff member or administrator should have to manually enter barcode numbers, product names, prices, or quantities for normal lookup to work.
- Product data must be fetched automatically from configured APIs and the application may cache provider results in its database, subject to provider terms.
- Do not include a manual product-submission workflow in the MVP.

## 4. Recommended Technology Stack

### Frontend

-   React
-   TypeScript
-   Vite
-   Tailwind CSS
-   React Router
-   A browser-compatible barcode scanning library, such as ZXing
    (`@zxing/browser`) or a maintained equivalent

### Backend

-   Node.js
-   Express.js
-   TypeScript
-   REST API

### Database

-   PostgreSQL
-   Prisma ORM (or an equivalent typed ORM)

### External Product Data

-   Open Food Facts API for supported food products.
-   Other product-data providers may be integrated after reviewing their
    API terms, coverage, rate limits, and commercial-use permissions.
-   Own product database as a fallback and for reviewed submissions.

### Deployment

-   Frontend: Vercel, Netlify, or equivalent static hosting.
-   Backend: Render, Railway, or another Node.js-compatible host.
-   Database: managed PostgreSQL.
-   Store secrets only in server-side environment variables.

## 5. Core Features

### 5.1 Home Page

The home page should include: - Application logo and name. - Main
action: **Scan Product**. - Manual barcode input. - Product search
field. - Recently scanned products (if history is enabled). - Clear
explanation that product-data availability varies by barcode and
provider.

### 5.2 Camera Barcode Scanner

-   Request camera permission only after the user chooses to scan.
-   Prefer the rear camera on mobile devices when available.
-   Show a clear scanning frame and camera status.
-   Support common retail barcode formats where the library and device
    support them, including EAN-13, EAN-8, UPC-A, UPC-E, and Code 128.
-   Support QR codes only if included in the chosen scanner
    configuration; QR results should be distinguished from retail
    product barcodes.
-   Stop the camera when the user closes the scanner or leaves the
    scanning view.
-   Prevent repeated requests for the same barcode while a lookup is in
    progress.
-   Provide helpful messages for denied permission, no camera,
    unsupported browser, and scan failure.
-   Explain that camera scanning normally requires HTTPS (except
    localhost during development).

### 5.3 Manual Barcode Entry

-   Accept a barcode entered by the user.
-   Trim accidental whitespace.
-   Validate length and supported format without rejecting valid
    provider-supported identifiers unnecessarily.
-   Provide a **Search Product** action.
-   Show a clear validation message for empty or invalid input.

### 5.4 Product Lookup

When a barcode is detected or entered: 1. Normalize and validate the
barcode. 2. Check the application's own product database. 3. If not
found or incomplete, query configured external providers. 4. Normalize
provider responses into one common product format. 5. Save or cache
permitted product data according to each provider's terms. 6. Return the
best available result with its source. 7. If no product is found, show a
**Product Not Found** state and allow a user to submit details.

Do not scrape websites or bypass API restrictions. Respect provider
terms, attribution requirements, rate limits, and caching rules.

### 5.5 Product Details Page

Display fields only when available:

**Basic details** - Product name - Brand - Barcode / GTIN - Product
image - Category - Description

**Pack details** - Net quantity / net weight / volume - Unit (g, kg, ml,
L, count, etc.) - Pack or variant description

**Food details (when supplied by a reliable source)** - Ingredients -
Allergens - Nutrition facts - Dietary labels

**Commercial details** - MRP - Selling price - Currency - Seller or
retailer - Price source - Last updated timestamp

**Other details (when supplied)** - Manufacturer - Country of origin -
Model or product specifications - Manufacturing or expiry date, only
when provided for the particular item/batch by a trustworthy source

Show "Not available" or omit optional fields when data is missing. Never
infer an expiry date, current price, or stock quantity from a barcode
alone.

### 5.6 Price and Quantity Rules

-   Keep product pack quantity separate from inventory stock quantity.
-   Example: "500 ml" is the pack size; "12 units in stock" is
    inventory.
-   Show price with currency and source.
-   Distinguish MRP from current selling price.
-   Do not present an old price as live. Show its last-updated time.
-   If multiple sellers are integrated, show each seller's price
    separately.
-   If no reliable price is available, display "Price unavailable".

### 5.7 Product Not Found
If no connected provider returns a matching product:
- Show the scanned barcode.
- Display a clear “Product not found in connected databases” message.
- Offer retry and search-again actions.
- Do not display fabricated product information.
- Do not require an admin to create the product.

### 5.8 Search

-   Search by product name, brand, or barcode.
-   Show matching results with image, product name, brand, and pack
    quantity when available.
-   Provide an empty state when no results match.

### 5.9 Scan History and Favourites (MVP optional)

If authentication is included: - Save scanned product IDs and scan
timestamps. - Allow users to remove history entries. - Allow users to
favourite/unfavourite products. - Do not store camera images or video by
default.

## 6. Main Screens and Routes

  Route                 Screen            Purpose
  --------------------- ----------------- ------------------------------------
  `/`                   Home              Main scan and search entry point
  `/scan`               Scanner           Camera barcode scanning
  `/search`             Search            Search products by name or barcode
  `/product/:barcode`   Product Details   Show product information
  `/submit-product`     Submit Product    Submit missing product details
  `/history`            Scan History      Optional signed-in user history
  `/login`              Login             Optional authentication
  `/admin`              Admin Dashboard   Protected product moderation

## 7. UI / UX Requirements

-   Modern, clean, responsive design.
-   Mobile-first layout because many users will scan using a phone.
-   Accessible contrast, readable typography, and visible focus states.
-   Large primary scan button.
-   Clear loading, success, empty, and error states.
-   Product image should have a fallback when missing.
-   Do not show fabricated ratings, reviews, prices, or product claims.
-   Provide keyboard-accessible controls and labels.
-   Keep navigation simple: Home, Scan, Search, and (if enabled)
    History.

## 8. Backend API Specification

Base path: `/api/v1`

  --------------------------------------------------------------------------
  Method                  Endpoint                   Purpose
  ----------------------- -------------------------- -----------------------
  `GET`                   `/products/:barcode`       Look up a product

  `GET`                   `/products/search?q=`      Search products

  `POST`                  `/products/submissions`    Submit a
                                                     missing/corrected
                                                     product

  `GET`                   `/health`                  Backend health check

  `GET`                   `/history`                 Optional authenticated
                                                     scan history

  `POST`                  `/history`                 Optional save scan
                                                     event

  `GET`                   `/admin/submissions`       Admin-only submission
                                                     list

  `PATCH`                 `/admin/submissions/:id`   Admin review/update
  --------------------------------------------------------------------------

### Example product response

``` json
{
  "barcode": "8901234567890",
  "found": true,
  "product": {
    "name": "Example Product",
    "brand": "Example Brand",
    "category": "Grocery",
    "imageUrl": null,
    "packQuantity": {
      "value": 500,
      "unit": "ml"
    },
    "mrp": null,
    "sellingPrice": null,
    "currency": "INR",
    "manufacturer": null,
    "ingredients": [],
    "source": "Configured product provider",
    "lastUpdated": null
  },
  "missingFields": ["mrp", "manufacturer"]
}
```

The example is a response shape only, not a real product record.

### API behaviour

-   Return `200` when lookup completes, including a not-found result.
-   Return `400` for invalid input.
-   Return `429` when rate-limited.
-   Return `500` for unexpected server errors without exposing stack
    traces.
-   Use consistent JSON error responses.
-   Add request timeouts and safe handling for unavailable external
    providers.

## 9. Database Design

### `products`

-   `id` (UUID, primary key)
-   `barcode` (unique where appropriate)
-   `name`
-   `brand`
-   `category`
-   `description`
-   `image_url`
-   `pack_quantity_value`
-   `pack_quantity_unit`
-   `manufacturer`
-   `country_of_origin`
-   `source`
-   `verification_status`
-   `created_at`
-   `updated_at`

### `product_prices`

-   `id` (UUID, primary key)
-   `product_id` (foreign key)
-   `price_type` (MRP or selling price)
-   `amount`
-   `currency`
-   `seller`
-   `source`
-   `observed_at`

### `product_submissions`

-   `id` (UUID, primary key)
-   `barcode`
-   `submitted_name`
-   `submitted_brand`
-   `submitted_category`
-   `submitted_quantity`
-   `image_url`
-   `notes`
-   `status` (pending, approved, rejected)
-   `created_at`
-   `reviewed_at`

### Optional tables

-   `users`
-   `scan_history`
-   `favourites`
-   `admin_audit_logs`

Store inventory stock in a separate inventory table if retailer stock
management is added. Do not mix pack size with stock count.

## 10. Security and Privacy

-   Use HTTPS in production.
-   Validate and sanitize all user input.
-   Apply rate limits to lookup and submission endpoints.
-   Keep API keys and database credentials on the server.
-   Use secure authentication if accounts are enabled.
-   Apply role-based access control to admin endpoints.
-   Restrict image upload type and size; validate files server-side.
-   Avoid storing camera frames or recordings.
-   Publish a privacy notice describing collected data and retention.
-   Protect against SQL injection, XSS, CSRF where applicable, and
    unauthorized access.
-   Log operational errors without logging passwords, tokens, or
    unnecessary personal data.

## 11. Performance and Reliability

-   Show a loading state during lookup.
-   Set timeouts for external API calls.
-   Use caching only where provider terms permit.
-   Avoid duplicate lookups for the same scan event.
-   Make the product details page usable on slow connections.
-   Use image lazy-loading and fallback images.
-   Handle partial provider outages gracefully.
-   Display which fields came from which source where practical.

## 12. Testing Requirements

### Functional tests

-   Scan a valid supported barcode.
-   Enter a valid barcode manually.
-   Search for a known product.
-   Search for an unknown barcode.
-   Handle a product with missing fields.
-   Submit a missing product.
-   Verify price source and timestamp display.
-   Verify that pack quantity and stock quantity are not confused.

### Camera and browser tests

-   Camera permission granted.
-   Camera permission denied.
-   No camera available.
-   Rear/front camera selection where supported.
-   Mobile and desktop browser layouts.
-   HTTPS camera access in production.

### Security tests

-   Invalid and oversized input.
-   Rate-limit behaviour.
-   Unauthorized admin access.
-   Malicious or invalid image uploads.
-   API error handling without leaking secrets.

## 13. MVP Scope

The first working release should include:

1.  Responsive home page.
2.  Camera barcode scanner.
3.  Manual barcode entry.
4.  Product lookup using own database and at least one suitable external
    API.
5.  Product details page.
6.  Product-not-found state.
7.  Basic product submission form.
8.  Loading, error, and empty states.

Authentication, favourites, scan history, price comparison, and
inventory management can be added after the core scanning and lookup
flow works reliably.

## 14. Acceptance Criteria

The MVP is ready when: - A user can open the web app on a supported
mobile browser. - The user can grant camera access and scan a supported
barcode. - The detected barcode is displayed or used for lookup. -
Manual barcode lookup also works. - The application displays returned
product details accurately. - Missing fields are clearly identified
rather than fabricated. - Unknown barcodes show a useful not-found
screen. - The application works responsively on desktop and mobile. -
Backend secrets are not exposed in frontend code. - API failures are
handled with understandable messages.

## 15. Future Enhancements

-   Retailer-specific live price integrations.
-   Inventory and stock management for shops.
-   Batch and expiry tracking for inventory products.
-   Product comparison.
-   Barcode label generation for retailer-created products.
-   Progressive Web App (PWA) installation and offline access to
    previously cached records.
-   Multi-language interface (English, Bengali, and Hindi).
-   Admin analytics and product-data quality tools.

------------------------------------------------------------------------

## Final Implementation Principle

Build the application as a **barcode identification and product
information platform**, not as a system that assumes every barcode
contains price, stock, expiry, and all product details. The application
should combine barcode scanning, trusted external data sources, and its
own reviewed database, while clearly communicating data availability and
freshness.
