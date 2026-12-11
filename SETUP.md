# the home ceylon — Full-Stack Setup Guide (MongoDB Atlas + Gmail Quote Dispatch)

## 1. MongoDB Atlas Setup (Free Tier)
1. Sign up at [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free `M0` cluster named `thehomeceylon`.
2. Under **Database Access**, create a database user (e.g., `thc_admin`) with read/write permissions.
3. Under **Network Access**, allow access from your backend host IP (or `0.0.0.0/0` while developing).
4. Click **Connect → Drivers** and copy your `mongodb+srv://...` connection string.

## 2. Gmail App Password Setup (`thehomeceylon@gmail.com`)
1. Sign in to `thehomeceylon@gmail.com` and enable **2-Step Verification** in Google Account Security.
2. Search for **App Passwords** in your Google Account, create one named `The Home Ceylon Website`, and copy the 16-character password.

## 3. Run the Backend Server
```bash
cd server
cp .env.example .env
# Edit .env and paste your MONGODB_URI, JWT_SECRET, GMAIL_USER, and GMAIL_APP_PASSWORD
npm install
npm run seed   # Seeds the 6 initial products into MongoDB
npm run dev    # Starts API server on http://localhost:5000
```

## 4. Run the Frontend Storefront
```bash
cp .env.example .env
npm install
npm run dev    # Starts Vite storefront on http://localhost:5173 (proxies /api to :5000)
```
When deploying your frontend to GitHub Pages (`npm run build`), set `VITE_API_URL` in `.env` to your deployed backend URL (e.g., on Render, Railway, or Fly.io).
