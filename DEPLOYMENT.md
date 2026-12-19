# RozgaarHub Deployment Guide

RozgaarHub has 4 parts:
1. **Database & Auth:** Supabase (PostgreSQL + Auth + RLS)
2. **Express API (`server/`):** Render (Node.js)
3. **FastAPI ML Service (`ml-service/`):** Render (Python)
4. **React Frontend (`client/`):** Vercel

---

## Step 1: Prepare Supabase
1. Open your active project in [Supabase Dashboard](https://supabase.com/dashboard) (make sure it is **Active**, not paused).
2. Go to **SQL Editor** → paste and run [`supabase/migrations/20261201000001_initial_schema.sql`](supabase/migrations/20261201000001_initial_schema.sql).
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://<your-ref>.supabase.co`)
   - **Publishable / Anon Key**
4. *(Later, after deploying Vercel)*: Go to **Authentication → URL Configuration**:
   - Set **Site URL** to your Vercel URL (e.g. `https://rozgaarhub.vercel.app`)
   - Add Redirect URLs: `https://rozgaarhub.vercel.app/reset-password` and `https://rozgaarhub.vercel.app/auth/callback`

---

## Step 2: Deploy Backends on Render (Express + FastAPI)
This repo includes [`render.yaml`](render.yaml) so you can deploy both backends at once:

1. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Connect your GitHub repo: `Swayam-vitc/P2P`.
3. Render will detect two services:
   - `rozgaarhub-ml` (Python FastAPI)
   - `rozgaarhub-api` (Node Express)
4. In `rozgaarhub-api` **Environment Variables**, fill in:
   - `SUPABASE_URL`: your Supabase Project URL
   - `SUPABASE_ANON_KEY`: your Supabase Publishable/Anon Key
   - `ML_SERVICE_URL`: the live URL of `rozgaarhub-ml` (e.g. `https://rozgaarhub-ml.onrender.com`)
   - `CLIENT_ORIGIN`: `http://localhost:5173` for now (update with your Vercel URL in Step 4)
   - `GEMINI_API_KEY`: *(optional)* your Gemini API key for AI chat & grading
5. Deploy both and verify:
   - `https://<your-api>.onrender.com/api/health` → `{"status":"ok"}`
   - `https://<your-ml>.onrender.com/health` → `{"status":"ok"}`

---

## Step 3: Deploy Frontend on Vercel
1. Go to [Vercel Dashboard](https://vercel.com/new) → Import `Swayam-vitc/P2P`.
2. Set **Root Directory** to `client`.
3. Framework Preset: **Vite** (`npm run build`, output `dist`).
4. Add **Environment Variables**:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase Publishable/Anon Key
   - `VITE_API_BASE_URL` = `https://<your-api>.onrender.com` (no trailing slash)
   - `VITE_ML_API_BASE_URL` = `https://<your-ml>.onrender.com` (no trailing slash)
5. Click **Deploy**. (`client/vercel.json` is already included so page refreshes on `/student/*` or `/recruiter/*` work.)

---

## Step 4: Final CORS & Auth Sync
1. Copy your live Vercel URL (e.g. `https://rozgaarhub.vercel.app`).
2. Update `CLIENT_ORIGIN` on Render (`rozgaarhub-api`) to:
   `https://rozgaarhub.vercel.app,http://localhost:5173`
3. Update **Site URL** & **Redirect URLs** in Supabase **Authentication → URL Configuration**.

---

## Step 5: Promote an Admin User (Optional)
1. Sign up normally on your live Vercel app.
2. Run in Supabase **SQL Editor**:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
3. Log out and sign back in to access `/admin/dashboard`.
