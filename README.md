# KISAHOMI — Integrated Agricultural Operations Platform (Phase 1)

**Four Counties. One Connected Operation.**  
Powered by **Akachi Produce & Supplies** and **Lacamo Organics**.

## What Is Included in Phase 1
- **Public Website & Storefront (Next.js 15 App Router + Tailwind CSS v3):**
  - `/` Home, `/about` (Unified Operations, Executive Org Chart & 4-County Footprint), `/services` (10 Agronomy & School Farming Services + Booking), `/shop` (Farm Inputs, Seedlings & Aggregated Produce with Consumer/Retailer/Wholesaler MOQ tiers + Farm Kit Calculator + Cart Checkout), `/academy` (Open-Access Regenerative Library + Buzzing Safari + Luoland Heritage Codex), `/trace/[batchCode]` (Scan-to-Soil & Leaf Brix Passport), `/contact`.
- **Authentication & Forced First-Login Password Reset:**
  - `/login` and `/auth/change-password` with show/hide password eye toggles.
  - Middleware enforces password change on first login (`profiles.must_change_password = true`) before entering `/ops`.
- **Unified Operations Hub (`/ops`):**
  - `/ops` Executive Overview (`6.975 ac` cultivated network rollup excluding 30-acre Ogero HQ).
  - `/ops/orders` Real-Time Order Dashboard (Supabase Realtime + status management).
  - `/ops/sites` Farm Sites, Sub-Outgrowers, Outgrowers, Ogero HQ, Buzzing Safari Pilot & Farm Managers.
  - `/ops/inquiries` Unified Contact Inquiries & Service Bookings inbox.
  - `/ops/governance` Dual-Mode Profit Sharing Calculator & Ledger (50/50 KISAHOMI Network vs. 60/40 External Channel).

## Quick Deployment Guide (Supabase + GitHub + Vercel)

### 1. Set Up Supabase Database
1. Create a new Supabase project and open the **SQL Editor**.
2. Paste and run `supabase/migrations/001_kisahomi_core_schema.sql`.
3. Paste and run `supabase/migrations/002_kisahomi_seed_data.sql`.
4. In Supabase Dashboard → **Database → Replication**, enable Realtime on the `orders` table for live order updates.

### 2. Provision Founding Super Admins (One-Time Local Command)
Copy `.env.example` to `.env.local`, fill in your Supabase keys plus `INITIAL_ADMIN_TEMP_PASSWORD`, then run:
```bash
npm install
npm run bootstrap:admins
```
This creates `akachiholdingsltd@gmail.com` and `churchil.audi@gmail.com` as `super_admin` users with `must_change_password = true`. Both accounts will be prompted to set a permanent password on their first login.

### 3. Deploy to Vercel via GitHub
1. Upload the unzipped folder contents to a GitHub repository.
2. Import the repository in **Vercel**.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SITE_URL` under **Settings → Environment Variables**.
4. Click **Deploy**.
