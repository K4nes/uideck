# UIDeck Supabase Setup (Task 04)

Run these one-time steps in your Supabase project dashboard to make local dev & production live:

## 1. Apply the SQL Migration
Open **Supabase Dashboard → SQL Editor → New query**, paste the full contents of
`supabase/migrations/20261217000001_initial_schema.sql`, and click **Run**.

This creates:
- Tables: `profiles`, `libraries`, `collections`, `collection_libraries`, `extension_tokens`
- Auto-username trigger (`on_auth_user_created` → readable handle like `quiet-moss-42`)
- Strict RLS policies + safe `get_public_collection(username, slug)` RPC (never exposes `personal_note` or email)
- Public `screenshots` Storage bucket (`10 MB` max, `png/jpeg/webp`) with per-user folder write policies

## 2. Enable Auth Providers (Google OAuth + Magic Link ONLY)
In **Authentication → Sign In / Providers**:
1. **Email:** Enable **Email** + **Confirm email**; disable password login UI in the app (UIDeck uses passwordless Magic Links only).
2. **Google:** Enable **Google**, add your Google Cloud OAuth Client ID & Secret, and add Supabase's callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) to Google Cloud Authorized Redirect URIs.
3. **URL Configuration (`Authentication → URL Configuration`):**
   - Site URL: `http://localhost:3000` (switch to prod domain on Day 3)
   - Additional Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://<your-prod-domain>/auth/callback`

## 3. Configure Resend Custom SMTP (Avoid 2 Emails/hr Default Limit)
In **Project Settings → Authentication → SMTP Settings**, toggle **Enable Custom SMTP**:
- **Host:** `smtp.resend.com`
- **Port:** `465`
- **Username:** `resend`
- **Password:** `<RESEND_API_KEY>` (from [resend.com/api-keys](https://resend.com/api-keys))
- **Sender email:** `noreply@<your-verified-domain>` (or Resend test sender for dev)
- **Sender name:** `UIDeck`

## 4. Configure Local Env Vars
Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in your Supabase keys from **Project Settings → API Keys**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `SUPABASE_SECRET_KEY` (server-only — never expose to browser; legacy fallback: `SUPABASE_SERVICE_ROLE_KEY`)

The two legacy names are still read as fallbacks in `apps/web/src/lib/supabase/env.ts`, but the publishable / secret names above are the current ones.
