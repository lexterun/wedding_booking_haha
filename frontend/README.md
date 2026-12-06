# PlanifyHer – Wedding Command Center

React and Vite frontend for the PlanifyHer wedding planning workspace. It uses Supabase Auth and the Supabase PostgREST client for persistent wedding data. The browser stores the Supabase session only; wedding records are read from and written to the database.

## Run locally

1. Install dependencies with `npm install`.
2. Configure `frontend/.env` using `.env.example`.
3. Apply the database migrations described in `../database/README.md`, including migrations 004–006 for the single administrator and customer appointment approval flow.
4. Start the admin and customer portals in separate terminals.

Required client configuration:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Use the public anon key only. Row Level Security protects each user's wedding and records; never put a Supabase service-role key in frontend configuration. The app shows a setup page while these values are missing.

## Modules

The sign-in-only admin workspace has one administrator. Customers request appointments from a separate public page; requests are pending until the admin approves or rejects them. The admin can review, edit, search, filter, and delete requests. The workspace also includes a dynamic dashboard and planner modules for Budget Tracker, Guest List, Vendors, Seating Chart, Timeline, Wedding Day, Bridal Party, Honeymoon, Gifts, Splitter, Packing, and Notes.

Run these commands in separate terminals:

```sh
npm run dev:admin
npm run dev:customer
```

The admin portal is at `http://localhost:5173`; the customer appointment page is at `http://localhost:5174`. Both use the same Supabase project configuration from `frontend/.env`. Their non-secret modes are selected by `frontend/.env.admin` and `frontend/.env.customer`.

The administrator account must be created from the Supabase dashboard after applying the single-admin migration. The first signed-in session creates a personal wedding workspace; the admin can also open appointments without setting up that workspace. If legacy planner records exist in this browser, onboarding offers to import user-added or modified entries. Unchanged prototype examples are excluded and legacy browser data is left untouched.

## Checks

```sh
npm test
npm run build
```
