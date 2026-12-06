# Supabase database

The project uses Supabase Auth and PostgreSQL. Migration 001 is the existing vendor booking schema; migration 002 adds the private PlanifyHer wedding-planning workspace without dropping or rewriting existing booking records.

## Apply migrations

In the Supabase SQL Editor, run these files in order:

1. `migrations/001_initial_schema.sql`
2. `migrations/002_wedding_planner.sql`
3. `migrations/003_wedding_celebrations.sql`
4. `migrations/004_single_admin.sql`
5. `migrations/005_wedding_appointments.sql`
6. `migrations/006_customer_appointment_requests.sql`

The existing service-category seed in `seeds/001_demo_rows.sql` is optional and applies only to the vendor marketplace. Migration 002 does not seed wedding, guest, expense, vendor, or checklist records.

Migration 002 creates wedding details and planner tables for guests, vendors, expenses, seating tables and assignments, timeline events, wedding-day tasks, bridal-party members, honeymoon plans, gift registry items, shared expenses and contributions, packing items, notes, and recent activity. Migration 003 adds additional independent celebration records without changing the active planner wedding. Ownership is tied to `auth.users`; Row Level Security policies restrict planner records to their owner. Seating assignments use a capacity-checked database function and a unique guest/plus-one key. Shared contribution replacement is transactional.

Migration 004 limits this installation to one administrator. If there is exactly one existing Auth account, it is promoted to admin; applying it fails when multiple accounts already exist so they can be handled deliberately. If there are no accounts, the first account created through the Supabase Auth dashboard becomes admin and later account creation is rejected. Migration 005 adds administrator-only wedding appointment management. Migration 006 allows unauthenticated customers to submit pending requests only; only the administrator can read, approve, reject, edit, or delete them. It renames appointment date/time columns, migrates existing `confirmed` appointments to `approved`, and requests a PostgREST schema-cache refresh. It can be safely rerun if a previous attempt only partly applied.

## Frontend configuration

Copy `frontend/.env.example` to `frontend/.env` and set the Supabase project URL and public anon key. The `.env` file is ignored by Git. Never expose a service-role key to the browser.

Create the sole administrator account in the Supabase dashboard under Authentication → Users after applying migration 004. The admin portal is sign-in only; subsequent accounts are rejected by the database trigger. Customers use the separate public appointment page and do not need accounts. Existing PlanifyHer prototype records saved in this browser can be imported during onboarding; unchanged starter examples are skipped.

## Local Supabase CLI

If the Supabase CLI is initialized for this repository, copy migrations into `supabase/migrations` before using `supabase db reset`. The SQL files under this directory are also suitable for the Supabase dashboard SQL Editor.
