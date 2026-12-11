# the home ceylon — MongoDB, Gmail & Deployment Setup Guide

Your website (`https://thehomeceylon.com/`) is hosted on GitHub Pages, which serves static files from `docs/`. Because browsers cannot safely hold database passwords or Gmail credentials directly, the backend in `server/` connects securely to **MongoDB Atlas** and sends automatic HTML quote emails to **thehomeceylon@gmail.com**.

---

## Step 1: Set Up Your MongoDB Atlas Database

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. Click **Create** (or **Build a Database**) → choose **M0 Free** tier → select a nearby region (e.g., Singapore `ap-southeast-1` or Mumbai `ap-south-1`) → click **Create Deployment**.
3. **Create a Database User**:
   - Under **Security → Database Access**, click **Add New Database User**.
   - Choose **Password** authentication, enter a username (e.g. `ceylonstudio`) and a strong password (avoid `@` or `#` in the password or URL-encode them), and set role to **Read and write to any database**.
4. **Allow Network Access**:
   - Under **Security → Network Access**, click **Add IP Address** → click **Allow Access from Anywhere** (`0.0.0.0/0`) → **Confirm**. *(Needed so your hosted backend API can connect.)*
5. **Copy Your Connection String**:
   - Go to **Database → Connect → Drivers**, copy the connection string. It looks like:
     ```
     mongodb+srv://ceylonstudio:<db_password>@cluster0.xxxxx.mongodb.net/thehomeceylon?retryWrites=true&w=majority
     ```
   - Replace `<db_password>` with your actual database user password.

---

## Step 2: Set Up Automatic Emails for `thehomeceylon@gmail.com`

1. Sign in to Google with **thehomeceylon@gmail.com** and visit [Google Account Security](https://myaccount.google.com/security).
2. Make sure **2-Step Verification** is turned **ON**.
3. Search for **App passwords** in your Google Account settings (or open `https://myaccount.google.com/apppasswords`).
4. Create a new App Password named `thehomeceylon-website`. Google will show a **16-character password** (e.g., `abcd efgh ijkl mnop`).
5. Save that 16-character password (without spaces) for `GMAIL_APP_PASSWORD`.

---

## Step 3: Host the Backend API (Free on Render.com)

1. Push your updated repository (`server/` included) to GitHub.
2. Create a free account at [Render.com](https://render.com/) and click **New → Web Service**.
3. Connect your GitHub repository `thehomeceylon`.
4. Configure the service:
   - **Root Directory**: `server`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
5. Add these **Environment Variables** in Render:
   - `MONGODB_URI` = your MongoDB Atlas connection string from Step 1
   - `MONGODB_DB` = `thehomeceylon`
   - `PORT` = `4000`
   - `CORS_ORIGIN` = `https://thehomeceylon.com,http://localhost:5173`
   - `JWT_SECRET` = any long random string (e.g. 32+ random characters)
   - `ADMIN_PASSCODE` = your chosen secret passcode for the website's **Studio Catalogue Admin** panel
   - `GMAIL_USER` = `thehomeceylon@gmail.com`
   - `GMAIL_APP_PASSWORD` = your 16-character App Password from Step 2
   - `NOTIFY_EMAIL` = `thehomeceylon@gmail.com`
   - `SEND_CUSTOMER_CONFIRMATION` = `true`
6. Click **Create Web Service**. Once deployed, Render gives you a live URL such as:
   `https://thehomeceylon-api.onrender.com`
   Visit `https://thehomeceylon-api.onrender.com/api/health` to confirm it returns `{"ok":true,"database":"connected"}`.
   *(On startup, the backend automatically seeds your initial 6 products into the `products` collection if it is empty.)*

---

## Step 4: Connect Your Live Website (`thehomeceylon.com`) to the Backend

1. In `d:\thehomeceylon`, create a `.env` file (copied from `.env.example`) containing your Render API URL:
   ```env
   VITE_API_URL=https://thehomeceylon-api.onrender.com
   ```
2. Rebuild the static site into `docs/` and push to GitHub:
   ```powershell
   npm run build
   git add docs
   git commit -m "Connect storefront to MongoDB API"
   git push origin main
   ```

---

## Step 5: Managing Products & Images Easily

Once connected, you have **two ways** to add, edit, or delete products and images:

### Option A: Directly on Your Website (Easiest)
1. Scroll to the footer on `thehomeceylon.com` and click **Studio Catalogue Admin**.
2. Enter your `ADMIN_PASSCODE`.
3. Click **Add Product**, **Edit**, or **Delete** — you can paste any image URL or upload an image file directly from your phone or computer. Changes save straight to MongoDB.

### Option B: Directly in MongoDB Atlas
1. Open MongoDB Atlas → **Browse Collections** → database `thehomeceylon` → collection `products`.
2. Edit any document, delete a document, or insert a new document using these fields:
   - `id`: unique slug, e.g. `"kandy-beach-tote"`
   - `name`: `"Kandy Beach Tote"`
   - `subtitle`: `"Handwoven Cane & Linen"`
   - `category`: one of `"Totes & Market"`, `"Crossbody & Slings"`, `"Bucket & Evening"`, `"Pouches & What Not"`
   - `priceUSD`: `55`
   - `priceLKR`: `16500`
   - `image`: any public image URL (e.g. `"https://..."`) or local path `"images/..."`
   - `badge`: `"New"` (optional)
   - `dimensions`: `"36 cm W × 30 cm H"`
   - `materials`: `["Rattan Cane", "Ceylon Cotton"]`
   - `craftRegion`: `"Handmade in Sri Lanka"`
   - `description`: `"Short product story..."`
   - `careNote`: `"Care instructions..."`
   - `colorways`: `[{ "name": "Natural Ecru", "hex": "#D8CBB8" }]`
   - `inStock`: `true`

---

## Collections Created in MongoDB
- `products` — Your live product catalogue.
- `customers` — Registered customer accounts (hashed passwords + saved phone/city/address).
- `carts` — Saved shopping baskets for both anonymous guests (`guest:<id>`) and signed-in customers (`user:<id>`), capped at **10 items max**.
- `quotes` — Every submitted quote request (with customer details, items, totals, and email delivery status).
- `inquiries` — Messages submitted through the **Custom & What Not** form.
