# Deployment Guide (Render + Vercel)

Follow these steps to deploy **Universal Barcode Scanner**:
- **MySQL 8 Database** → Managed Cloud MySQL (e.g., Aiven or Railway)
- **Backend (`backend/`)** → **Render**
- **Frontend (`frontend/`)** → **Vercel** (provides HTTPS automatically, which is required for camera barcode scanning)

---

## Step 1: Push Your Code to GitHub

Make sure `backend/`, `frontend/`, and `frontend/vercel.json` are committed and pushed to a GitHub repository.
> Never commit `backend/.env` or database passwords.

---

## Step 2: Create a Cloud MySQL 8 Database

Render does not host MySQL directly, so create a MySQL 8 database on **Aiven** (has a free tier) or **Railway**:

1. Create a MySQL 8 service and a database named `barcode_scanner`.
2. Copy the MySQL connection URI:
   ```text
   mysql://USER:PASSWORD@HOST:PORT/barcode_scanner
   ```
   > If your password has `@`, `#`, or other special characters, URL-encode them (e.g., `@` → `%40`).
   > If your cloud MySQL requires SSL (such as Aiven), append `?sslaccept=strict` at the end.

---

## Step 3: Deploy Backend (`backend/`) on Render

1. Go to **[Render](https://render.com)** → **New +** → **Web Service** and connect your GitHub repo.
2. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:**
     ```bash
     npm install && npx prisma generate && npm run build
     ```
   - **Start Command:**
     ```bash
     npx prisma migrate deploy && npm start
     ```
3. Add these **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `PORT` = `4000`
   - `DATABASE_URL` = `<your-cloud-mysql-url>`
   - `CORS_ORIGIN` = `*` *(update to your Vercel URL in Step 5)*
   - `EXTERNAL_LOOKUP_TIMEOUT_MS` = `10000`
   - `OPEN_FOOD_FACTS_BASE_URL` = `https://world.openfoodfacts.org/api/v2`
   - `OPEN_BEAUTY_FACTS_BASE_URL` = `https://world.openbeautyfacts.org/api/v2`
   - `OPEN_PRODUCTS_FACTS_BASE_URL` = `https://world.openproductsfacts.org/api/v2`
4. Click **Create Web Service** and wait for the deploy to finish.
5. Verify your backend URL works by opening:
   ```text
   https://<your-render-service>.onrender.com/api/v1/health
   ```
   You should see `{"status":"ok",...}`.

---

## Step 4: Deploy Frontend (`frontend/`) on Vercel

1. Go to **[Vercel](https://vercel.com)** → **Add New...** → **Project** and import the same GitHub repo.
2. Configure the project:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add this **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api/v1`
4. Click **Deploy**.
   > `frontend/vercel.json` is already included so refreshing routes like `/scan` or `/product/:barcode` works without 404 errors.

---

## Step 5: Lock Down CORS & Verify Live App

1. Copy your live Vercel URL (e.g. `https://barcode-scanner-web.vercel.app`).
2. In **Render → Environment**, update:
   - `CORS_ORIGIN` = `https://barcode-scanner-web.vercel.app`
3. Save changes (Render will redeploy automatically).
4. Open your Vercel URL on desktop or phone:
   - Test **Scan Product with Camera** (HTTPS is enabled automatically by Vercel).
   - Test **Manual Barcode Entry** (e.g. `3017620422003`) and **Search**.
