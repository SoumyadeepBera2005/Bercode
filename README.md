# Universal Barcode Scanner (Web Application)

A responsive web application that scans retail product barcodes (`EAN-13`, `EAN-8`, `UPC-A`, `UPC-E`, `Code 128`) using the device camera or manual entry, and automatically retrieves product details from connected external providers (**Open Food Facts**, **Open Beauty Facts**, and **Open Products Facts**) with MySQL caching.

---

## Project Structure

```text
BarCode_Example/
  backend/      # Node.js, Express, TypeScript, Prisma ORM (MySQL 8)
  frontend/     # React, Vite, TypeScript, Tailwind CSS, React Router, @zxing/browser
  spec.md       # Application specification (v1.1)
  README.md     # Setup & run guide
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MySQL 8.0** running locally on port `3306`

---

## 1. Backend Setup (`http://localhost:4000`)

1. Copy `.env.example` to `.env`:
   ```powershell
   cd d:\BarCode_Example\backend
   Copy-Item .env.example .env
   ```
2. Update `DATABASE_URL` in `backend/.env` with your MySQL credentials (URL-encode `@` as `%40` if your password contains `@`):
   ```env
   DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/barcode_scanner"
   ```
3. Install dependencies, run Prisma migrations, and start the server:
   ```powershell
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run dev
   ```
   > Even without PostgreSQL running, the backend still performs live lookups via Open Food Facts / Open Beauty Facts / Open Products Facts.

---

## 2. Frontend Setup (`http://localhost:5173`)

Open a **new terminal** and run:
```powershell
cd d:\BarCode_Example\frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

> **Note on Camera Scanning:** Browser camera access (`navigator.mediaDevices.getUserMedia`) works on `http://localhost` during development and requires **HTTPS** in production.

---

## 3. Running Tests & Production Builds

- **Backend tests:**
  ```powershell
  cd d:\BarCode_Example\backend
  npm test
  ```
- **Backend build:**
  ```powershell
  cd d:\BarCode_Example\backend
  npm run build
  ```
- **Frontend build:**
  ```powershell
  cd d:\BarCode_Example\frontend
  npm run build
  ```

---

## 4. API Endpoints (`/api/v1`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Backend health check |
| `GET` | `/api/v1/products/:barcode` | Look up a barcode (cache + external providers) |
| `GET` | `/api/v1/products/search?q=` | Search cached products by name, brand, or barcode |
